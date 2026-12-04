import {
  DndContext, KeyboardSensor, PointerSensor, closestCenter, useSensor, useSensors, type DragEndEvent,
} from '@dnd-kit/core'
import { SortableContext, arrayMove, sortableKeyboardCoordinates, useSortable, verticalListSortingStrategy } from '@dnd-kit/sortable'
import { CSS } from '@dnd-kit/utilities'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { Eye, EyeOff, FileText, GripVertical, Pencil, PlayCircle, Plus, Trash2, X } from 'lucide-react'
import { useState } from 'react'
import { useParams } from 'react-router-dom'
import {
  gBorrarLeccion, gBorrarModulo, gCrearLeccion, gCrearModulo, gCurso, gEditarCurso, gEditarLeccion, gEditarModulo,
  gReordenarLecciones, gReordenarModulos,
} from '../../api/gestion'
import { Async, Confirm, Empty, ErrorBox, Field, Modal, Select, Toast } from '../../components/ui'
import type { CursoGestion, LeccionGestion, ModuloGestion } from '../../types'

function Handle(props: React.HTMLAttributes<HTMLButtonElement> & { label: string }) {
  const { label, ...rest } = props
  return (
    <button className="btn btn-ghost btn-sm !px-1.5 cursor-grab touch-none" aria-label={label} {...rest}>
      <GripVertical className="h-5 w-5 text-mute" />
    </button>
  )
}

function SortableItem({ id, children }: { id: number; children: (h: React.HTMLAttributes<HTMLButtonElement>) => React.ReactNode }) {
  const { attributes, listeners, setNodeRef, transform, transition, isDragging } = useSortable({ id })
  return (
    <div ref={setNodeRef} style={{ transform: CSS.Transform.toString(transform), transition, opacity: isDragging ? 0.6 : 1 }}>
      {children({ ...attributes, ...listeners })}
    </div>
  )
}

function useSensoresDnd() {
  return useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 6 } }),
    useSensor(KeyboardSensor, { coordinateGetter: sortableKeyboardCoordinates }),
  )
}

