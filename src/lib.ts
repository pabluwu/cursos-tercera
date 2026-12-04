import type { EstadoAlumno } from './types'

export const ESTADO_LABEL: Record<EstadoAlumno, string> = {
  en_curso: 'En curso',
  examen_disponible: 'Examen disponible',
  aprobado: 'Aprobado',
  reprobado: 'Reprobado',
  completado: 'Completado',
  vencido: 'Vencido',
}

export const ESTADO_CHIP: Record<EstadoAlumno, string> = {
  en_curso: 'chip',
  examen_disponible: 'chip chip-warn',
  aprobado: 'chip chip-ok',
  reprobado: 'chip chip-ember',
  completado: 'chip chip-ok',
  vencido: 'chip chip-ember',
}

export const fecha = (iso: string | null | undefined) =>
  iso ? new Date(iso).toLocaleString('es-CL', { dateStyle: 'short', timeStyle: 'short' }) : '—'

/** Una fecha 'YYYY-MM-DD' sin hora se lee como mediodía local para no correrse un día por la zona horaria. */
export const fechaCorta = (iso: string | null | undefined) =>
  iso ? new Date(/^\d{4}-\d{2}-\d{2}$/.test(iso) ? `${iso}T12:00:00` : iso).toLocaleDateString('es-CL') : '—'

export const pct = (n: number | null | undefined) => (n === null || n === undefined ? '—' : `${Math.round(n)}%`)

export const homeDe = (r: 'alumno' | 'profesor' | 'admin') => (r === 'admin' ? '/admin' : r === 'profesor' ? '/gestion' : '/')

export const ESTADO_CURSO_CHIP: Record<'borrador' | 'publicado' | 'archivado', string> = {
  borrador: 'chip chip-warn',
  publicado: 'chip chip-ok',
  archivado: 'chip',
}

export const errStatus = (e: unknown) => (e && typeof e === 'object' && 'status' in e ? Number((e as { status: number }).status) : 0)

export const esPlazoVencido = (e: unknown) => !!e && typeof e === 'object' && (e as { code?: string }).code === 'plazo_vencido'

/** Fecha 'YYYY-MM-DD' (sin zona) como "3 ene". */
export const fechaDia = (d: string | null | undefined) =>
  d ? new Date(`${d}T12:00:00`).toLocaleDateString('es-CL', { day: 'numeric', month: 'short' }).replace('.', '') : '—'

export const textoDias = (dias: number) =>
  dias < 0 ? 'vencido' : dias === 0 ? 'vence hoy' : dias === 1 ? 'queda 1 día' : `quedan ${dias} días`
