import { useQuery } from '@tanstack/react-query'
import { NavLink, Outlet, useParams } from 'react-router-dom'
import { gCurso } from '../../api/gestion'
import { Async } from '../../components/ui'
import { ESTADO_CURSO_CHIP } from '../../lib'

const TABS = [
  { to: '', label: 'Contenido', end: true },
  { to: 'preguntas', label: 'Preguntas' },
  { to: 'evaluaciones', label: 'Evaluación' },
  { to: 'alumnos', label: 'Alumnos' },
  { to: 'mensajes', label: 'Mensajes' },
  { to: 'estadisticas', label: 'Estadísticas' },
]

export default function CursoLayout() {
  const { id } = useParams()
  const q = useQuery({ queryKey: ['g-curso', id], queryFn: () => gCurso(id!) })
  return (
    <Async q={q}>
      {(c) => (
        <>
          <NavLink to="/gestion" className="text-sm text-mute underline-offset-4 hover:underline">← Mis cursos</NavLink>
          <div className="mb-4 mt-2 flex flex-wrap items-center gap-3">
            <h1 className="text-2xl font-extrabold sm:text-3xl">{c.titulo}</h1>
            <span className={ESTADO_CURSO_CHIP[c.estado]}>{c.estado}</span>
          </div>
          <nav aria-label="Secciones del curso" className="-mx-4 mb-6 overflow-x-auto border-b border-line px-4 lg:mx-0 lg:px-0">
            <ul className="flex min-w-max gap-1">
              {TABS.map((t) => (
                <li key={t.label}>
                  <NavLink
                    to={t.to}
                    end={t.end}
                    className={({ isActive }) =>
                      `-mb-px block min-h-[44px] border-b-2 px-3 py-2.5 font-medium ${isActive ? 'border-ember text-ember' : 'border-transparent text-mute hover:text-ink'}`
                    }
                  >
                    {t.label}
                  </NavLink>
                </li>
              ))}
            </ul>
          </nav>
          <Outlet />
        </>
      )}
    </Async>
  )
}
