import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import {
  BarChart3, BookOpen, ClipboardList, Flame, GraduationCap, History, LogOut, Moon, Sun, Users, UserPlus,
} from 'lucide-react'
import type { LucideIcon } from 'lucide-react'
import { NavLink, Outlet, useNavigate } from 'react-router-dom'
import { fetchMe, setVista } from '../api/client'
import { Select } from '../components/ui'
import { homeDe } from '../lib'
import { useAuth } from '../store/auth'
import { useTema } from '../store/vista'
import type { Rol } from '../types'

interface Item { to: string; label: string; icon: LucideIcon; end?: boolean }

const NAV: Record<Rol, Item[]> = {
  alumno: [{ to: '/', label: 'Mis cursos', icon: BookOpen, end: true }],
  profesor: [{ to: '/gestion', label: 'Mis cursos', icon: GraduationCap }],
  admin: [
    { to: '/admin', label: 'Usuarios', icon: Users, end: true },
    { to: '/admin/cursos', label: 'Cursos', icon: GraduationCap },
    { to: '/admin/inscripciones', label: 'Inscribir', icon: UserPlus },
    { to: '/admin/intentos', label: 'Intentos', icon: ClipboardList },
    { to: '/admin/reportes', label: 'Reportes', icon: BarChart3 },
    { to: '/admin/auditoria', label: 'Auditoría', icon: History },
  ],
}

const ROL_LABEL: Record<Rol, string> = { alumno: 'Alumno', profesor: 'Profesor', admin: 'Administración' }

export default function AppShell() {
  const { me, setMe, logout } = useAuth()
  const { tema, toggle } = useTema()
  const qc = useQueryClient()
  const nav = useNavigate()

  // Mantiene `me` (roles/vista) sincronizado con el servidor.
  useQuery({
    queryKey: ['me'],
    queryFn: async () => {
      const m = await fetchMe()
      setMe(m)
      return m
    },
    staleTime: 60_000,
  })

  const cambiar = useMutation({
    mutationFn: setVista,
    onSuccess: (m) => {
      setMe(m)
      qc.removeQueries({ predicate: (q) => q.queryKey[0] !== 'me' })
      qc.invalidateQueries()
      nav(homeDe(m.vista_activa))
    },
  })

  if (!me) return null
  const items = NAV[me.vista_activa]

  const linkCls = ({ isActive }: { isActive: boolean }) =>
    `flex items-center gap-3 rounded-xl px-3 min-h-[44px] font-medium transition-colors ${
      isActive ? 'bg-ember-soft text-ember' : 'text-mute hover:bg-surface hover:text-ink'
    }`

  return (
    <div className="min-h-screen lg:grid lg:grid-cols-[15rem_1fr]">
      <a href="#contenido" className="sr-only focus:not-sr-only focus:absolute focus:left-3 focus:top-3 focus:z-[60] focus:rounded-lg focus:bg-ember focus:px-3 focus:py-2 focus:text-ember-ink">
        Saltar al contenido
      </a>

      {/* Sidebar escritorio */}
      <aside className="sticky top-0 hidden h-screen flex-col gap-6 border-r border-line bg-surface px-3 py-5 lg:flex">
        <div className="flex items-center gap-2 px-3">
          <Flame className="h-6 w-6 text-ember" aria-hidden />
          <span className="font-display text-lg font-extrabold leading-none">Cursos<br /><span className="text-sm font-medium text-mute">Tercera Compañía</span></span>
        </div>
        <nav aria-label="Principal" className="flex flex-col gap-1">
          {items.map((i) => (
            <NavLink key={i.to} to={i.to} end={i.end} className={linkCls}>
              <i.icon className="h-5 w-5" aria-hidden /> {i.label}
            </NavLink>
          ))}
        </nav>
      </aside>

      <div className="flex min-w-0 flex-col">
        <header className="sticky top-0 z-30 flex items-center gap-2 border-b border-line bg-bg/90 px-4 py-2 backdrop-blur lg:px-8">
          <Flame className="h-6 w-6 text-ember lg:hidden" aria-hidden />
          <span className="font-display font-extrabold lg:hidden">Cursos</span>
          <div className="ml-auto flex items-center gap-2">
            {me.roles.length > 1 && (
              <label className="flex items-center gap-2 text-sm text-mute">
                <span className="hidden sm:inline">Ver como</span>
                <span className="sr-only sm:hidden">Ver como</span>
                <Select
                  auto
                  className="!min-h-[40px] !py-1"
                  value={me.vista_activa}
                  disabled={cambiar.isPending}
                  onChange={(e) => cambiar.mutate(e.target.value)}
                >
                  {me.roles.map((r) => (
                    <option key={r} value={r}>{ROL_LABEL[r]}</option>
                  ))}
                </Select>
              </label>
            )}
            <button className="btn btn-ghost !px-2.5" onClick={toggle} aria-label={tema === 'dark' ? 'Cambiar a tema claro' : 'Cambiar a tema oscuro'}>
              {tema === 'dark' ? <Sun className="h-5 w-5" /> : <Moon className="h-5 w-5" />}
            </button>
            <button
              className="btn btn-ghost !px-2.5"
              onClick={() => {
                logout()
                qc.clear()
                nav('/login')
              }}
              aria-label={`Cerrar sesión de ${me.nombre}`}
              title={me.nombre}
            >
              <LogOut className="h-5 w-5" />
            </button>
          </div>
        </header>

        <main id="contenido" className="mx-auto w-full max-w-5xl flex-1 px-4 pb-28 pt-6 lg:px-8 lg:pb-12">
          {cambiar.isError && <p role="alert" className="mb-4 text-ember">No se pudo cambiar la vista.</p>}
          <Outlet />
        </main>

        {/* Bottom nav móvil */}
        {items.length > 1 && (
          <nav aria-label="Principal" className="fixed inset-x-0 bottom-0 z-40 flex border-t border-line bg-surface pb-[env(safe-area-inset-bottom)] lg:hidden">
            {items.map((i) => (
              <NavLink
                key={i.to}
                to={i.to}
                end={i.end}
                className={({ isActive }) =>
                  `flex min-h-[56px] flex-1 flex-col items-center justify-center gap-0.5 text-[11px] font-medium ${isActive ? 'text-ember' : 'text-mute'}`
                }
              >
                <i.icon className="h-5 w-5" aria-hidden />
                {i.label}
              </NavLink>
            ))}
          </nav>
        )}
      </div>
    </div>
  )
}
