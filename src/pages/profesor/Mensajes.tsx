import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { Mail, Send } from 'lucide-react'
import { useEffect, useState } from 'react'
import { useParams } from 'react-router-dom'
import { gDestinatarios, gEnviarMensaje, gMensajes } from '../../api/gestion'
import { Async, Confirm, Empty, ErrorBox, Field, Select, Toast } from '../../components/ui'
import { fecha } from '../../lib'
import type { FiltroMensaje } from '../../types'

const FILTROS: { value: FiltroMensaje; label: string }[] = [
  { value: 'todos', label: 'Todos los inscritos' },
  { value: 'sin_terminar', label: 'Con lecciones sin terminar' },
  { value: 'no_aprobados', label: 'Que aún no aprueban' },
  { value: 'vencidos', label: 'Con el plazo vencido' },
]
const filtroLabel = (f: FiltroMensaje) => FILTROS.find((x) => x.value === f)?.label ?? f

export default function Mensajes() {
  const { id } = useParams()
  const qc = useQueryClient()
  const [asunto, setAsunto] = useState('')
  const [cuerpo, setCuerpo] = useState('')
  const [filtro, setFiltro] = useState<FiltroMensaje>('todos')
  const [filtroDeb, setFiltroDeb] = useState<FiltroMensaje>('todos')
  const [confirmar, setConfirmar] = useState(false)
  const [toast, setToast] = useState<string | null>(null)

  // El contador consulta al servidor solo cuando el filtro se asienta.
  useEffect(() => {
    const t = setTimeout(() => setFiltroDeb(filtro), 300)
    return () => clearTimeout(t)
  }, [filtro])

  const dest = useQuery({ queryKey: ['g-destinatarios', id, filtroDeb], queryFn: () => gDestinatarios(id!, filtroDeb) })
  const hist = useQuery({ queryKey: ['g-mensajes', id], queryFn: () => gMensajes(id!) })

  const enviar = useMutation({
    mutationFn: () => gEnviarMensaje(id!, { asunto: asunto.trim(), cuerpo: cuerpo.trim(), filtro }),
    onSuccess: (r) => {
      setConfirmar(false)
      setAsunto('')
      setCuerpo('')
      qc.invalidateQueries({ queryKey: ['g-mensajes', id] })
      setToast(`Mensaje enviado a ${r.enviados} ${r.enviados === 1 ? 'alumno' : 'alumnos'}${r.sin_correo ? ` (${r.sin_correo} sin correo)` : ''}`)
      setTimeout(() => setToast(null), 3500)
    },
  })

  const actualizando = filtro !== filtroDeb || dest.isFetching
  const d = dest.data
  const sinDestino = !d || d.con_correo === 0
  const listo = asunto.trim() && cuerpo.trim() && !sinDestino && !actualizando

  return (
    <div className="space-y-8">
      <section className="card space-y-4 p-5" aria-labelledby="msg-t">
        <h2 id="msg-t" className="text-xl font-bold">Nuevo mensaje</h2>
        <p className="text-mute">Se envía por correo, uno por alumno, y queda visible como aviso dentro del curso.</p>
        <Field label="Destinatarios">{(i) => (
          <Select id={i} value={filtro} onChange={(e) => setFiltro(e.target.value as FiltroMensaje)}>
            {FILTROS.map((f) => <option key={f.value} value={f.value}>{f.label}</option>)}
          </Select>
        )}</Field>
        <p role="status" aria-live="polite" className="rounded-xl border border-line bg-raised px-4 py-3">
          {dest.isError ? (
            <span className="text-ember">No pudimos calcular los destinatarios.</span>
          ) : !d ? (
            <span className="text-mute">Calculando destinatarios…</span>
          ) : (
            <span className={actualizando ? 'text-mute' : ''}>
              <strong>{d.total}</strong> {d.total === 1 ? 'alumno cumple' : 'alumnos cumplen'} el filtro · recibirán correo <strong>{d.con_correo}</strong>
              {d.sin_correo > 0 && <span className="text-warn"> · {d.sin_correo} no tienen correo registrado y solo verán el aviso en el curso</span>}
            </span>
          )}
        </p>
        <Field label="Asunto">{(i) => <input id={i} className="input" maxLength={200} value={asunto} onChange={(e) => setAsunto(e.target.value)} />}</Field>
        <Field label="Mensaje">{(i) => <textarea id={i} rows={6} className="input" value={cuerpo} onChange={(e) => setCuerpo(e.target.value)} />}</Field>
        <div className="flex justify-end">
          <button className="btn btn-primary" disabled={!listo} onClick={() => setConfirmar(true)}>
            <Send className="h-4 w-4" aria-hidden /> Enviar mensaje
          </button>
        </div>
      </section>

      <section aria-labelledby="hist-t">
        <h2 id="hist-t" className="mb-3 text-xl font-bold">Historial</h2>
        <Async q={hist} isEmpty={(x) => x.length === 0} empty={<Empty title="Aún no has enviado mensajes" icon={<Mail className="h-8 w-8" />}>Los mensajes de este curso aparecerán aquí.</Empty>}>
          {(rows) => (
            <ul className="space-y-3">
              {rows.map((m) => (
                <li key={m.id} className="card p-4">
                  <div className="flex flex-wrap items-baseline justify-between gap-x-3">
                    <h3 className="font-bold">{m.asunto}</h3>
                    <span className="text-sm text-mute">{fecha(m.fecha)}</span>
                  </div>
                  <p className="mt-1 text-sm text-mute">
                    {m.autor_nombre} · {filtroLabel(m.filtro)} · {m.enviados} {m.enviados === 1 ? 'correo enviado' : 'correos enviados'}
                  </p>
                  <p className="mt-2 whitespace-pre-line">{m.cuerpo}</p>
                </li>
              ))}
            </ul>
          )}
        </Async>
      </section>

      <Confirm open={confirmar} title="Enviar mensaje" confirmLabel="Enviar" busy={enviar.isPending}
        onConfirm={() => enviar.mutate()} onCancel={() => setConfirmar(false)}>
        Se enviará «{asunto.trim()}» a <strong className="text-ink">{d?.con_correo ?? 0}</strong> {d?.con_correo === 1 ? 'alumno' : 'alumnos'} ({filtroLabel(filtro).toLowerCase()}).
        Esta acción no se puede deshacer.
        {enviar.isError && <div className="mt-3"><ErrorBox error={enviar.error} /></div>}
      </Confirm>
      <Toast msg={toast} />
    </div>
  )
}
