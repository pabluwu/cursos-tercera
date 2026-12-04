import { useQuery } from '@tanstack/react-query'
import { BookOpen } from 'lucide-react'
import { Link } from 'react-router-dom'
import { listarCursos } from '../../api/cursos'
import { PlazoChip } from '../../components/Plazo'
import PreviewBanner from '../../components/PreviewBanner'
import ProgressRing from '../../components/ProgressRing'
import { Async, Empty, PageHeader } from '../../components/ui'
import { ESTADO_CHIP, ESTADO_LABEL } from '../../lib'
import { useAuth } from '../../store/auth'

export default function MisCursos() {
  const me = useAuth((s) => s.me)
  const q = useQuery({ queryKey: ['cursos'], queryFn: listarCursos })
  return (
    <>
      <PageHeader title={`Hola, ${me?.nombre.split(' ')[0] ?? ''}`} subtitle="Tus cursos y cuánto llevas avanzado." />
      <Async
        q={q}
        isEmpty={(d) => d.length === 0}
        empty={<Empty title="Aún no tienes cursos" icon={<BookOpen className="h-8 w-8" />}>Cuando te inscriban en un curso, aparecerá aquí.</Empty>}
      >
        {(cursos) => (
          <>
            {cursos.some((c) => c.preview) && <PreviewBanner />}
            <ul className="grid gap-4 sm:grid-cols-2">
              {cursos.map((c) => (
                <li key={c.id}>
                  <Link to={`/cursos/${c.id}`} className="card flex h-full flex-col gap-4 overflow-hidden p-5 transition-shadow hover:shadow-lift">
                    <div className="flex items-start justify-between gap-4">
                      <div className="min-w-0">
                        <h2 className="text-xl font-bold">{c.titulo}</h2>
                        <p className="mt-1 line-clamp-2 text-mute">{c.descripcion}</p>
                      </div>
                      <ProgressRing pct={c.progreso_pct} size={64} />
                    </div>
                    <div className="mt-auto flex items-center justify-between gap-2">
                      <span className="flex flex-wrap items-center gap-1.5">
                        <span className={ESTADO_CHIP[c.estado_alumno]}>{ESTADO_LABEL[c.estado_alumno]}</span>
                        <PlazoChip p={c} />
                      </span>
                      <span className="text-sm text-mute">{c.lecciones_completadas} de {c.lecciones_total} lecciones</span>
                    </div>
                  </Link>
                </li>
              ))}
            </ul>
          </>
        )}
      </Async>
    </>
  )
}
