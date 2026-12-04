import Player from '@vimeo/player'
import { useEffect, useRef, useState } from 'react'

type Proveedor = 'mp4' | 'vimeo' | 'otro'

function detectar(url: string): Proveedor {
  if (/\.(mp4|webm|ogg|m4v)(\?|#|$)/i.test(url)) return 'mp4'
  if (/vimeo\.com/i.test(url)) return 'vimeo'
  return 'otro'
}

function embed(url: string): string {
  const yt = url.match(/(?:youtube\.com\/watch\?v=|youtu\.be\/)([\w-]{6,})/i)
  return yt ? `https://www.youtube.com/embed/${yt[1]}` : url
}

const mmss = (s: number) => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}`

const UMBRAL = 0.9 // fracción vista para completar
const SALTO = 1 // segundos de holgura antes de considerar un adelanto
const ENVIO_MS = 10_000

interface Props {
  url: string
  titulo: string
  completada: boolean
  /** true: no se puede adelantar y el avance se informa al servidor (false en vista previa). */
  controlaAvance: boolean
  /** Máximo ya visto (retoma aquí). */
  segundosVistos: number
  /** Informa el máximo alcanzado; debe rechazar si falla. */
  onProgress: (segundos: number, duracion: number, keepalive?: boolean) => Promise<unknown>
  onComplete: () => void
}

/**
 * MP4 y Vimeo: sin adelantar, velocidad fija 1x, retoma en `segundosVistos` y completa una sola vez al 90 %
 * (después de enviar el último progreso). Sin `controlaAvance` (vista previa) no hay restricciones.
 * Otros proveedores: iframe y botón manual.
 */
export default function VideoPlayer({ url, titulo, completada, controlaAvance, segundosVistos, onProgress, onComplete }: Props) {
  const proveedor = detectar(url)
  const control = controlaAvance && proveedor !== 'otro'

  const maxRef = useRef(segundosVistos)
  const durRef = useRef(0)
  const enviadoRef = useRef(segundosVistos)
  const cadena = useRef<Promise<boolean>>(Promise.resolve(true))
  const disparado = useRef(completada)
  const ultimoFallo = useRef(0)
  const cb = useRef(onComplete)
  const prog = useRef(onProgress)
  const vimeoRef = useRef<HTMLDivElement>(null)
  const avisoT = useRef<number | undefined>(undefined)

  const [maxPct, setMaxPct] = useState(0)
  const [aviso, setAviso] = useState<number | null>(null)

  useEffect(() => {
    cb.current = onComplete
    prog.current = onProgress
  })

  const pintar = () => {
    if (durRef.current > 0) setMaxPct(Math.min(100, (maxRef.current / durRef.current) * 100))
  }

  const avisar = () => {
    setAviso(maxRef.current)
    window.clearTimeout(avisoT.current)
    avisoT.current = window.setTimeout(() => setAviso(null), 3500)
  }

  /** Envía el máximo alcanzado, en serie. Resuelve true si no quedó nada pendiente por error. */
  const enviar = (keepalive = false): Promise<boolean> => {
    const seg = maxRef.current
    const dur = durRef.current
    if (!control || dur <= 0 || seg <= enviadoRef.current) return cadena.current
    const anterior = enviadoRef.current
    enviadoRef.current = seg
    const p = cadena.current.then(() =>
      prog.current(seg, dur, keepalive).then(
        () => true,
        () => {
          if (enviadoRef.current === seg) enviadoRef.current = anterior
          return false
        },
      ),
    )
    cadena.current = p
    return p
  }

  /** Completa una sola vez, tras confirmar el último progreso. */
  const completarSiCorresponde = () => {
    if (disparado.current || durRef.current <= 0 || maxRef.current < UMBRAL * durRef.current) return
    if (Date.now() - ultimoFallo.current < 5000) return
    disparado.current = true
    enviar().then((ok) => {
      if (ok) {
        cb.current()
      } else {
        disparado.current = false
        ultimoFallo.current = Date.now()
      }
    })
  }

  /** Sin control (vista previa): comportamiento simple al 90 %. */
  const disparar = () => {
    if (disparado.current) return
    disparado.current = true
    cb.current()
  }

  // Envío periódico + al ocultar/cerrar la pestaña + al salir de la lección.
  useEffect(() => {
    if (!control) return
    const t = window.setInterval(() => void enviar(), ENVIO_MS)
    const ocultar = () => {
      if (document.visibilityState === 'hidden') void enviar(true)
    }
    const salir = () => void enviar(true)
    document.addEventListener('visibilitychange', ocultar)
    window.addEventListener('pagehide', salir)
    return () => {
      window.clearInterval(t)
      document.removeEventListener('visibilitychange', ocultar)
      window.removeEventListener('pagehide', salir)
      void enviar(true)
      window.clearTimeout(avisoT.current)
    }
    // enviar solo usa refs; se recrea en cada render pero su efecto depende únicamente de `control`.
    // oxlint-disable-next-line react-hooks/exhaustive-deps
  }, [control])

  useEffect(() => {
    if (proveedor !== 'vimeo' || !vimeoRef.current) return
    const p = new Player(vimeoRef.current, { url: url as `https://vimeo.com/${number}`, responsive: true, speed: !control })
    const bloquear = () => {
      p.setCurrentTime(maxRef.current).catch(() => {})
      avisar()
    }
    p.on('loaded', () => {
      p.getDuration().then((d) => {
        durRef.current = d
        pintar()
      }).catch(() => {})
      if (control && maxRef.current > SALTO) p.setCurrentTime(maxRef.current).catch(() => {})
    })
    p.on('timeupdate', (d: { seconds: number; percent: number; duration: number }) => {
      durRef.current = d.duration
      if (!control) {
        if (d.percent >= UMBRAL) disparar()
        return
      }
      if (d.seconds > maxRef.current + SALTO + 0.5) return bloquear()
      if (d.seconds > maxRef.current) {
        maxRef.current = d.seconds
        pintar()
      }
      completarSiCorresponde()
    })
    if (control) {
      p.on('seeked', (d: { seconds: number }) => {
        if (d.seconds > maxRef.current + SALTO) bloquear()
      })
      p.on('playbackratechange', (d: { playbackRate: number }) => {
        if (d.playbackRate !== 1) p.setPlaybackRate(1).catch(() => {})
      })
      p.on('pause', () => void enviar())
    }
    p.on('ended', () => {
      if (!control) return disparar()
      maxRef.current = Math.max(maxRef.current, durRef.current)
      pintar()
      void enviar()
      completarSiCorresponde()
    })
    return () => {
      p.destroy().catch(() => {})
    }
    // oxlint-disable-next-line react-hooks/exhaustive-deps
  }, [url, proveedor, control])

  const barra = control && (
    <div className="mt-3">
      <div className="flex flex-wrap items-center justify-between gap-x-4 text-sm text-mute">
        <span>Puedes retroceder, pero no adelantar.</span>
        <span>Avance máximo {Math.round(maxPct)} %</span>
      </div>
      <div
        role="progressbar"
        aria-label="Avance máximo del video"
        aria-valuemin={0}
        aria-valuemax={100}
        aria-valuenow={Math.round(maxPct)}
        className="relative mt-1.5 h-2 overflow-hidden rounded-full border border-line bg-raised"
      >
        <div className="h-full bg-ember transition-[width]" style={{ width: `${maxPct}%` }} />
        <span aria-hidden className="absolute inset-y-0 left-[90%] w-px bg-ink/40" />
      </div>
      <p className="mt-1 text-xs text-mute">La lección se completa sola al llegar al 90 %.</p>
      {aviso !== null && (
        <p role="status" className="mt-2 rounded-lg border border-warn/40 bg-warn-soft px-3 py-2 text-sm text-warn">
          No puedes adelantar: has visto hasta {mmss(aviso)}.
        </p>
      )}
    </div>
  )

  if (proveedor === 'mp4') {
    return (
      <div>
        <video
          src={url}
          controls
          playsInline
          preload="metadata"
          disablePictureInPicture
          controlsList="nodownload noplaybackrate"
          className="aspect-video w-full rounded-card bg-black"
          onLoadedMetadata={(e) => {
            const v = e.currentTarget
            durRef.current = v.duration
            if (!control) return
            v.defaultPlaybackRate = 1
            if (maxRef.current > SALTO && maxRef.current < v.duration - SALTO) v.currentTime = maxRef.current
            pintar()
          }}
          onTimeUpdate={(e) => {
            const v = e.currentTarget
            if (!(v.duration > 0)) return
            durRef.current = v.duration
            if (!control) {
              if (v.currentTime / v.duration >= UMBRAL) disparar()
              return
            }
            if (v.currentTime > maxRef.current + SALTO + 0.5) {
              v.currentTime = maxRef.current
              avisar()
              return
            }
            if (v.currentTime > maxRef.current) {
              maxRef.current = v.currentTime
              pintar()
            }
            completarSiCorresponde()
          }}
          onSeeking={(e) => {
            if (!control) return
            const v = e.currentTarget
            if (v.currentTime > maxRef.current + SALTO) {
              v.currentTime = maxRef.current
              avisar()
            }
          }}
          onRateChange={(e) => {
            if (control && e.currentTarget.playbackRate !== 1) e.currentTarget.playbackRate = 1
          }}
          onPause={() => void enviar()}
          onEnded={(e) => {
            if (!control) return disparar()
            maxRef.current = Math.max(maxRef.current, e.currentTarget.duration || 0)
            pintar()
            void enviar()
            completarSiCorresponde()
          }}
        >
          Tu navegador no puede reproducir este video.
        </video>
        {barra}
      </div>
    )
  }
  if (proveedor === 'vimeo') {
    return (
      <div>
        <div ref={vimeoRef} className="w-full overflow-hidden rounded-card bg-black" aria-label={`Video: ${titulo}`} />
        {barra}
      </div>
    )
  }
  return (
    <iframe
      src={embed(url)}
      title={`Video: ${titulo}`}
      allow="accelerometer; autoplay; encrypted-media; picture-in-picture; fullscreen"
      allowFullScreen
      className="aspect-video w-full rounded-card border border-line bg-black"
    />
  )
}
