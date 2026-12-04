import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { CalendarPlus, Download, Loader2, Users } from 'lucide-react'
import { useState } from 'react'
import { useParams } from 'react-router-dom'
import { gAlumnos, gAsistencia, gExportar, gExtenderPlazo } from '../../api/gestion'
import { PlazoChip } from '../../components/Plazo'
import { Async, Empty, ErrorBox, Field, Modal, ResponsiveTable, Toast } from '../../components/ui'
import { ESTADO_CHIP, ESTADO_LABEL, fechaCorta, pct } from '../../lib'
import type { AlumnoGestion } from '../../types'

export default function Alumnos() {
  const { id } = useParams()
  const qc = useQueryClient()
  const q = useQuery({ queryKey: ['g-alumnos', id], queryFn: () => gAlumnos(id!) })
  const asistencia = useMutation({
    mutationFn: (a: AlumnoGestion) => gAsistencia(a.inscripcion_id, !a.asistio_presencial),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['g-alumnos', id] }),
  })
  const [ext, setExt] = useState<AlumnoGestion | null>(null)
  const [toast, setToast] = useState<string | null>(null)
  const avisar = (m: string) => { setToast(m); setTimeout(() => setToast(null), 2500) }
  const [exportando, setExportando] = useState(false)
  const [errExp, setErrExp] = useState<unknown>(null)
  const exportar = async () => {
    setExportando(true); setErrExp(null)
    try { await gExportar(id!) } catch (e) { setErrExp(e) } finally { setExportando(false) }
  }

  return (
    <div>
      <div className="mb-4 flex justify-end">
        <button className="btn" onClick={exportar} disabled={exportando}>
          {exportando ? <Loader2 className="h-4 w-4 animate-spin" aria-hidden /> : <Download className="h-4 w-4" aria-hidden />} Exportar a Excel
        </button>
      </div>
      {errExp != null && <div className="mb-4"><ErrorBox error={errExp} /></div>}
      {asistencia.isError && <div className="mb-4"><ErrorBox error={asistencia.error} /></div>}
      <Async q={q} isEmpty={(d) => d.length === 0}
        empty={<Empty title="Todavía no hay alumnos inscritos" icon={<Users className="h-8 w-8" />}>Un administrador puede inscribir alumnos desde la sección Inscribir.</Empty>}>
        {(rows) => (
          <ResponsiveTable
            rows={rows}
            rowKey={(r) => r.inscripcion_id}
            cols={[
              { header: 'Alumno', primary: true, cell: (r) => <span>{r.nombre} <span className="font-normal text-mute">· {r.rut}</span></span> },
              { header: 'Avance', cell: (r) => `${pct(r.progreso_pct)} (${r.lecciones_completadas} lecc.)` },
              { header: 'Intentos', cell: (r) => r.intentos.length === 0 ? '—' : r.intentos.map((i) => `${Math.round(i.porcentaje)}%`).join(' · ') },
              { header: 'Mejor nota', cell: (r) => pct(r.mejor_porcentaje) },
              { header: 'Estado', cell: (r) => <span className={ESTADO_CHIP[r.estado_alumno]}>{ESTADO_LABEL[r.estado_alumno]}</span> },
              {
                header: 'Plazo',
                cell: (r) => (
                  <span className="inline-flex flex-wrap items-center gap-2">
                    {r.fecha_limite ? <PlazoChip p={r} /> : <span className="text-mute">Sin plazo</span>}
                    <button className="btn btn-sm" onClick={() => setExt(r)}>
                      <CalendarPlus className="h-4 w-4" aria-hidden /> Extender plazo
                    </button>
                  </span>
                ),
              },
              {
                header: 'Asistencia presencial',
                cell: (r) => (
                  <label className="inline-flex items-center gap-2">
                    <input type="checkbox" className="h-5 w-5 accent-[rgb(var(--ember))]" checked={r.asistio_presencial}
                      disabled={asistencia.isPending} onChange={() => asistencia.mutate(r)} />
                    <span className="text-sm text-mute">{r.asistio_presencial ? fechaCorta(r.fecha_asistencia) : 'Sin registrar'}</span>
                    <span className="sr-only">Asistencia presencial de {r.nombre}</span>
                  </label>
                ),
              },
            ]}
          />
        )}
      </Async>

      <Modal open={!!ext} onClose={() => setExt(null)} title="Extender plazo">
        {ext && (
          <ExtenderForm
            key={ext.inscripcion_id}
            alumno={ext}
            onClose={() => setExt(null)}
            onDone={() => { setExt(null); qc.invalidateQueries({ queryKey: ['g-alumnos', id] }); avisar('Plazo actualizado') }}
          />
        )}
      </Modal>
      <Toast msg={toast} />
    </div>
  )
}

function ExtenderForm({ alumno, onClose, onDone }: { alumno: AlumnoGestion; onClose: () => void; onDone: () => void }) {
  const [fecha, setFecha] = useState(alumno.fecha_limite ?? '')
  const m = useMutation({ mutationFn: (f: string | null) => gExtenderPlazo(alumno.inscripcion_id, f), onSuccess: onDone })
  return (
    <div className="space-y-4">
      <p className="text-mute">
        {alumno.nombre}{alumno.fecha_limite ? <> · plazo actual <strong className="text-ink">{fechaCorta(alumno.fecha_limite)}</strong></> : ' · sin plazo'}.
        El curso se desbloquea al guardar una fecha futura; los recordatorios se vuelven a enviar.
      </p>
      <Field label="Nueva fecha límite">{(i) => <input id={i} type="date" className="input" value={fecha} onChange={(e) => setFecha(e.target.value)} />}</Field>
      {m.isError && <ErrorBox error={m.error} />}
      <div className="flex flex-wrap justify-end gap-2">
        <button className="btn" onClick={onClose}>Cancelar</button>
        <button className="btn" disabled={m.isPending} onClick={() => m.mutate(null)}>Usar fecha del curso</button>
        <button className="btn btn-primary" disabled={!fecha || m.isPending} onClick={() => m.mutate(fecha)}>Guardar</button>
      </div>
    </div>
  )
}