export default function EditorCurso() {
  const { id } = useParams()
  const qc = useQueryClient()
  const q = useQuery({ queryKey: ['g-curso', id], queryFn: () => gCurso(id!) })
  const sensors = useSensoresDnd()
  const [toast, setToast] = useState<string | null>(null)
  const [modMod, setModMod] = useState<Partial<ModuloGestion> | null>(null)
  const [modLec, setModLec] = useState<{ modulo: number; leccion?: LeccionGestion } | null>(null)
  const [borrar, setBorrar] = useState<{ tipo: 'modulo' | 'leccion'; id: number; nombre: string } | null>(null)

  const avisar = (m: string) => {
    setToast(m)
    setTimeout(() => setToast(null), 2500)
  }
  const refrescar = () => {
    qc.invalidateQueries({ queryKey: ['g-curso', id] })
    qc.invalidateQueries({ queryKey: ['g-cursos'] })
  }

  const estado = useMutation({
    mutationFn: (e: CursoGestion['estado']) => gEditarCurso(Number(id), { estado: e }),
    onSuccess: (_d, e) => { refrescar(); avisar(e === 'publicado' ? 'Curso publicado' : 'Curso despublicado') },
  })
  const meta = useMutation({
    mutationFn: (d: MetaDatos) => gEditarCurso(Number(id), d),
    onSuccess: () => { refrescar(); avisar('Cambios guardados') },
  })
  const eliminar = useMutation({
    mutationFn: async () => (borrar!.tipo === 'modulo' ? gBorrarModulo(borrar!.id) : gBorrarLeccion(borrar!.id)),
    onSuccess: () => { setBorrar(null); refrescar(); avisar('Eliminado') },
  })

  const setCache = (fn: (c: CursoGestion) => CursoGestion) =>
    qc.setQueryData<CursoGestion>(['g-curso', id], (c) => (c ? fn(c) : c))

  const reordenarModulos = async (e: DragEndEvent, mods: ModuloGestion[]) => {
    if (!e.over || e.active.id === e.over.id) return
    const from = mods.findIndex((m) => m.id === e.active.id)
    const to = mods.findIndex((m) => m.id === e.over!.id)
    const nuevo = arrayMove(mods, from, to)
    setCache((c) => ({ ...c, modulos: nuevo }))
    try { await gReordenarModulos(nuevo.map((m) => m.id)) } catch { avisar('No se pudo reordenar') }
    refrescar()
  }
  const reordenarLecciones = async (e: DragEndEvent, mod: ModuloGestion) => {
    const ls = mod.lecciones ?? []
    if (!e.over || e.active.id === e.over.id) return
    const nuevo = arrayMove(ls, ls.findIndex((l) => l.id === e.active.id), ls.findIndex((l) => l.id === e.over!.id))
    setCache((c) => ({ ...c, modulos: c.modulos?.map((m) => (m.id === mod.id ? { ...m, lecciones: nuevo } : m)) }))
    try { await gReordenarLecciones(nuevo.map((l) => l.id)) } catch { avisar('No se pudo reordenar') }
    refrescar()
  }

  return (
    <Async q={q}>
      {(c) => {
        const mods = c.modulos ?? []
        return (
          <div className="space-y-8">
            <MetaForm key={c.actualizado_en} curso={c} onSave={(d) => meta.mutate(d)} saving={meta.isPending}
              extra={
                <button className={`btn ${c.estado === 'publicado' ? '' : 'btn-primary'}`} disabled={estado.isPending}
                  onClick={() => estado.mutate(c.estado === 'publicado' ? 'borrador' : 'publicado')}>
                  {c.estado === 'publicado' ? <><EyeOff className="h-4 w-4" aria-hidden /> Despublicar</> : <><Eye className="h-4 w-4" aria-hidden /> Publicar</>}
                </button>
              } />
            {(estado.isError || meta.isError) && <ErrorBox error={estado.error ?? meta.error} />}

            <section aria-labelledby="mods-t">
              <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
                <h2 id="mods-t" className="text-xl font-bold">Módulos y lecciones</h2>
                <button className="btn btn-sm" onClick={() => setModMod({ curso: c.id, codigo: '', titulo: '', descripcion: '' })}><Plus className="h-4 w-4" aria-hidden /> Módulo</button>
              </div>
              <p className="mb-4 text-sm text-mute">Arrastra el asa para reordenar. Con teclado: enfoca el asa, Espacio para tomar, flechas para mover, Espacio para soltar.</p>
              {mods.length === 0 ? (
                <Empty title="Este curso aún no tiene módulos">Crea el primer módulo y agrégale lecciones.</Empty>
              ) : (
                <DndContext sensors={sensors} collisionDetection={closestCenter} onDragEnd={(e) => reordenarModulos(e, mods)}>
                  <SortableContext items={mods.map((m) => m.id)} strategy={verticalListSortingStrategy}>
                    <div className="space-y-4">
                      {mods.map((m) => (
                        <SortableItem key={m.id} id={m.id}>
                          {(h) => (
                            <div className="card p-3 sm:p-4">
                              <div className="flex items-center gap-2">
                                <Handle label={`Reordenar módulo ${m.titulo}`} {...h} />
                                <span aria-hidden className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg border-2 border-ember font-display text-xl font-extrabold text-ember">{m.codigo || '·'}</span>
                                <h3 className="min-w-0 flex-1 truncate text-lg font-bold">{m.titulo}</h3>
                                <button className="btn btn-ghost btn-sm" aria-label={`Editar módulo ${m.titulo}`} onClick={() => setModMod(m)}><Pencil className="h-4 w-4" /></button>
                                <button className="btn btn-ghost btn-sm text-ember" aria-label={`Eliminar módulo ${m.titulo}`} onClick={() => setBorrar({ tipo: 'modulo', id: m.id, nombre: m.titulo })}><Trash2 className="h-4 w-4" /></button>
                              </div>
                              <DndContext sensors={sensors} collisionDetection={closestCenter} onDragEnd={(e) => reordenarLecciones(e, m)}>
                                <SortableContext items={(m.lecciones ?? []).map((l) => l.id)} strategy={verticalListSortingStrategy}>
                                  <ul className="mt-3 space-y-2 pl-2 sm:pl-6">
                                    {(m.lecciones ?? []).map((l) => (
                                      <li key={l.id}>
                                        <SortableItem id={l.id}>
                                          {(hl) => (
                                            <div className="flex items-center gap-2 rounded-xl border border-line bg-raised px-2 py-1.5">
                                              <Handle label={`Reordenar lección ${l.titulo}`} {...hl} />
                                              {l.tipo === 'video' ? <PlayCircle className="h-4 w-4 shrink-0 text-mute" aria-hidden /> : <FileText className="h-4 w-4 shrink-0 text-mute" aria-hidden />}
                                              <span className="min-w-0 flex-1 truncate">{l.titulo}</span>
                                              <span className="hidden text-sm text-mute sm:inline">{l.duracion_min} min</span>
                                              {!l.publicada && <span className="chip chip-warn">Oculta</span>}
                                              <button className="btn btn-ghost btn-sm" aria-label={`Editar lección ${l.titulo}`} onClick={() => setModLec({ modulo: m.id, leccion: l })}><Pencil className="h-4 w-4" /></button>
                                              <button className="btn btn-ghost btn-sm text-ember" aria-label={`Eliminar lección ${l.titulo}`} onClick={() => setBorrar({ tipo: 'leccion', id: l.id, nombre: l.titulo })}><Trash2 className="h-4 w-4" /></button>
                                            </div>
                                          )}
                                        </SortableItem>
                                      </li>
                                    ))}
                                  </ul>
                                </SortableContext>
                              </DndContext>
                              <button className="btn btn-sm mt-3 ml-2 sm:ml-6" onClick={() => setModLec({ modulo: m.id })}><Plus className="h-4 w-4" aria-hidden /> Lección</button>
                            </div>
                          )}
                        </SortableItem>
                      ))}
                    </div>
                  </SortableContext>
                </DndContext>
              )}
            </section>

            <ModuloModal curso={c.id} valor={modMod} onClose={() => setModMod(null)} onDone={() => { setModMod(null); refrescar(); avisar('Módulo guardado') }} />
            <LeccionModal valor={modLec} onClose={() => setModLec(null)} onDone={() => { setModLec(null); refrescar(); avisar('Lección guardada') }} />
            <Confirm open={!!borrar} danger title={`Eliminar ${borrar?.tipo === 'modulo' ? 'módulo' : 'lección'}`} confirmLabel="Eliminar" busy={eliminar.isPending}
              onConfirm={() => eliminar.mutate()} onCancel={() => setBorrar(null)}>
              ¿Eliminar «{borrar?.nombre}»? {borrar?.tipo === 'modulo' && 'También se eliminarán sus lecciones. '}Esta acción no se puede deshacer.
              {eliminar.isError && <div className="mt-3"><ErrorBox error={eliminar.error} /></div>}
            </Confirm>
            <Toast msg={toast} />
          </div>
        )
      }}
    </Async>
  )
}

