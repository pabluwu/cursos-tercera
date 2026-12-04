import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { Shuffle } from 'lucide-react'
import { useState } from 'react'
import { useParams } from 'react-router-dom'
import { gAleatorio, gCrearEvaluacion, gCurso, gEditarEvaluacion, gEvaluaciones, gPreguntas } from '../../api/gestion'
import { Async, Empty, ErrorBox, Field, Toast } from '../../components/ui'
import type { EvaluacionGestion, ModuloGestion, PreguntaGestion } from '../../types'

export default function Evaluaciones() {
  const { id } = useParams()
  const cursoId = Number(id)
  const qc = useQueryClient()
  const q = useQuery({ queryKey: ['g-evals', id], queryFn: () => gEvaluaciones(cursoId) })
  const preguntas = useQuery({ queryKey: ['g-preguntas', id, '', '', 'true'], queryFn: () => gPreguntas({ curso: cursoId, activa: 'true' }) })
  const curso = useQuery({ queryKey: ['g-curso', id], queryFn: () => gCurso(id!) })
  const [titulo, setTitulo] = useState('Evaluación final')
  const crear = useMutation({
    mutationFn: () => gCrearEvaluacion({
      curso: cursoId, titulo, nota_minima_pct: 70, intentos_max: 2, preguntas: [],
      aleatorio_preguntas: true, aleatorio_alternativas: true, requiere_lecciones: true, mostrar_respuestas: true,
    }),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['g-evals', id] }),
  })

  return (
    <Async q={q} isEmpty={(d) => d.length === 0}
      empty={
        <Empty title="Este curso aún no tiene evaluación">
          <div className="mt-2 flex flex-col items-center gap-3">
            <input className="input" aria-label="Título de la evaluación" value={titulo} onChange={(e) => setTitulo(e.target.value)} />
            <button className="btn btn-primary" disabled={!titulo.trim() || crear.isPending} onClick={() => crear.mutate()}>Crear evaluación</button>
            {crear.isError && <ErrorBox error={crear.error} />}
          </div>
        </Empty>
      }>
      {(evals) => (
        <div className="space-y-8">
          {evals.map((e) => (
            <EvalEditor key={`${e.id}-${e.preguntas.join(',')}-${e.nota_minima_pct}-${e.intentos_max}`} ev={e}
              banco={preguntas.data ?? []} modulos={curso.data?.modulos ?? []}
              onSaved={() => qc.invalidateQueries({ queryKey: ['g-evals', id] })} />
          ))}
        </div>
      )}
    </Async>
  )
}

