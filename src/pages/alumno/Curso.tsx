import { useQuery } from '@tanstack/react-query'
import { ArrowRight, ClipboardCheck, Lock, Megaphone } from 'lucide-react'
import { Link, useParams } from 'react-router-dom'
import { avisosCurso, obtenerCurso } from '../../api/cursos'
import CodigoModulos from '../../components/CodigoModulos'
import LessonTimeline from '../../components/LessonTimeline'
import { BannerVencido, PlazoChip } from '../../components/Plazo'
import PreviewBanner from '../../components/PreviewBanner'
import ProgressRing from '../../components/ProgressRing'
import { Async } from '../../components/ui'
import { ESTADO_CHIP, ESTADO_LABEL, fecha } from '../../lib'

function Avisos({ id }: { id: string }) {
  const q = useQuery({ queryKey: ['avisos', id], queryFn: () => avisosCurso(id) })
  if (!q.data || q.data.length === 0) return null
  return (
    <section className="mt-10" aria-labelledby="avisos-t">
      <h2 id="avisos-t" className="mb-3 flex items-center gap-2 text-lg font-bold">
        <Megaphone className="h-5 w-5 text-ember" aria-hidden /> Avisos
      </h2>
      <ul className="space-y-3">
        {q.data.map((a) => (
          <li key={a.id} className="card p-4">
            <div className="flex flex-wrap items-baseline justify-between gap-x-3">
              <h3 className="font-bold">{a.asunto}</h3>
              <span className="text-sm text-mute">{fecha(a.fecha)}</span>
            </div>
            <p className="mt-1 whitespace-pre-line">{a.cuerpo}</p>
            <p className="mt-2 text-sm text-mute">{a.autor_nombre}</p>
          </li>
        ))}
      </ul>
    </section>
  )
}

export default function Curso() {
  const { id } = useParams()
  const q = useQuery({ queryKey: ['curso', id], queryFn: () => obtenerCurso(id!) })
  return (
    <Async q={q}>
      {(c) => {
        const hayLecciones = c.modulos.some((m) => m.lecciones.length > 0)
        const todas = c.progreso_pct >= 100
        const examenAbierto = !!c.evaluacion && (todas || c.preview) && !c.vencido
        const todasHechas = c.siguiente_leccion_id === null
        return (
          <>
            <Link to="/" className="text-sm text-mute underline-offset-4 hover:underline">← Mis cursos</Link>
            {c.preview && <div className="mt-3"><PreviewBanner /></div>}
            {c.vencido && <div className="mt-3"><BannerVencido /></div>}
            <header className="mt-3 flex flex-col gap-5 sm:flex-row sm:items-center sm:justify-between">
              <div className="min-w-0">
                <div className="flex flex-wrap items-center gap-2">
                  <span className={ESTADO_CHIP[c.estado_alumno]}>{ESTADO_LABEL[c.estado_alumno]}</span>
                  <PlazoChip p={c} />
                </div>
                <h1 className="mt-2 text-3xl font-extrabold sm:text-4xl">{c.titulo}</h1>
                <p className="mt-2 max-w-prose text-mute">{c.descripcion}</p>
              </div>
              <ProgressRing pct={c.progreso_pct} size={88} stroke={8} />
            </header>

            <div className="my-6 flex flex-wrap items-center justify-between gap-4">
              <CodigoModulos modulos={c.modulos} />
              {c.siguiente_leccion_id && !c.vencido && (
                <Link to={`/lecciones/${c.siguiente_leccion_id}`} className="btn btn-primary">
                  {c.progreso_pct > 0 ? 'Continuar donde quedé' : 'Empezar el curso'} <ArrowRight className="h-4 w-4" aria-hidden />
                </Link>
              )}
            </div>

            {!hayLecciones ? (
              <p className="card p-6 text-mute">Este curso todavía no tiene lecciones publicadas.</p>
            ) : (
              <LessonTimeline modulos={c.modulos} actualId={c.siguiente_leccion_id} vencido={c.vencido} />
            )}

            {c.evaluacion && (
              <section className={`card mt-10 flex flex-col gap-3 p-5 sm:flex-row sm:items-center sm:justify-between ${examenAbierto ? 'border-ember' : ''}`} aria-labelledby="examen-t">
                <div className="flex items-start gap-3">
                  <span className={`mt-0.5 flex h-10 w-10 shrink-0 items-center justify-center rounded-xl ${examenAbierto ? 'bg-ember text-ember-ink' : 'bg-raised text-mute'}`}>
                    {examenAbierto ? <ClipboardCheck className="h-5 w-5" aria-hidden /> : <Lock className="h-5 w-5" aria-hidden />}
                  </span>
                  <div>
                    <h2 id="examen-t" className="text-lg font-bold">{c.evaluacion.titulo}</h2>
                    <p className="text-mute">
                      {examenAbierto
                        ? todasHechas || c.preview ? 'Ya puedes rendir la evaluación.' : 'Listo para rendir.'
                        : c.vencido ? 'El plazo venció: pide una extensión a tu profesor.' : 'Se abre cuando completes todas las lecciones.'}
                    </p>
                  </div>
                </div>
                {examenAbierto ? (
                  <Link to={`/examen/${c.evaluacion.id}`} className="btn btn-primary">Ir a la evaluación</Link>
                ) : (
                  <button className="btn" disabled>Bloqueada</button>
                )}
              </section>
            )}

            <Avisos id={String(c.id)} />
          </>
        )
      }}
    </Async>
  )
}
