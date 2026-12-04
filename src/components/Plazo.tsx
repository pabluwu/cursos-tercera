import { CalendarClock, CalendarX } from 'lucide-react'
import { Link } from 'react-router-dom'
import { fechaDia, textoDias } from '../lib'

interface PlazoInfo {
  fecha_limite: string | null
  dias_restantes: number | null
  vencido: boolean
}

/** "Vence 3 ene · quedan 5 días" (warn con 7 días o menos); "Venció el 3 ene" si ya pasó. */
export function PlazoChip({ p }: { p: PlazoInfo }) {
  if (!p.fecha_limite) return null
  if (p.vencido) {
    return (
      <span className="chip chip-ember">
        <CalendarX className="h-3.5 w-3.5" aria-hidden /> Venció el {fechaDia(p.fecha_limite)}
      </span>
    )
  }
  const dias = p.dias_restantes
  return (
    <span className={dias !== null && dias <= 7 ? 'chip chip-warn' : 'chip'}>
      <CalendarClock className="h-3.5 w-3.5" aria-hidden /> Vence {fechaDia(p.fecha_limite)}
      {dias !== null && ` · ${textoDias(dias)}`}
    </span>
  )
}

export function BannerVencido() {
  return (
    <div role="alert" className="mb-5 flex items-start gap-3 rounded-xl border border-ember/40 bg-ember-soft px-4 py-3 text-ember">
      <CalendarX className="mt-0.5 h-5 w-5 shrink-0" aria-hidden />
      <p>
        <strong>El plazo venció.</strong> Pide una extensión a tu profesor para seguir con las lecciones y la evaluación.
      </p>
    </div>
  )
}

/** Estado amable cuando el servidor responde 403 `plazo_vencido`. */
export function PlazoVencidoCard({ volverA, etiqueta = 'Volver al curso' }: { volverA: string; etiqueta?: string }) {
  return (
    <div className="card mx-auto mt-6 flex max-w-lg flex-col items-center gap-3 p-8 text-center">
      <CalendarX className="h-10 w-10 text-ember" aria-hidden />
      <h1 className="text-2xl font-bold">El plazo de este curso venció</h1>
      <p className="text-mute">Ya no puedes avanzar ni rendir la evaluación. Pide una extensión a tu profesor y vuelve cuando te la den.</p>
      <Link to={volverA} className="btn btn-primary">{etiqueta}</Link>
    </div>
  )
}