type MetaDatos = Pick<CursoGestion, 'titulo' | 'descripcion' | 'fecha_fin' | 'dias_recordatorio'>

function DiasRecordatorio({ dias, onChange }: { dias: number[]; onChange: (d: number[]) => void }) {
  const [nuevo, setNuevo] = useState('')
  const n = Number(nuevo)
  const valido = nuevo !== '' && Number.isInteger(n) && n >= 0 && n <= 60
  const agregar = () => {
    if (!valido) return
    onChange(Array.from(new Set([...dias, n])).sort((a, b) => b - a))
    setNuevo('')
  }
  return (
    <div>
      <span className="label">Recordatorios por correo</span>
      <ul className="mb-2 flex flex-wrap gap-2" aria-label="Días de recordatorio">
        {dias.length === 0 && <li className="text-sm text-mute">Sin recordatorios.</li>}
        {dias.map((d) => (
          <li key={d} className="chip !gap-1 !py-1 !pl-3 !pr-1 !text-sm">
            {d === 0 ? 'El mismo día' : d === 1 ? '1 día antes' : `${d} días antes`}
            <button type="button" className="btn btn-ghost !min-h-0 rounded-full !p-1" aria-label={`Quitar recordatorio de ${d} días`} onClick={() => onChange(dias.filter((x) => x !== d))}>
              <X className="h-3.5 w-3.5" aria-hidden />
            </button>
          </li>
        ))}
      </ul>
      <div className="flex items-center gap-2">
        <input type="number" min={0} max={60} className="input !w-28" placeholder="Días" aria-label="Días antes del vencimiento" value={nuevo}
          onChange={(e) => setNuevo(e.target.value)} onKeyDown={(e) => { if (e.key === 'Enter') { e.preventDefault(); agregar() } }} />
        <button type="button" className="btn" disabled={!valido} onClick={agregar}><Plus className="h-4 w-4" aria-hidden /> Agregar</button>
      </div>
      <p className="mt-1 text-sm text-mute">Se envían solo a quienes aún no aprueban. 0 = el día del vencimiento (de 0 a 60).</p>
    </div>
  )
}

