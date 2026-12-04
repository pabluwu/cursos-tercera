import { useQuery } from '@tanstack/react-query'
import { ArrowDown, ArrowUp, BarChart3 } from 'lucide-react'
import { useMemo, useState } from 'react'
import { useParams } from 'react-router-dom'
import { gStats } from '../../api/gestion'
import { Async, Empty } from '../../components/ui'

export default function Estadisticas() {
  const { id } = useParams()
  const q = useQuery({ queryKey: ['g-stats', id], queryFn: () => gStats(id!) })
  const [asc, setAsc] = useState(true)
  const filas = useMemo(
    () => [...(q.data ?? [])].sort((a, b) => (asc ? a.pct_acierto - b.pct_acierto : b.pct_acierto - a.pct_acierto)),
    [q.data, asc],
  )
  return (
    <Async q={q} isEmpty={(d) => d.length === 0}
      empty={<Empty title="Aún no hay respuestas" icon={<BarChart3 className="h-8 w-8" />}>Las estadísticas aparecen cuando los alumnos rinden la evaluación.</Empty>}>
      {() => (
        <div>
          <div className="mb-3 flex items-center justify-between gap-3">
            <p className="text-mute">Las preguntas con menos aciertos pueden estar mal redactadas o cubrir temas poco claros.</p>
            <button className="btn btn-sm shrink-0" onClick={() => setAsc((a) => !a)} aria-label={`Ordenar por % de acierto ${asc ? 'de mayor a menor' : 'de menor a mayor'}`}>
              % acierto {asc ? <ArrowUp className="h-4 w-4" aria-hidden /> : <ArrowDown className="h-4 w-4" aria-hidden />}
            </button>
          </div>
          <ol className="space-y-3">
            {filas.map((s) => (
              <li key={s.pregunta_id} className="card p-4">
                <div className="flex items-start gap-3">
                  {s.modulo_codigo && <span aria-hidden className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border-2 border-ember font-display font-extrabold text-ember">{s.modulo_codigo}</span>}
                  <p className="min-w-0 flex-1">{s.enunciado}</p>
                  <p className={`shrink-0 font-display text-2xl font-extrabold ${s.pct_acierto < 50 ? 'text-ember' : ''}`}>{Math.round(s.pct_acierto)}%</p>
                </div>
                <div className="mt-3 h-2 overflow-hidden rounded-full bg-line" role="img" aria-label={`${Math.round(s.pct_acierto)}% de acierto`}>
                  <div className={`h-full rounded-full ${s.pct_acierto < 50 ? 'bg-ember' : 'bg-ok'}`} style={{ width: `${s.pct_acierto}%` }} />
                </div>
                <p className="mt-1 text-sm text-mute">{s.correctas} correctas de {s.respuestas} respuestas</p>
              </li>
            ))}
          </ol>
        </div>
      )}
    </Async>
  )
}
