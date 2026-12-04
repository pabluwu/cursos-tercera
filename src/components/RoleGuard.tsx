import { Navigate, Outlet } from 'react-router-dom'
import { useAuth } from '../store/auth'
import { homeDe } from '../lib'
import type { Rol } from '../types'

/** Permite el paso si la vista activa (y por tanto un rol real del usuario) está en `vistas`. */
export default function RoleGuard({ vistas }: { vistas: Rol[] }) {
  const me = useAuth((s) => s.me)
  if (!me) return <Navigate to="/login" replace />
  const permitido = vistas.some((v) => me.roles.includes(v)) && vistas.includes(me.vista_activa)
  if (!permitido) return <Navigate to={homeDe(me.vista_activa)} replace />
  return <Outlet />
}