function MetaForm({ curso, onSave, saving, extra }: { curso: CursoGestion; onSave: (d: MetaDatos) => void; saving: boolean; extra: React.ReactNode }) {
  const [titulo, setTitulo] = useState(curso.titulo)
  const [descripcion, setDescripcion] = useState(curso.descripcion)
  const [fechaFin, setFechaFin] = useState(curso.fecha_fin ?? '')
  const [dias, setDias] = useState<number[]>(curso.dias_recordatorio ?? [])
  return (
    <section className="card space-y-4 p-5" aria-labelledby="meta-t">
      <h2 id="meta-t" className="text-xl font-bold">Datos del curso</h2>
      <Field label="Título">{(i) => <input id={i} className="input" value={titulo} onChange={(e) => setTitulo(e.target.value)} />}</Field>
      <Field label="Descripción">{(i) => <textarea id={i} rows={3} className="input" value={descripcion} onChange={(e) => setDescripcion(e.target.value)} />}</Field>
      <Field label="Fecha de finalización" hint="Al terminar ese día el curso se bloquea para quienes no hayan aprobado, hasta que se les extienda el plazo. Déjala vacía si no hay plazo.">
        {(i) => (
          <div className="flex items-center gap-2">
            <input id={i} type="date" className="input !w-auto" value={fechaFin} onChange={(e) => setFechaFin(e.target.value)} />
            {fechaFin && <button type="button" className="btn btn-ghost btn-sm" onClick={() => setFechaFin('')}>Quitar</button>}
          </div>
        )}
      </Field>
      <DiasRecordatorio dias={dias} onChange={setDias} />
      <div className="flex flex-wrap gap-2">
        <button className="btn btn-primary" disabled={saving || !titulo.trim()} onClick={() => onSave({ titulo, descripcion, fecha_fin: fechaFin || null, dias_recordatorio: dias })}>Guardar cambios</button>
        {extra}
      </div>
    </section>
  )
}

function ModuloModal({ curso, valor, onClose, onDone }: { curso: number; valor: Partial<ModuloGestion> | null; onClose: () => void; onDone: () => void }) {
  return (
    <Modal open={!!valor} onClose={onClose} title={valor?.id ? 'Editar módulo' : 'Nuevo módulo'}>
      {valor && <ModuloForm key={valor.id ?? 'nuevo'} curso={curso} valor={valor} onClose={onClose} onDone={onDone} />}
    </Modal>
  )
}

function ModuloForm({ curso, valor, onClose, onDone }: { curso: number; valor: Partial<ModuloGestion>; onClose: () => void; onDone: () => void }) {
  const [codigo, setCodigo] = useState(valor.codigo ?? '')
  const [titulo, setTitulo] = useState(valor.titulo ?? '')
  const [descripcion, setDescripcion] = useState(valor.descripcion ?? '')
  const guardar = useMutation({
    mutationFn: () => {
      const d = { curso, codigo, titulo, descripcion }
      return valor.id ? gEditarModulo(valor.id, d) : gCrearModulo(d)
    },
    onSuccess: onDone,
  })
  return (
    <div className="space-y-4">
      <Field label="Código" hint="Letra o número corto que se muestra destacado (ej. C, A, L, M).">{(i) => <input id={i} className="input !w-24" maxLength={4} value={codigo} onChange={(e) => setCodigo(e.target.value)} />}</Field>
      <Field label="Título">{(i) => <input id={i} className="input" value={titulo} onChange={(e) => setTitulo(e.target.value)} />}</Field>
      <Field label="Descripción">{(i) => <textarea id={i} rows={2} className="input" value={descripcion} onChange={(e) => setDescripcion(e.target.value)} />}</Field>
      {guardar.isError && <ErrorBox error={guardar.error} />}
      <div className="flex justify-end gap-2">
        <button className="btn" onClick={onClose}>Cancelar</button>
        <button className="btn btn-primary" disabled={!titulo.trim() || guardar.isPending} onClick={() => guardar.mutate()}>Guardar</button>
      </div>
    </div>
  )
}

