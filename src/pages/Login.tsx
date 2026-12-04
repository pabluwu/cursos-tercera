import { Flame, Loader2 } from 'lucide-react'
import { useState } from 'react'
import { useForm } from 'react-hook-form'
import { Navigate, useNavigate } from 'react-router-dom'
import { fetchMe, login } from '../api/client'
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
    <div className="grid min-h-screen lg:grid-cols-2">
      <div className="relative hidden overflow-hidden bg-carbon-900 p-12 text-arena-100 lg:flex lg:flex-col lg:justify-between">
        <div className="flex items-center gap-2 font-display text-xl font-extrabold"><Flame className="h-7 w-7 text-brasa-400" aria-hidden /> Cursos · Tercera Compañía</div>
        <div>
          <div className="mb-6 flex gap-2" aria-hidden>
            {['C', 'A', 'L', 'M', 'A'].map((l, i) => (
              <span key={i} className="brasa-on flex h-16 w-16 items-center justify-center rounded-xl bg-brasa-500 font-display text-4xl font-extrabold text-white" style={{ animationDelay: `${i * 120}ms` }}>{l}</span>
            ))}
          </div>
          <p className="max-w-md font-display text-3xl font-bold leading-tight">Cuidarse entre bomberos también es parte del servicio.</p>
        </div>
        <p className="text-sm text-arena-400">Programa CALMA · salud mental para bomberos</p>
      </div>

      <div className="flex items-center justify-center px-5 py-10">
        <form onSubmit={handleSubmit(onSubmit)} className="w-full max-w-sm space-y-5" noValidate>
          <div className="flex items-center gap-2 font-display text-xl font-extrabold lg:hidden"><Flame className="h-6 w-6 text-ember" aria-hidden /> Cursos</div>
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
            <label htmlFor="password" className="label">Contraseña</label>
            <input id="password" type="password" className="input" autoComplete="current-password" aria-invalid={!!errors.password}
              {...register('password', { required: 'Ingresa tu contraseña' })} />
            {errors.password && <p className="mt-1 text-sm text-ember">{errors.password.message}</p>}
          </div>
          {error && <p role="alert" className="rounded-xl border border-ember/40 bg-ember-soft px-3 py-2 text-ember">{error}</p>}
          <button className="btn btn-primary w-full" disabled={busy}>
            {busy && <Loader2 className="h-4 w-4 animate-spin" aria-hidden />} Entrar
          </button>
        </form>
      </div>
    </div>
  )
}
