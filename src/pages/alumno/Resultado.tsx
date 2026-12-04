import { useQuery } from '@tanstack/react-query'
import { CheckCircle2, XCircle } from 'lucide-react'
import { Link, useParams } from 'react-router-dom'
import { obtenerIntento } from '../../api/cursos'
import { Async } from '../../components/ui'

export default function Resultado() {
  const { id } = useParams()
  const q = useQuery({ queryKey: ['intento', id], queryFn: () => obtenerIntento(id!) })
  return (
    <Async q={q}>
      {(r) => (
        <div className="mx-auto max-w-2xl">
          <section className={`card p-6 text-center ${r.aprobado ? 'border-ok' : 'border-ember'}`} aria-live="polite">
            {r.aprobado ? <CheckCircle2 className="mx-auto h-12 w-12 text-ok" aria-hidden /> : <XCircle className="mx-auto h-12 w-12 text-ember" aria-hidden />}
            <h1 className="mt-3 text-3xl font-extrabold">{r.aprobado ? 'Aprobaste la evaluación' : 'No alcanzaste la nota mínima'}</h1>
            <p className="mt-4 font-display text-6xl font-extrabold">{Math.round(r.porcentaje)}%</p>
            <p className="mt-1 text-mute">{r.correctas} de {r.total} correctas · se pedían {r.correctas_requeridas}</p>
            {!r.aprobado && (
              <p className="mt-4">
                {r.intentos_restantes > 0
                  ? `Te quedan ${r.intentos_restantes} intento${r.intentos_restantes === 1 ? '' : 's'}. Repasa las lecciones y vuelve a intentarlo.`
                  : 'Ya no te quedan intentos. Si crees que corresponde otro, habla con tu profesor.'}
              </p>
            )}
            <div className="mt-6 flex flex-wrap justify-center gap-3">
              <Link to={`/cursos/${r.curso_id}`} className="btn">Volver al curso</Link>
              {!r.aprobado && r.intentos_restantes > 0 && <Link to={`/examen/${r.evaluacion_id}`} className="btn btn-primary">Ir a la evaluación</Link>}
            </div>
          </section>

          {r.retroalimentacion && (
            <section className="mt-8">
              <h2 className="mb-3 text-xl font-bold">Revisión de respuestas</h2>
              <ol className="space-y-4">
                {r.retroalimentacion.map((p, i) => (
                  <li key={p.pregunta_id} className="card p-5">
                    <p className="mb-3 font-medium"><span className="text-mute">{i + 1}. </span>{p.enunciado}</p>
                    <ul className="space-y-1.5">
                      {p.alternativas.map((a) => {
                        const correcta = a.id === p.alternativa_correcta_id
                        const elegida = a.id === p.alternativa_elegida_id
                        return (
                          <li key={a.id} className={`rounded-lg border px-3 py-2 ${correcta ? 'border-ok bg-ok-soft' : elegida ? 'border-ember bg-ember-soft' : 'border-line'}`}>
                            {a.texto}
                            {correcta && <span className="ml-2 text-sm font-medium text-ok">Correcta</span>}
                            {elegida && !correcta && <span className="ml-2 text-sm font-medium text-ember">Tu respuesta</span>}
                            {elegida && correcta && <span className="ml-2 text-sm text-ok">(tu respuesta)</span>}
                          </li>
                        )
                      })}
                    </ul>
                    {p.explicacion && <p className="mt-3 text-mute">{p.explicacion}</p>}
                  </li>
                ))}
              </ol>
            </section>
          )}
        </div>
      )}
    </Async>
  )
}
