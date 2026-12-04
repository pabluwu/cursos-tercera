import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { Ban, Plus } from 'lucide-react'
import { useDeferredValue, useState } from 'react'
import { aAnular, aIntentos, aOtorgar, aUsuarios } from '../../api/admin'
import { gEvaluaciones, gListarCursos } from '../../api/gestion'
import { Async, Empty, ErrorBox, Field, Modal, PageHeader, ResponsiveTable, Select, Toast } from '../../components/ui'
import { fecha, pct } from '../../lib'
import type { IntentoAdmin } from '../../types'

export default function Intentos() {
  const qc = useQueryClient()
  const cursos = useQuery({ queryKey: ['g-cursos'], queryFn: gListarCursos })
  const [curso, setCurso] = useState('')
  const q = useQuery({ queryKey: ['a-intentos', curso], queryFn: () => aIntentos({ curso }), enabled: !!curso })
  const [anular, setAnular] = useState<IntentoAdmin | null>(null)
  const [otorgar, setOtorgar] = useState(false)
  const [toast, setToast] = useState<string | null>(null)
  const avisar = (m: string) => { setToast(m); setTimeout(() => setToast(null), 2500) }

  return (
    <>
      <PageHeader title="Intentos" subtitle="Revisa los intentos de evaluación, otorga uno extra o anula uno."
        actions={<button className="btn btn-primary" disabled={!curso} onClick={() => setOtorgar(true)}><Plus className="h-4 w-4" aria-hidden /> Otorgar intento extra</button>} />
      <div className="mb-4 max-w-md">
        <Field label="Curso">{(i) => (
          <Select id={i} value={curso} onChange={(e) => setCurso(e.target.value)}>
            <option value="">Elige un curso…</option>
            {cursos.data?.map((c) => <option key={c.id} value={c.id}>{c.titulo}</option>)}
          </Select>
        )}</Field>
      </div>

      {!curso ? <Empty title="Elige un curso">Verás aquí los intentos de sus alumnos.</Empty> : (
        <Async q={q} isEmpty={(d) => d.length === 0} empty={<Empty title="Nadie ha rendido todavía" />}>
          {(rows) => (
            <ResponsiveTable
              rows={rows}
              rowKey={(r) => r.id}
              cols={[
                { header: 'Alumno', primary: true, cell: (r) => r.usuario_nombre },
                { header: 'Iniciado', cell: (r) => fecha(r.iniciado_en) },
                { header: 'Enviado', cell: (r) => fecha(r.enviado_en) },
                { header: 'Resultado', cell: (r) => pct(r.porcentaje) },
                {
                  header: 'Estado',
                  cell: (r) => r.anulado ? <span className="chip">Anulado</span>
                    : !r.enviado_en ? <span className="chip chip-warn">En curso</span>
                    : <span className={r.aprobado ? 'chip chip-ok' : 'chip chip-ember'}>{r.aprobado ? 'Aprobado' : 'Reprobado'}</span>,
                },
                { header: 'Acción', cell: (r) => !r.anulado && <button className="btn btn-sm btn-danger" onClick={() => setAnular(r)}><Ban className="h-4 w-4" aria-hidden /> Anular</button> },
              ]}
            />
          )}
        </Async>
      )}

      <Modal open={!!anular} onClose={() => setAnular(null)} title="Anular intento">
        {anular && <Anular key={anular.id} intento={anular} onClose={() => setAnular(null)} onDone={() => { setAnular(null); qc.invalidateQueries({ queryKey: ['a-intentos'] }); avisar('Intento anulado') }} />}
      </Modal>
      <Modal open={otorgar} onClose={() => setOtorgar(false)} title="Otorgar intento extra">
        {otorgar && <Otorgar curso={Number(curso)} onDone={() => { setOtorgar(false); qc.invalidateQueries({ queryKey: ['a-intentos'] }); avisar('Intento extra otorgado') }} />}
      </Modal>
      <Toast msg={toast} />
    </>
  )
}

function Anular({ intento, onClose, onDone }: { intento: IntentoAdmin; onClose: () => void; onDone: () => void }) {
  const [motivo, setMotivo] = useState('')
  const m = useMutation({ mutationFn: () => aAnular(intento.id, motivo), onSuccess: onDone })
  return (
    <div className="space-y-4">
      <p className="text-mute">Se anulará el intento de <strong>{intento.usuario_nombre}</strong>. Un intento anulado no cuenta como usado.</p>
      <Field label="Motivo">{(i) => <textarea id={i} rows={3} className="input" value={motivo} onChange={(e) => setMotivo(e.target.value)} />}</Field>
      {m.isError && <ErrorBox error={m.error} />}
      <div className="flex justify-end gap-2">
        <button className="btn" onClick={onClose}>Cancelar</button>
        <button className="btn btn-danger" disabled={!motivo.trim() || m.isPending} onClick={() => m.mutate()}>Anular intento</button>
      </div>
    </div>
  )
}

function Otorgar({ curso, onDone }: { curso: number; onDone: () => void }) {
  const [search, setSearch] = useState('')
  const s = useDeferredValue(search)
  const [usuario, setUsuario] = useState('')
  const [evaluacion, setEvaluacion] = useState('')
  const [motivo, setMotivo] = useState('')
  const us = useQuery({ queryKey: ['a-usuarios', s, ''], queryFn: () => aUsuarios({ search: s }) })
  const evs = useQuery({ queryKey: ['g-evals', String(curso)], queryFn: () => gEvaluaciones(curso) })
  const m = useMutation({ mutationFn: () => aOtorgar({ usuario: Number(usuario), evaluacion: Number(evaluacion), motivo }), onSuccess: onDone })
  return (
    <div className="space-y-4">
      <Field label="Evaluación">{(i) => (
        <Select id={i} value={evaluacion} onChange={(e) => setEvaluacion(e.target.value)}>
          <option value="">Elige…</option>
          {evs.data?.map((e) => <option key={e.id} value={e.id}>{e.titulo}</option>)}
        </Select>
      )}</Field>
      <Field label="Buscar alumno">{(i) => <input id={i} className="input" placeholder="Nombre o RUT" value={search} onChange={(e) => setSearch(e.target.value)} />}</Field>
      <Field label="Alumno">{(i) => (
        <Select id={i} value={usuario} onChange={(e) => setUsuario(e.target.value)} size={5}>
          {us.data?.map((u) => <option key={u.id} value={u.id}>{u.nombre} · {u.rut}</option>)}
        </Select>
      )}</Field>
      <Field label="Motivo">{(i) => <textarea id={i} rows={2} className="input" value={motivo} onChange={(e) => setMotivo(e.target.value)} />}</Field>
      {m.isError && <ErrorBox error={m.error} />}
      <div className="flex justify-end">
        <button className="btn btn-primary" disabled={!usuario || !evaluacion || !motivo.trim() || m.isPending} onClick={() => m.mutate()}>Otorgar</button>
      </div>
    </div>
  )
}
