import { ArrowLeft, Loader2, MailCheck } from 'lucide-react'
import { useState } from 'react'
import { useForm } from 'react-hook-form'
import { Link } from 'react-router-dom'
import { solicitarResetPassword } from '../api/client'
import AuthLayout from '../layout/AuthLayout'

interface F { rut: string }

export default function PasswordResetRequest() {
  const { register, handleSubmit, formState: { errors } } = useForm<F>()
  const [error, setError] = useState<string | null>(null)
  const [busy, setBusy] = useState(false)
  const [enviado, setEnviado] = useState(false)

  const onSubmit = async (v: F) => {
    setBusy(true)
    setError(null)
    try {
      await solicitarResetPassword(v.rut.trim())
      setEnviado(true)
    } catch (e) {
      setError(e instanceof Error ? e.message : 'No se pudo solicitar el restablecimiento.')
    } finally {
      setBusy(false)
    }
  }

  return (
    <AuthLayout>
      <Link to="/login" className="inline-flex items-center gap-1 text-sm text-mute hover:text-ink"><ArrowLeft className="h-4 w-4" aria-hidden /> Volver a ingresar</Link>
      {enviado ? (
        <div className="space-y-3" role="status">
          <MailCheck className="h-10 w-10 text-ok" aria-hidden />
          <h1 className="text-3xl font-extrabold">Revisa tu correo</h1>
          <p className="text-mute">
            Te enviamos un enlace para crear una nueva contraseña. Es la misma para la intranet y para Cursos.
            Si no lo ves en unos minutos, revisa la carpeta de spam.
          </p>
        </div>
      ) : (
        <form onSubmit={handleSubmit(onSubmit)} className="space-y-5" noValidate>
          <div>
            <h1 className="text-3xl font-extrabold">Recupera tu contraseña</h1>
            <p className="mt-1 text-mute">Ingresa tu RUT y te enviaremos un enlace al correo registrado. Sirve para la intranet y para Cursos.</p>
          </div>
          <div>
            <label htmlFor="rut" className="label">RUT</label>
            <input id="rut" className="input" inputMode="text" autoComplete="username" placeholder="12345678-9" aria-invalid={!!errors.rut}
              {...register('rut', { required: 'Ingresa tu RUT' })} />
            {errors.rut && <p className="mt-1 text-sm text-ember">{errors.rut.message}</p>}
          </div>
          {error && <p role="alert" className="rounded-xl border border-ember/40 bg-ember-soft px-3 py-2 text-ember">{error}</p>}
          <button className="btn btn-primary w-full" disabled={busy}>
            {busy && <Loader2 className="h-4 w-4 animate-spin" aria-hidden />} Enviar enlace
          </button>
        </form>
      )}
    </AuthLayout>
  )
}
