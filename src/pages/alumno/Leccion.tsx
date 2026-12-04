import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { ArrowLeft, ArrowRight, Check, Lock } from 'lucide-react'
import { Link, useParams } from 'react-router-dom'
import { useState } from 'react'
import { completarLeccion, obtenerLeccion, registrarProgreso } from '../../api/cursos'
import PdfViewer from '../../components/PdfViewer'
import { PlazoVencidoCard } from '../../components/Plazo'
import PreviewBanner from '../../components/PreviewBanner'
import { ErrorBox, Spinner } from '../../components/ui'
import { errStatus, esPlazoVencido } from '../../lib'
import VideoPlayer from '../../components/VideoPlayer'

export default function Leccion() {
  const { id } = useParams()
  const qc = useQueryClient()
  const q = useQuery({ queryKey: ['leccion', id], queryFn: () => obtenerLeccion(id!), retry: false })

  const [plazoVencido, setPlazoVencido] = useState(false)

  const completar = useMutation({
    mutationFn: () => completarLeccion(id!),
    onError: (e) => { if (esPlazoVencido(e)) setPlazoVencido(true) },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['leccion', id] })
      qc.invalidateQueries({ queryKey: ['curso'] })
      qc.invalidateQueries({ queryKey: ['cursos'] })
    },
  })

  if (plazoVencido) return <PlazoVencidoCard volverA={q.data ? `/cursos/${q.data.curso_id}` : '/'} />
  if (q.isPending) return <Spinner />
  if (q.isError) {
    if (esPlazoVencido(q.error)) return <PlazoVencidoCard volverA="/" etiqueta="Volver a mis cursos" />
    if (errStatus(q.error) === 403) {
      return (
        <div className="card mx-auto mt-6 flex max-w-lg flex-col items-center gap-3 p-8 text-center">
          <Lock className="h-10 w-10 text-mute" aria-hidden />
          <h1 className="text-2xl font-bold">Esta lección aún está cerrada</h1>
          <p className="text-mute">Se abre cuando termines la lección anterior. Vuelve al curso y sigue donde quedaste.</p>
          <Link to="/" className="btn btn-primary">Volver a mis cursos</Link>
        </div>
      )
    }
    return <ErrorBox error={q.error} onRetry={() => q.refetch()} />
  }

  const l = q.data
  const siguienteDeshabilitado = !l.siguiente_id || (l.siguiente_bloqueada && !l.completada)

  return (
    <article>
      <Link to={`/cursos/${l.curso_id}`} className="text-sm text-mute underline-offset-4 hover:underline">← Volver al curso</Link>
      {l.preview && <div className="mt-3"><PreviewBanner /></div>}
      <header className="my-4 flex items-start gap-3">
        <span aria-hidden className="flex h-11 w-11 shrink-0 items-center justify-center rounded-lg border-2 border-ember font-display text-2xl font-extrabold text-ember">
          {l.modulo.codigo || '·'}
        </span>
        <div className="min-w-0">
          <p className="text-sm text-mute">{l.modulo.titulo}</p>
          <h1 className="text-2xl font-extrabold sm:text-3xl">{l.titulo}</h1>
        </div>
      </header>

      {l.tipo === 'video' && l.video_url ? (
        <VideoPlayer
          key={l.id}
          url={l.video_url}
          titulo={l.titulo}
          completada={l.completada}
          controlaAvance={l.controla_avance}
          segundosVistos={l.segundos_vistos}
          onProgress={(seg, dur, keepalive) =>
            registrarProgreso(l.id, seg, dur, keepalive).catch((e) => {
              if (esPlazoVencido(e)) setPlazoVencido(true)
              throw e
            })
          }
          onComplete={() => completar.mutate()}
        />
      ) : l.archivo_url ? (
        <PdfViewer url={l.archivo_url} titulo={l.titulo} />
      ) : (
        <p className="card p-6 text-mute">El contenido de esta lección aún no está disponible.</p>
      )}

      {l.descripcion && <p className="mt-5 max-w-prose whitespace-pre-line">{l.descripcion}</p>}

      <div className="mt-6 flex flex-wrap items-center gap-3">
        {l.completada ? (
          <span className="chip chip-ok !px-3 !py-2 !text-sm"><Check className="h-4 w-4" aria-hidden /> Lección vista</span>
        ) : l.controla_avance ? (
          <span className="text-sm text-mute">Se marcará como vista al ver el 90 % del video.</span>
        ) : (
          <button className="btn btn-primary" onClick={() => completar.mutate()} disabled={completar.isPending}>
            <Check className="h-4 w-4" aria-hidden /> Marcar como vista
          </button>
        )}
        {l.siguiente_bloqueada && !l.completada && !l.controla_avance && <span className="text-sm text-mute">Al marcarla, se abre la siguiente.</span>}
      </div>
      {completar.isError && <div className="mt-3"><ErrorBox error={completar.error} /></div>}

      <nav aria-label="Navegación entre lecciones" className="mt-8 grid grid-cols-2 gap-3 border-t border-line pt-5">
        {l.anterior_id ? (
          <Link to={`/lecciones/${l.anterior_id}`} className="btn justify-start"><ArrowLeft className="h-4 w-4" aria-hidden /> Anterior</Link>
        ) : <span />}
        {siguienteDeshabilitado ? (
          l.siguiente_id ? <button className="btn justify-end" disabled>Siguiente <Lock className="h-4 w-4" aria-hidden /></button>
            : <Link to={`/cursos/${l.curso_id}`} className="btn btn-primary justify-end">Ir al curso</Link>
        ) : (
          <Link to={`/lecciones/${l.siguiente_id}`} className="btn btn-primary justify-end">Siguiente <ArrowRight className="h-4 w-4" aria-hidden /></Link>
        )}
      </nav>
    </article>
  )
}
