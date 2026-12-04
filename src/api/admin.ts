import { get, patch, post, qs } from './client'
import type { AuditoriaItem, IntentoAdmin, ReporteCurso, Rol, UsuarioAdmin } from '../types'

export const aUsuarios = (f: { search?: string; rol?: string }) => get<UsuarioAdmin[]>(`admin/users/${qs(f)}`)
export const aEditarUsuario = (id: number, d: { roles?: Rol[]; is_active?: boolean }) => patch<UsuarioAdmin>(`admin/users/${id}/`, d)
export const aInscribir = (d: { curso: number; usuario_ids?: number[]; cia?: string; todos?: boolean }) =>
  post<{ creadas: number; existentes: number }>('admin/enrollments/bulk/', d)
export const aIntentos = (f: { curso?: number | string; usuario?: number | string }) => get<IntentoAdmin[]>(`admin/attempts/${qs(f)}`)
export const aOtorgar = (d: { usuario: number; evaluacion: number; motivo: string }) => post<unknown>('admin/attempts/grant/', d)
export const aAnular = (id: number, motivo: string) => post<IntentoAdmin>(`admin/attempts/${id}/void/`, { motivo })
export const aReportes = () => get<{ cursos: ReporteCurso[] }>('admin/reports/')
export const aAuditoria = () => get<AuditoriaItem[]>('admin/audit/')
