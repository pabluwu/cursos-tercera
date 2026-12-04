import { Eye } from 'lucide-react'

export default function PreviewBanner() {
  return (
    <div role="note" className="mb-5 flex items-start gap-3 rounded-xl border border-warn/40 bg-warn-soft px-4 py-3 text-warn">
      <Eye className="mt-0.5 h-5 w-5 shrink-0" aria-hidden />
      <p>
        <strong>Vista previa.</strong> Estás viendo esto como alumno: tu avance y tus intentos no se registran.
      </p>
    </div>
  )
}
