import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { Archive, Pencil, UserCog } from 'lucide-react'
import { useState } from 'react'
import { Link } from 'react-router-dom'
import { aUsuarios } from '../../api/admin'
import { gEditarCurso, gListarCursos } from '../../api/gestion'
import { Async, Empty, ErrorBox, Modal, PageHeader, ResponsiveTable } from '../../components/ui'
import { ESTADO_CURSO_CHIP } from '../../lib'
import type { CursoGestion } from '../../types'

export default function AdminCursos() {
  const qc = useQueryClient()
  const q = useQuery({ queryKey: ['g-cursos'], queryFn: gListarCursos })
  const [asignar, setAsignar] = useState<CursoGestion | null>(null)
  const archivar = useMutation({
    mutationFn: (c: CursoGestion) => gEditarCurso(c.id, { estado: c.estado === 'archivado' ? 'borrador' : 'archivado' }),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['g-cursos'] }),
  })

  return (
    <>
      <PageHeader title="Cursos" subtitle="Todos los cursos de la plataforma. Asigna profesores o archiva los que ya no se usan." />
      {archivar.isError && <div className="mb-4"><ErrorBox error={archivar.error} /></div>}
      <Async q={q} isEmpty={(d) => d.length === 0} empty={<Empty title="No hay cursos todavía">Los profesores pueden crear cursos desde su vista.</Empty>}>
        {(rows) => (
          <ResponsiveTable
            rows={rows}
            rowKey={(c) => c.id}
            cols={[
              { header: 'Curso', primary: true, cell: (c) => c.titulo },
              { header: 'Estado', cell: (c) => <span className={ESTADO_CURSO_CHIP[c.estado]}>{c.estado}</span> },
              { header: 'Profesores', cell: (c) => c.profesores_detalle.map((p) => p.nombre).join(', ') || 'Sin asignar' },
              { header: 'Alumnos', cell: (c) => c.num_alumnos },
              {
                header: 'Acciones',
                cell: (c) => (
                  <div className="flex flex-wrap justify-end gap-1 md:justify-start">
                    <Link to={`/gestion/cursos/${c.id}`} className="btn btn-sm"><Pencil className="h-4 w-4" aria-hidden /> Abrir</Link>
                    <button className="btn btn-sm" onClick={() => setAsignar(c)}><UserCog className="h-4 w-4" aria-hidden /> Profesores</button>
                    <button className="btn btn-sm" onClick={() => archivar.mutate(c)} disabled={archivar.isPending}><Archive className="h-4 w-4" aria-hidden /> {c.estado === 'archivado' ? 'Restaurar' : 'Archivar'}</button>
                  </div>
                ),
              },
            ]}
          />
        )}
      </Async>
      <Modal open={!!asignar} onClose={() => setAsignar(null)} title={`Profesores de ${asignar?.titulo ?? ''}`}>
        {asignar && <AsignarProfes key={asignar.id} curso={asignar} onDone={() => { setAsignar(null); qc.invalidateQueries({ queryKey: ['g-cursos'] }) }} />}
      </Modal>
    </>
  )
}

function AsignarProfes({ curso, onDone }: { curso: CursoGestion; onDone: () => void }) {
  const q = useQuery({ queryKey: ['a-usuarios', '', 'profesor'], queryFn: () => aUsuarios({ rol: 'profesor' }) })
  const [sel, setSel] = useState<Set<number>>(new Set(curso.profesores))
  const guardar = useMutation({ mutationFn: () => gEditarCurso(curso.id, { profesores: [...sel] }), onSuccess: onDone })
  return (
    <div className="space-y-4">
      <Async q={q} isEmpty={(d) => d.length === 0} empty={<Empty title="No hay usuarios con rol profesor">Asigna el rol en la sección Usuarios.</Empty>}>
        {(us) => (
          <fieldset>
            <legend className="label">Profesores del curso</legend>
            <ul className="space-y-1">
              {us.map((u) => (
                <li key={u.id}>
                  <label className="flex items-center gap-3 rounded-lg px-2 py-2 hover:bg-raised">
                    <input type="checkbox" className="h-5 w-5 accent-[rgb(var(--ember))]" checked={sel.has(u.id)}
                      onChange={(e) => setSel((s) => { const n = new Set(s); if (e.target.checked) n.add(u.id); else n.delete(u.id); return n })} />
                    {u.nombre} <span className="text-sm text-mute">{u.rut}</span>
                  </label>
                </li>
              ))}
            </ul>
          </fieldset>
        )}
      </Async>
      {guardar.isError && <ErrorBox error={guardar.error} />}
      <div className="flex justify-end"><button className="btn btn-primary" disabled={guardar.isPending} onClick={() => guardar.mutate()}>Guardar</button></div>
    </div>
  )
}
