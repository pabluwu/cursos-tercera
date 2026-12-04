import { Check, FileText, Lock, PlayCircle } from 'lucide-react'
import { Link } from 'react-router-dom'
import type { ModuloCurso } from '../types'

export default function LessonTimeline({ modulos, actualId, vencido = false }: { modulos: ModuloCurso[]; actualId: number | null; vencido?: boolean }) {
  return (
    <div className="space-y-8">
      {modulos.map((m) => {
        const hechas = m.lecciones.filter((l) => l.completada).length
        return (
          <section key={m.id} aria-labelledby={`mod-${m.id}`}>
            <div className="mb-3 flex items-center gap-3">
              <span
                aria-hidden
                className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl border-2 border-ember font-display text-2xl font-extrabold text-ember"
              >
                {m.codigo || '·'}
              </span>
              <div className="min-w-0">
                <h2 id={`mod-${m.id}`} className="text-lg font-bold leading-tight">{m.titulo}</h2>
                <p className="text-sm text-mute">{hechas} de {m.lecciones.length} lecciones</p>
              </div>
            </div>
            <ol className="relative ml-6 border-l-2 border-line pl-6">
              {m.lecciones.map((l) => {
                const bloq = l.bloqueada || vencido
                const actual = l.id === actualId && !l.completada && !vencido
                const Icono = l.tipo === 'video' ? PlayCircle : FileText
                const contenido = (
                  <>
                    <span
                      aria-hidden
                      className={`absolute -left-[2.15rem] flex h-7 w-7 items-center justify-center rounded-full border-2 ${
                        l.completada
                          ? 'border-ok bg-ok text-bg'
                          : actual
                            ? 'border-ember bg-bg text-ember ring-4 ring-ember/25'
                            : bloq
                              ? 'border-line bg-bg text-mute'
                              : 'border-mute bg-bg text-mute'
                      }`}
                    >
                      {l.completada ? <Check className="h-4 w-4" strokeWidth={3} /> : bloq ? <Lock className="h-3.5 w-3.5" /> : <span className="h-2 w-2 rounded-full bg-current" />}
                    </span>
                    <span className="flex min-w-0 flex-1 flex-col">
                      <span className={`font-medium ${bloq ? 'text-mute' : ''}`}>{l.titulo}</span>
                      <span className="flex items-center gap-1.5 text-sm text-mute">
                        <Icono className="h-3.5 w-3.5" aria-hidden />
                        {l.tipo === 'video' ? 'Video' : 'Presentación'} · {l.duracion_min} min
                        {l.completada && <span className="sr-only"> · completada</span>}
                        {bloq && <span> · {vencido ? 'plazo vencido' : 'se abre al terminar la anterior'}</span>}
                      </span>
                    </span>
                    {actual && <span className="chip chip-ember shrink-0">Sigue aquí</span>}
                  </>
                )
                return (
                  <li key={l.id} className="relative mb-2 last:mb-0">
                    {bloq ? (
                      <div aria-disabled="true" className="flex min-h-[56px] items-center gap-3 rounded-xl px-3 py-2 opacity-75">
                        {contenido}
                      </div>
                    ) : (
                      <Link
                        to={`/lecciones/${l.id}`}
                        className={`flex min-h-[56px] items-center gap-3 rounded-xl px-3 py-2 transition-colors hover:bg-surface ${actual ? 'bg-surface' : ''}`}
                        aria-current={actual ? 'step' : undefined}
                      >
                        {contenido}
                      </Link>
                    )}
                  </li>
                )
              })}
            </ol>
          </section>
        )
      })}
    </div>
  )
}