function EvalEditor({ ev, banco, modulos, onSaved }: { ev: EvaluacionGestion; banco: PreguntaGestion[]; modulos: ModuloGestion[]; onSaved: () => void }) {
  const [f, setF] = useState(ev)
  const [sel, setSel] = useState<Set<number>>(new Set(ev.preguntas))
  const [rand, setRand] = useState<Record<string, string>>({})
  const [toast, setToast] = useState<string | null>(null)
  const avisar = (m: string) => { setToast(m); setTimeout(() => setToast(null), 2500) }

  const guardar = useMutation({
    mutationFn: () => gEditarEvaluacion(ev.id, {
      titulo: f.titulo, nota_minima_pct: f.nota_minima_pct, intentos_max: f.intentos_max,
      aleatorio_preguntas: f.aleatorio_preguntas, aleatorio_alternativas: f.aleatorio_alternativas,
      requiere_lecciones: f.requiere_lecciones, mostrar_respuestas: f.mostrar_respuestas,
      preguntas: banco.filter((p) => sel.has(p.id)).map((p) => p.id).concat([...sel].filter((x) => !banco.some((p) => p.id === x))),
    }),
    onSuccess: () => { onSaved(); avisar('Evaluación guardada') },
  })
  const azar = useMutation({
    mutationFn: () => {
      const por_modulo: Record<string, number> = {}
      Object.entries(rand).forEach(([k, v]) => { if (Number(v) > 0) por_modulo[k] = Number(v) })
      return gAleatorio(ev.id, por_modulo)
    },
    onSuccess: (r) => { setSel(new Set(r.preguntas)); onSaved(); avisar('Preguntas elegidas al azar') },
  })

  const requeridas = Math.ceil((sel.size * f.nota_minima_pct) / 100)
  const bool = (k: 'aleatorio_preguntas' | 'aleatorio_alternativas' | 'requiere_lecciones' | 'mostrar_respuestas', label: string) => (
    <label className="flex items-center gap-3">
      <input type="checkbox" className="h-5 w-5 accent-[rgb(var(--ember))]" checked={f[k]} onChange={(e) => setF({ ...f, [k]: e.target.checked })} /> {label}
    </label>
  )
  const grupos: { clave: string; titulo: string; items: PreguntaGestion[] }[] = [
    ...modulos.map((m) => ({ clave: String(m.id), titulo: `${m.codigo} · ${m.titulo}`, items: banco.filter((p) => p.modulo === m.id) })),
    { clave: 'sin', titulo: 'Sin módulo', items: banco.filter((p) => !p.modulo || !modulos.some((m) => m.id === p.modulo)) },
  ].filter((g) => g.items.length)

  return (
    <div className="space-y-6">
      <section className="card space-y-4 p-5">
        <h2 className="text-xl font-bold">Reglas</h2>
        <Field label="Título">{(i) => <input id={i} className="input" value={f.titulo} onChange={(e) => setF({ ...f, titulo: e.target.value })} />}</Field>
        <div className="grid grid-cols-2 gap-3">
          <Field label="Nota mínima (%)">{(i) => <input id={i} type="number" min={1} max={100} className="input" value={f.nota_minima_pct} onChange={(e) => setF({ ...f, nota_minima_pct: Number(e.target.value) })} />}</Field>
          <Field label="Intentos">{(i) => <input id={i} type="number" min={1} className="input" value={f.intentos_max} onChange={(e) => setF({ ...f, intentos_max: Number(e.target.value) })} />}</Field>
        </div>
        <div className="space-y-2">
          {bool('aleatorio_preguntas', 'Orden aleatorio de preguntas')}
          {bool('aleatorio_alternativas', 'Orden aleatorio de alternativas')}
          {bool('requiere_lecciones', 'Exigir todas las lecciones completas')}
          {bool('mostrar_respuestas', 'Mostrar retroalimentación al aprobar o agotar intentos')}
        </div>
        <p className="rounded-xl bg-raised px-4 py-3">
          Con <strong>{sel.size}</strong> preguntas seleccionadas se necesitan <strong>{requeridas}</strong> correctas para aprobar.
        </p>
      </section>

      <section className="card space-y-4 p-5">
        <h2 className="text-xl font-bold">Selección al azar por módulo</h2>
        <p className="text-mute">Indica cuántas preguntas tomar de cada módulo. Reemplaza la selección actual.</p>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
          {modulos.map((m) => (
            <Field key={m.id} label={`${m.codigo} · ${m.titulo.slice(0, 22)}`}>
              {(i) => <input id={i} type="number" min={0} className="input" value={rand[m.id] ?? ''} onChange={(e) => setRand({ ...rand, [m.id]: e.target.value })} />}
            </Field>
          ))}
        </div>
        <button className="btn" disabled={azar.isPending} onClick={() => azar.mutate()}><Shuffle className="h-4 w-4" aria-hidden /> Elegir al azar</button>
        {azar.isError && <ErrorBox error={azar.error} />}
      </section>

      <section className="card space-y-4 p-5">
        <h2 className="text-xl font-bold">Selección manual</h2>
        {banco.length === 0 ? <p className="text-mute">No hay preguntas activas en el banco.</p> : grupos.map((g) => (
          <fieldset key={g.clave}>
            <legend className="mb-2 flex items-center gap-3 font-bold">
              {g.titulo}
              <button type="button" className="btn btn-ghost btn-sm" onClick={() => {
                const todas = g.items.every((p) => sel.has(p.id))
                setSel((s) => { const n = new Set(s); g.items.forEach((p) => (todas ? n.delete(p.id) : n.add(p.id))); return n })
              }}>{g.items.every((p) => sel.has(p.id)) ? 'Quitar todas' : 'Elegir todas'}</button>
            </legend>
            <ul className="space-y-1">
              {g.items.map((p) => (
                <li key={p.id}>
                  <label className="flex items-start gap-3 rounded-lg px-2 py-1.5 hover:bg-raised">
                    <input type="checkbox" className="mt-1 h-5 w-5 shrink-0 accent-[rgb(var(--ember))]" checked={sel.has(p.id)}
                      onChange={(e) => setSel((s) => { const n = new Set(s); if (e.target.checked) n.add(p.id); else n.delete(p.id); return n })} />
                    <span>{p.enunciado}</span>
                  </label>
                </li>
              ))}
            </ul>
          </fieldset>
        ))}
      </section>

      {guardar.isError && <ErrorBox error={guardar.error} />}
      <button className="btn btn-primary" disabled={guardar.isPending} onClick={() => guardar.mutate()}>Guardar evaluación</button>
      <Toast msg={toast} />
    </div>
  )
}
