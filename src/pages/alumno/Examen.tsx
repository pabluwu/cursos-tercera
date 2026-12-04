import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { ArrowLeft, ArrowRight, Check, ListChecks, Loader2 } from 'lucide-react'
import { useEffect, useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { enviarIntento, estadoExamen, iniciarExamen } from '../../api/cursos'
import { PlazoVencidoCard } from '../../components/Plazo'
import PreviewBanner from '../../components/PreviewBanner'
import { Async, Confirm, ErrorBox } from '../../components/ui'
import { esPlazoVencido, fecha } from '../../lib'
import type { StartResp } from '../../types'

interface Guardado { respuestas: Record<string, number>; idx: number }
const clave = (intento: number | null) => `examen:intento:${intento}`

function cargar(intento: number | null): Guardado {
  if (intento === null) return { respuestas: {}, idx: 0 }
  try {
    const raw = sessionStorage.getItem(clave(intento))
    if (raw) return JSON.parse(raw) as Guardado
  } catch {
    /* ignorar */
  }
  return { respuestas: {}, idx: 0 }
}

export default function Examen() {
  const { id } = useParams()
  const qc = useQueryClient()
  const q = useQuery({ queryKey: ['examen', id], queryFn: () => estadoExamen(id!) })
  const [sesion, setSesion] = useState<StartResp | null>(null)

  const iniciar = useMutation({
    mutationFn: () => iniciarExamen(id!),
    onSuccess: (d) => setSesion(d),
  })

  if (sesion) {
    return (
      <Rendir
        key={sesion.intento_id ?? 'preview'}
        data={sesion}
        onSent={() => {
          qc.invalidateQueries({ queryKey: ['examen'] })
          qc.invalidateQueries({ queryKey: ['curso'] })
          qc.invalidateQueries({ queryKey: ['cursos'] })
        }}
      />
    )
  }

  return (
    <Async q={q}>
      {(s) => (
        <div className="mx-auto max-w-xl">
          <Link to={`/cursos/${s.curso_id}`} className="text-sm text-mute underline-offset-4 hover:underline">← Volver al curso</Link>
          {s.preview && <div className="mt-3"><PreviewBanner /></div>}
          <h1 className="mt-3 text-3xl font-extrabold">{s.titulo}</h1>

          <dl className="card mt-5 grid grid-cols-2 gap-px overflow-hidden bg-line">
            {[
              ['Nota mínima', `${s.nota_minima_pct}%`],
              ['Correctas requeridas', `${s.correctas_requeridas} de ${s.total_preguntas}`],
              ['Intentos restantes', `${s.intentos_restantes} de ${s.intentos_max + s.intentos_extra}`],
              ['Mejor resultado', s.mejor_porcentaje === null ? '—' : `${Math.round(s.mejor_porcentaje)}%`],
            ].map(([k, v]) => (
              <div key={k} className="bg-surface p-4">
                <dt className="text-sm text-mute">{k}</dt>
                <dd className="font-display text-xl font-bold">{v}</dd>
              </div>
            ))}
          </dl>

          {s.aprobado && <p className="mt-5 rounded-xl border border-ok/40 bg-ok-soft px-4 py-3 text-ok">Ya aprobaste esta evaluación. No necesitas rendirla de nuevo.</p>}
          {!s.disponible && !s.aprobado && (
            <p className="mt-5 rounded-xl border border-line bg-surface px-4 py-3 text-mute">{s.motivo ?? 'La evaluación no está disponible por ahora.'}</p>
          )}

          {s.disponible && !s.aprobado && (
            <div className="mt-6">
              <p className="mb-3 text-mute">
                {s.intento_abierto_id ? 'Tienes un intento en curso. Retómalo donde lo dejaste.' : 'Responde una pregunta a la vez. Antes de enviar podrás revisar todo.'}
              </p>
              <button className="btn btn-primary" onClick={() => iniciar.mutate()} disabled={iniciar.isPending}>
                {iniciar.isPending && <Loader2 className="h-4 w-4 animate-spin" aria-hidden />}
                {s.intento_abierto_id ? 'Retomar intento' : s.preview ? 'Ver la evaluación' : 'Comenzar'}
              </button>
            </div>
          )}
          {iniciar.isError && (esPlazoVencido(iniciar.error)
            ? <PlazoVencidoCard volverA={`/cursos/${s.curso_id}`} />
            : <div className="mt-4"><ErrorBox error={iniciar.error} /></div>)}

          {s.intentos.length > 0 && (
            <section className="mt-8">
              <h2 className="mb-2 text-lg font-bold">Tus intentos</h2>
              <ul className="space-y-2">
                {s.intentos.map((i) => (
                  <li key={i.id}>
                    <Link to={`/resultado/${i.id}`} className="card flex items-center justify-between gap-3 px-4 py-3 hover:shadow-lift">
                      <span>{fecha(i.enviado_en)}</span>
                      <span className="flex items-center gap-2">
                        <span className="font-bold">{Math.round(i.porcentaje)}%</span>
                        <span className={i.aprobado ? 'chip chip-ok' : 'chip chip-ember'}>{i.aprobado ? 'Aprobado' : 'Reprobado'}</span>
                      </span>
                    </Link>
                  </li>
                ))}
              </ul>
            </section>
          )}
        </div>
      )}
    </Async>
  )
}

function Rendir({ data, onSent }: { data: StartResp; onSent: () => void }) {
  const nav = useNavigate()
  const inicial = cargar(data.intento_id)
  const [respuestas, setRespuestas] = useState<Record<string, number>>(inicial.respuestas)
  const [idx, setIdx] = useState(Math.min(inicial.idx, Math.max(0, data.preguntas.length - 1)))
  const [todas, setTodas] = useState(false)
  const [confirmar, setConfirmar] = useState(false)
  const total = data.preguntas.length

  useEffect(() => {
    if (data.intento_id === null) return
    try {
      sessionStorage.setItem(clave(data.intento_id), JSON.stringify({ respuestas, idx }))
    } catch {
      /* ignorar */
    }
  }, [respuestas, idx, data.intento_id])

  const enviar = useMutation({
    mutationFn: () => enviarIntento(data.intento_id!, respuestas),
    onSuccess: (r) => {
      try {
        sessionStorage.removeItem(clave(data.intento_id))
      } catch {
        /* ignorar */
      }
      onSent()
      nav(`/resultado/${r.id}`, { replace: true })
    },
  })

  const contestadas = data.preguntas.filter((p) => respuestas[p.id] !== undefined).length
  const pendientes = total - contestadas
  const elegir = (pid: number, aid: number) => setRespuestas((r) => ({ ...r, [pid]: aid }))

  const pregunta = (i: number) => {
    const p = data.preguntas[i]
    return (
      <fieldset className="card p-5">
        <legend className="sr-only">Pregunta {i + 1}</legend>
        <p className="mb-1 text-sm text-mute">Pregunta {i + 1} de {total}</p>
        <p className="mb-4 text-lg font-medium">{p.enunciado}</p>
        <div className="space-y-2">
          {p.alternativas.map((a) => {
            const sel = respuestas[p.id] === a.id
            return (
              <label
                key={a.id}
                className={`flex min-h-[52px] cursor-pointer items-center gap-3 rounded-xl border px-4 py-3 transition-colors has-[:focus-visible]:outline has-[:focus-visible]:outline-[3px] has-[:focus-visible]:outline-ember ${
                  sel ? 'border-ember bg-ember-soft' : 'border-line bg-raised hover:border-mute'
                }`}
              >
                <input type="radio" name={`p-${p.id}`} className="h-5 w-5 accent-[rgb(var(--ember))]" checked={sel} onChange={() => elegir(p.id, a.id)} />
                <span>{a.texto}</span>
              </label>
            )
          })}
        </div>
      </fieldset>
    )
  }

  return (
    <div className="mx-auto max-w-2xl">
      {data.intento_id === null && <PreviewBanner />}
      <div className="mb-4 flex items-center justify-between gap-3">
        <div className="flex-1">
          <div className="mb-1 flex justify-between text-sm text-mute">
            <span>{contestadas} de {total} respondidas</span>
            <span>{Math.round((contestadas / Math.max(total, 1)) * 100)}%</span>
          </div>
          <div className="h-2 overflow-hidden rounded-full bg-line" role="progressbar" aria-valuemin={0} aria-valuemax={total} aria-valuenow={contestadas} aria-label="Preguntas respondidas">
            <div className="h-full rounded-full bg-ember transition-all" style={{ width: `${(contestadas / Math.max(total, 1)) * 100}%` }} />
          </div>
        </div>
        <button className="btn btn-sm" onClick={() => setTodas((t) => !t)} aria-pressed={todas}>
          <ListChecks className="h-4 w-4" aria-hidden /> {todas ? 'Una por una' : 'Ver todas'}
        </button>
      </div>

      {todas ? (
        <div className="space-y-4">
          {data.preguntas.map((_, i) => <div key={i}>{pregunta(i)}</div>)}
        </div>
      ) : (
        <>
          {pregunta(idx)}
          <div className="mt-4 flex items-center justify-between gap-3">
            <button className="btn" onClick={() => setIdx((i) => i - 1)} disabled={idx === 0}><ArrowLeft className="h-4 w-4" aria-hidden /> Anterior</button>
            {idx < total - 1 ? (
              <button className="btn btn-primary" onClick={() => setIdx((i) => i + 1)}>Siguiente <ArrowRight className="h-4 w-4" aria-hidden /></button>
            ) : (
              <span className="text-sm text-mute">Última pregunta</span>
            )}
          </div>
          <div className="mt-3 flex flex-wrap gap-1.5" aria-label="Ir a la pregunta">
            {data.preguntas.map((p, i) => (
              <button
                key={p.id}
                onClick={() => setIdx(i)}
                aria-label={`Pregunta ${i + 1}${respuestas[p.id] !== undefined ? ', respondida' : ', sin responder'}`}
                aria-current={i === idx}
                className={`h-8 min-w-8 rounded-md border px-1 text-sm ${i === idx ? 'border-ember text-ember' : 'border-line'} ${respuestas[p.id] !== undefined ? 'bg-ok-soft text-ok' : 'text-mute'}`}
              >
                {i + 1}
              </button>
            ))}
          </div>
        </>
      )}

      <div className="mt-8 border-t border-line pt-5">
        {data.intento_id === null ? (
          <p className="text-mute">Vista previa: la evaluación no se envía ni se corrige.</p>
        ) : (
          <button className="btn btn-primary w-full sm:w-auto" onClick={() => setConfirmar(true)}>
            <Check className="h-4 w-4" aria-hidden /> Revisar y enviar
          </button>
        )}
      </div>
      {enviar.isError && (esPlazoVencido(enviar.error)
        ? <div className="mt-4"><PlazoVencidoCard volverA="/" etiqueta="Volver a mis cursos" /></div>
        : <div className="mt-4"><ErrorBox error={enviar.error} /></div>)}

      <Confirm
        open={confirmar}
        title="¿Enviar la evaluación?"
        confirmLabel="Enviar respuestas"
        busy={enviar.isPending}
        onConfirm={() => enviar.mutate()}
        onCancel={() => setConfirmar(false)}
      >
        {pendientes > 0 ? (
          <p>Te quedan <strong>{pendientes}</strong> pregunta{pendientes === 1 ? '' : 's'} sin responder. Cuentan como incorrectas.</p>
        ) : (
          <p>Respondiste las {total} preguntas.</p>
        )}
        <p className="mt-2">Al enviar se usa uno de tus intentos y no podrás cambiar las respuestas.</p>
      </Confirm>
    </div>
  )
}
