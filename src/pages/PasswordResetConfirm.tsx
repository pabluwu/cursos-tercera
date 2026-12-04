import { CircleCheck, Loader2 } from 'lucide-react'
import { useState } from 'react'
import { useForm } from 'react-hook-form'
import { Link, useSearchParams } from 'react-router-dom'
import { confirmarResetPassword } from '../api/client'
import AuthLayout from '../layout/AuthLayout'

interface F { nueva: string; confirmacion: string }

export default function PasswordResetConfirm() {
  const [params] = useSearchParams()
  const uid = params.get('uid')
  const token = params.get('token')
  const { register, handleSubmit, getValues, formState: { errors } } = useForm<F>()
  const [error, setError] = useState<string | null>(null)
  const [busy, setBusy] = useState(false)
  const [listo, setListo] = useState(false)

  const onSubmit = async (v: F) => {
    if (!uid || !token) return
    setBusy(true)
    setError(null)
    try {
      await confirmarResetPassword(uid, token, v.nueva, v.confirmacion)
      setListo(true)
    } catch (e) {
      setError(e instanceof Error ? e.message : 'No se pudo actualizar la contraseña.')
    } finally {
      setBusy(false)
    }
  }

  if (!uid || !token) {
    return (
      <AuthLayout>
        <h1 className="text-3xl font-extrabold">Enlace incompleto</h1>
        <p className="text-mute">Abre el enlace tal como llegó en el correo, o pide uno nuevo.</p>
        <Link to="/password-reset" className="btn btn-primary w-full">Pedir un enlace nuevo</Link>
      </AuthLayout>
    )
  }

  return (
    <AuthLayout>
      {listo ? (
        <div className="space-y-3" role="status">
          <CircleCheck className="h-10 w-10 text-ok" aria-hidden />
          <h1 className="text-3xl font-extrabold">Contraseña actualizada</h1>
          <p className="text-mute">Ya puedes ingresar con tu nueva contraseña, aquí y en la intranet.</p>
          <Link to="/login" className="btn btn-primary w-full">Ingresar</Link>
        </div>
      ) : (
        <form onSubmit={handleSubmit(onSubmit)} className="space-y-5" noValidate>
          <div>
            <h1 className="text-3xl font-extrabold">Crea tu nueva contraseña</h1>
            <p className="mt-1 text-mute">La usarás para entrar a la intranet y a Cursos.</p>
          </div>
          <div>
            <label htmlFor="nueva" className="label">Nueva contraseña</label>
            <input id="nueva" type="password" className="input" autoComplete="new-password" aria-invalid={!!errors.nueva}
              {...register('nueva', { required: 'Ingresa una contraseña', minLength: { value: 8, message: 'Usa al menos 8 caracteres' } })} />
            {errors.nueva && <p className="mt-1 text-sm text-ember">{errors.nueva.message}</p>}
          </div>
          <div>
            <label htmlFor="confirmacion" className="label">Repite la contraseña</label>
            <input id="confirmacion" type="password" className="input" autoComplete="new-password" aria-invalid={!!errors.confirmacion}
              {...register('confirmacion', { validate: (v) => v === getValues('nueva') || 'Las contraseñas no coinciden' })} />
            {errors.confirmacion && <p className="mt-1 text-sm text-ember">{errors.confirmacion.message}</p>}
          </div>
          {error && (
            <div role="alert" className="space-y-1 rounded-xl border border-ember/40 bg-ember-soft px-3 py-2 text-ember">
              <p>{error}</p>
              <Link to="/password-reset" className="text-sm font-medium underline">Pedir un enlace nuevo</Link>
            </div>
          )}
          <button className="btn btn-primary w-full" disabled={busy}>
            {busy && <Loader2 className="h-4 w-4 animate-spin" aria-hidden />} Guardar contraseña
          </button>
        </form>
      )}
    </AuthLayout>
  )
}
