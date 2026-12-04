import { del, descargar, get, patch, post, qs } from './client'
import type {
  AlumnoGestion, CursoGestion, Destinatarios, EvaluacionGestion, FiltroMensaje, MensajeGestion, LeccionGestion, ModuloGestion, PreguntaGestion, StatPregunta,
} from '../types'

export const gListarCursos = () => get<CursoGestion[]>('manage/courses/')
export const gCurso = (id: number | string) => get<CursoGestion>(`manage/courses/${id}/`)
export const gCrearCurso = (d: Partial<CursoGestion>) => post<CursoGestion>('manage/courses/', d)
export const gEditarCurso = (id: number, d: Partial<CursoGestion>) => patch<CursoGestion>(`manage/courses/${id}/`, d)
export const gBorrarCurso = (id: number) => del(`manage/courses/${id}/`)

export const gCrearModulo = (d: Partial<ModuloGestion>) => post<ModuloGestion>('manage/modules/', d)
export const gEditarModulo = (id: number, d: Partial<ModuloGestion>) => patch<ModuloGestion>(`manage/modules/${id}/`, d)
export const gBorrarModulo = (id: number) => del(`manage/modules/${id}/`)
export const gReordenarModulos = (ids: number[]) => post<unknown>('manage/modules/reorder/', { ids })

/** Lecciones: multipart (el archivo viaja como file). */
export const gCrearLeccion = (fd: FormData) => post<LeccionGestion>('manage/lessons/', fd)
export const gEditarLeccion = (id: number, fd: FormData) => patch<LeccionGestion>(`manage/lessons/${id}/`, fd)
export const gBorrarLeccion = (id: number) => del(`manage/lessons/${id}/`)
export const gReordenarLecciones = (ids: number[]) => post<unknown>('manage/lessons/reorder/', { ids })

export const gPreguntas = (f: { curso: number; modulo?: number | string; tipo?: string; activa?: string }) =>
  get<PreguntaGestion[]>(`manage/questions/${qs(f)}`)
export const gCrearPregunta = (d: Partial<PreguntaGestion>) => post<PreguntaGestion>('manage/questions/', d)
export const gEditarPregunta = (id: number, d: Partial<PreguntaGestion>) => patch<PreguntaGestion>(`manage/questions/${id}/`, d)
export const gDuplicarPregunta = (id: number) => post<PreguntaGestion>(`manage/questions/${id}/duplicate/`)
export const gImportarPreguntas = (fd: FormData) =>
  post<{ creadas: number; errores: { fila: number; error: string }[] }>('manage/questions/import/', fd)

export const gEvaluaciones = (curso: number) => get<EvaluacionGestion[]>(`manage/exams/${qs({ curso })}`)
export const gCrearEvaluacion = (d: Partial<EvaluacionGestion>) => post<EvaluacionGestion>('manage/exams/', d)
export const gEditarEvaluacion = (id: number, d: Partial<EvaluacionGestion>) => patch<EvaluacionGestion>(`manage/exams/${id}/`, d)
export const gAleatorio = (id: number, por_modulo: Record<string, number>) =>
  post<EvaluacionGestion>(`manage/exams/${id}/random/`, { por_modulo })

export const gAlumnos = (curso: number | string) => get<AlumnoGestion[]>(`manage/courses/${curso}/students/`)
export const gStats = (curso: number | string) => get<StatPregunta[]>(`manage/courses/${curso}/stats/`)
export const gExportar = (curso: number | string) => descargar(`manage/courses/${curso}/export/`, `curso-${curso}-alumnos.xlsx`)
export const gAsistencia = (inscripcion: number, asistio_presencial: boolean) =>
  patch<unknown>(`manage/enrollments/${inscripcion}/`, {
    asistio_presencial,
    fecha_asistencia: asistio_presencial ? new Date().toISOString().slice(0, 10) : null,
  })

export const gExtenderPlazo = (inscripcion: number, fecha_limite: string | null) =>
  patch<unknown>(`manage/enrollments/${inscripcion}/`, { fecha_limite })

export const gMensajes = (curso: number | string) => get<MensajeGestion[]>(`manage/courses/${curso}/messages/`)
export const gDestinatarios = (curso: number | string, filtro: FiltroMensaje) =>
  get<Destinatarios>(`manage/courses/${curso}/messages/recipients/${qs({ filtro })}`)
export const gEnviarMensaje = (curso: number | string, d: { asunto: string; cuerpo: string; filtro: FiltroMensaje }) =>
  post<{ id: number; enviados: number; sin_correo: number }>(`manage/courses/${curso}/messages/`, d)