function LeccionModal({ valor, onClose, onDone }: { valor: { modulo: number; leccion?: LeccionGestion } | null; onClose: () => void; onDone: () => void }) {
  return (
    <Modal open={!!valor} onClose={onClose} title={valor?.leccion ? 'Editar lección' : 'Nueva lección'}>
      {valor && <LeccionForm key={valor.leccion?.id ?? 'nueva'} valor={valor} onClose={onClose} onDone={onDone} />}
    </Modal>
  )
}

function LeccionForm({ valor, onClose, onDone }: { valor: { modulo: number; leccion?: LeccionGestion }; onClose: () => void; onDone: () => void }) {
  const l = valor.leccion
  const [titulo, setTitulo] = useState(l?.titulo ?? '')
  const [descripcion, setDescripcion] = useState(l?.descripcion ?? '')
  const [tipo, setTipo] = useState<'video' | 'presentacion'>(l?.tipo ?? 'video')
  const [videoUrl, setVideoUrl] = useState(l?.video_url ?? '')
  const [dur, setDur] = useState(String(l?.duracion_min ?? 10))
  const [publicada, setPublicada] = useState(l?.publicada ?? true)
  const [archivo, setArchivo] = useState<File | null>(null)

  const guardar = useMutation({
    mutationFn: () => {
      const fd = new FormData()
      fd.set('modulo', String(valor.modulo))
      fd.set('titulo', titulo)
      fd.set('descripcion', descripcion)
      fd.set('tipo', tipo)
      fd.set('video_url', tipo === 'video' ? videoUrl : '')
      fd.set('duracion_min', dur || '0')
      fd.set('publicada', publicada ? 'true' : 'false')
      if (archivo) fd.set('archivo', archivo)
      return l ? gEditarLeccion(l.id, fd) : gCrearLeccion(fd)
    },
    onSuccess: onDone,
  })

  return (
    <div className="space-y-4">
      <Field label="Título">{(i) => <input id={i} className="input" value={titulo} onChange={(e) => setTitulo(e.target.value)} />}</Field>
      <Field label="Descripción">{(i) => <textarea id={i} rows={2} className="input" value={descripcion} onChange={(e) => setDescripcion(e.target.value)} />}</Field>
      <div className="grid grid-cols-2 gap-3">
        <Field label="Tipo">{(i) => (
          <Select id={i} value={tipo} onChange={(e) => setTipo(e.target.value as 'video' | 'presentacion')}>
            <option value="video">Video</option>
            <option value="presentacion">Presentación (PDF)</option>
          </Select>
        )}</Field>
        <Field label="Duración (min)">{(i) => <input id={i} type="number" min={0} className="input" value={dur} onChange={(e) => setDur(e.target.value)} />}</Field>
      </div>
      {tipo === 'video' ? (
        <Field label="URL del video" hint="MP4 directo o enlace de Vimeo. YouTube y otros solo permiten marcar manualmente.">
          {(i) => <input id={i} type="url" className="input" placeholder="https://…" value={videoUrl} onChange={(e) => setVideoUrl(e.target.value)} />}
        </Field>
      ) : (
        <Field label="Archivo PDF" hint={l?.archivo ? 'Ya hay un archivo cargado; elige otro solo si quieres reemplazarlo.' : undefined}>
          {(i) => <input id={i} type="file" accept="application/pdf,.pdf" className="input" onChange={(e) => setArchivo(e.target.files?.[0] ?? null)} />}
        </Field>
      )}
      <label className="flex items-center gap-3">
        <input type="checkbox" className="h-5 w-5 accent-[rgb(var(--ember))]" checked={publicada} onChange={(e) => setPublicada(e.target.checked)} />
        Publicada (visible para los alumnos)
      </label>
      {guardar.isError && <ErrorBox error={guardar.error} />}
      <div className="flex justify-end gap-2">
        <button className="btn" onClick={onClose}>Cancelar</button>
        <button className="btn btn-primary" disabled={!titulo.trim() || guardar.isPending} onClick={() => guardar.mutate()}>Guardar</button>
      </div>
    </div>
  )
}
