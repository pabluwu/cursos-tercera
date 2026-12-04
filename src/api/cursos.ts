import { api, get, post } from './client'
import type { AvisoCurso, CompleteResp, CursoDetalle, CursoResumen, ExamenStatus, IntentoDetalle, LeccionDetalle, StartResp } from '../types'

export const listarCursos = () => get<CursoResumen[]>('courses/')
export const obtenerCurso = (id: number | string) => get<CursoDetalle>(`courses/${id}/`)
export const obtenerLeccion = (id: number | string) => get<LeccionDetalle>(`lessons/${id}/`)
export const completarLeccion = (id: number | string) => post<CompleteResp>(`lessons/${id}/complete/`)
export const estadoExamen = (id: number | string) => get<ExamenStatus>(`exams/${id}/status/`)
export const iniciarExamen = (id: number | string) => post<StartResp>(`exams/${id}/start/`)
export const enviarIntento = (id: number | string, respuestas: Record<string, number>) =>
  post<IntentoDetalle>(`attempts/${id}/submit/`, { respuestas })
export const obtenerIntento = (id: number | string) => get<IntentoDetalle>(`attempts/${id}/`)
export const registrarProgreso = (id: number | string, segundos: number, duracion: number, keepalive = false) =>
  api<{ segundos_max: number }>(`lessons/${id}/progress/`, {
    method: 'POST',
    body: JSON.stringify({ segundos, duracion }),
    keepalive,
  })
export const avisosCurso = (id: number | string) => get<AvisoCurso[]>(`courses/${id}/messages/`)
