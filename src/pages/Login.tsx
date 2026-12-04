import { Loader2 } from 'lucide-react'
import { useState } from 'react'
import { useForm } from 'react-hook-form'
import { Link, Navigate, useNavigate } from 'react-router-dom'
import { fetchMe, login } from '../api/client'
import AuthLayout from '../layout/AuthLayout'
import { homeDe } from '../lib'
import { useAuth } from '../store/auth'

interface F { rut: string; password: string }

export default function Login() {
  const { register, handleSubmit, formState: { errors } } = useForm<F>()
  const [error, setError] = useState<string | null>(null)
  const [busy, setBusy] = useState(false)
  const nav = useNavigate()
  const { me, accessToken, setTokens, setMe, logout } = useAuth()

  if (me && accessToken) return <Navigate to={homeDe(me.vista_activa)} replace />

  const onSubmit = async (v: F) => {
    setBusy(true)
    setError(null)
    try {
      const t = await login(v.rut.trim(), v.password)
      setTokens(t.access, t.refresh)
      const m = await fetchMe()
      setMe(m)
      nav(homeDe(m.vista_activa), { replace: true })
    } catch (e) {
      logout()
      setError(e instanceof Error ? e.message : 'No se pudo iniciar sesión')
    } finally {
      setBusy(false)
    }
  }

  return (
    <AuthLayout>
      <form onSubmit={handleSubmit(onSubmit)} className="space-y-5" noValidate>
        <div>
          <h1 className="text-3xl font-extrabold">Ingresa a tus cursos</h1>
          <p className="mt-1 text-mute">Usa el mismo RUT y contraseña de la intranet.</p>
        </div>
        <div>
          <label htmlFor="rut" className="label">RUT</label>
          <input id="rut" className="input" inputMode="text" autoComplete="username" placeholder="12345678-9" aria-invalid={!!errors.rut}
            {...register('rut', { required: 'Ingresa tu RUT' })} />
          {errors.rut && <p className="mt-1 text-sm text-ember">{errors.rut.message}</p>}
        </div>
        <div>
          <div className="flex items-baseline justify-between gap-2">
            <label htmlFor="password" className="label">Contraseña</label>
            <Link to="/password-reset" className="text-sm font-medium text-ember underline-offset-2 hover:underline">¿Olvidaste tu contraseña?</Link>
          </div>
          <input id="password" type="password" className="input" autoComplete="current-password" aria-invalid={!!errors.password}
            {...register('password', { required: 'Ingresa tu contraseña' })} />
          {errors.password && <p className="mt-1 text-sm text-ember">{errors.password.message}</p>}
        </div>
        {error && <p role="alert" className="rounded-xl border border-ember/40 bg-ember-soft px-3 py-2 text-ember">{error}</p>}
        <button className="btn btn-primary w-full" disabled={busy}>
          {busy && <Loader2 className="h-4 w-4 animate-spin" aria-hidden />} Entrar
        </button>
      </form>
    </AuthLayout>
  )
}
