import { useAuth } from '../store/auth'
import type { Me } from '../types'

export const API_ORIGIN = ((import.meta.env.VITE_API_ORIGIN as string | undefined) || 'http://127.0.0.1:8000').replace(/\/+$/, '')
export const API_BASE = `${API_ORIGIN}/api`

export class ApiError extends Error {
  status: number
  code?: string
  constructor(status: number, message: string, code?: string) {
    super(message)
    this.status = status
    this.code = code
  }
}

async function codigo(res: Response): Promise<string | undefined> {
  try {
    const data = await res.clone().json()
    return typeof data?.code === 'string' ? data.code : undefined
  } catch {
    return undefined
  }
}

async function mensaje(res: Response): Promise<string> {
  try {
    const data = await res.clone().json()
    if (data?.detail) return String(data.detail)
    if (typeof data === 'string') return data
    if (Array.isArray(data)) return data.join(', ')
    if (data && typeof data === 'object') {
      return Object.entries(data)
        .map(([k, v]) => `${k}: ${Array.isArray(v) ? v.join(', ') : typeof v === 'object' ? JSON.stringify(v) : v}`)
        .join(' · ')
    }
  } catch {
    /* no JSON */
  }
  return `Error ${res.status}`
}

export async function login(rut: string, password: string) {
  const res = await fetch(`${API_BASE}/token/`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ rut, password }),
  })
  if (!res.ok) throw new ApiError(res.status, 'RUT o contraseña incorrectos')
  return (await res.json()) as { access: string; refresh: string }
}

/** Errores de validación DRF ({"non_field_errors": [...]}, {"rut": [...]}) como texto legible. */
async function mensajePublico(res: Response): Promise<string> {
  try {
    const data = await res.clone().json()
    if (data?.detail) return String(data.detail)
    if (data && typeof data === 'object') return Object.values(data).flat().map(String).join(' ')
  } catch {
    /* no JSON */
  }
  return `Error ${res.status}`
}

/** Login unificado: el backend envía el enlace al front de Cursos (app='cursos'), no al de la intranet. */
export async function solicitarResetPassword(rut: string) {
  const res = await fetch(`${API_BASE}/password-reset/request/`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ rut, app: 'cursos' }),
  })
  if (!res.ok) throw new ApiError(res.status, await mensajePublico(res))
}

export async function confirmarResetPassword(uid: string, token: string, nueva: string, confirmacion: string) {
  const res = await fetch(`${API_BASE}/password-reset/confirm/`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ uid, token, new_password: nueva, new_password_confirm: confirmacion }),
  })
  if (!res.ok) throw new ApiError(res.status, await mensajePublico(res))
}

let refreshing: Promise<boolean> | null = null
async function refrescar(): Promise<boolean> {
  const { refreshToken, setTokens } = useAuth.getState()
  if (!refreshToken) return false
  try {
    const res = await fetch(`${API_BASE}/token/refresh/`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ refresh: refreshToken }),
    })
    if (!res.ok) return false
    const d = (await res.json()) as { access: string; refresh?: string }
    setTokens(d.access, d.refresh)
    return true
  } catch {
    return false
  }
}

async function raw(path: string, init: RequestInit = {}, retry = true): Promise<Response> {
  const token = useAuth.getState().accessToken
  const headers = new Headers(init.headers)
  if (token) headers.set('Authorization', `Bearer ${token}`)
  if (init.body && !(init.body instanceof FormData) && !headers.has('Content-Type')) {
    headers.set('Content-Type', 'application/json')
  }
  const res = await fetch(`${API_BASE}/cursos/${path}`, { ...init, headers })
  if (res.status === 401 && retry) {
    refreshing ??= refrescar().finally(() => {
      refreshing = null
    })
    if (await refreshing) return raw(path, init, false)
    useAuth.getState().logout()
    throw new ApiError(401, 'Sesión expirada')
  }
  if (res.status === 401) {
    useAuth.getState().logout()
    throw new ApiError(401, 'Sesión expirada')
  }
  if (!res.ok) throw new ApiError(res.status, await mensaje(res), await codigo(res))
  return res
}

export async function api<T>(path: string, init: RequestInit = {}): Promise<T> {
  const res = await raw(path, init)
  if (res.status === 204) return undefined as T
  const text = await res.text()
  return (text ? JSON.parse(text) : undefined) as T
}

export const get = <T>(path: string) => api<T>(path)
export const post = <T>(path: string, body?: unknown) =>
  api<T>(path, { method: 'POST', body: body === undefined ? undefined : body instanceof FormData ? body : JSON.stringify(body) })
export const patch = <T>(path: string, body: unknown) =>
  api<T>(path, { method: 'PATCH', body: body instanceof FormData ? body : JSON.stringify(body) })
export const put = <T>(path: string, body: unknown) =>
  api<T>(path, { method: 'PUT', body: body instanceof FormData ? body : JSON.stringify(body) })
export const del = (path: string) => api<void>(path, { method: 'DELETE' })

/** Descarga un archivo autenticado (Excel) como blob. */
export async function descargar(path: string, nombre: string) {
  const res = await raw(path)
  const blob = await res.blob()
  const url = URL.createObjectURL(blob)
  const a = document.createElement('a')
  a.href = url
  a.download = nombre
  document.body.appendChild(a)
  a.click()
  a.remove()
  setTimeout(() => URL.revokeObjectURL(url), 1000)
}

export const qs = (params: Record<string, string | number | boolean | null | undefined>) => {
  const p = new URLSearchParams()
  Object.entries(params).forEach(([k, v]) => {
    if (v !== undefined && v !== null && v !== '') p.set(k, String(v))
  })
  const s = p.toString()
  return s ? `?${s}` : ''
}

export const fetchMe = () => get<Me>('me/')
export const setVista = (vista: string) => patch<Me>('me/view/', { vista })
