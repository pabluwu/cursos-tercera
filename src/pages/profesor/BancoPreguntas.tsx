import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { Copy, FileUp, Pencil, Plus, Power, Trash2 } from 'lucide-react'
import { useState } from 'react'
import { useParams } from 'react-router-dom'
import { gCrearPregunta, gCurso, gDuplicarPregunta, gEditarPregunta, gImportarPreguntas, gPreguntas } from '../../api/gestion'
import { Async, Empty, ErrorBox, Field, Modal, Select, Toast } from '../../components/ui'
import type { AlternativaG, PreguntaGestion } from '../../types'

export default function BancoPreguntas() {
  const { id } = useParams()
  const cursoId = Number(id)
  const qc = useQueryClient()
  const curso = useQuery({ queryKey: ['g-curso', id], queryFn: () => gCurso(id!) })
  const [modulo, setModulo] = useState('')
  const [tipo, setTipo] = useState('')
  const [activa, setActiva] = useState('')
  const q = useQuery({
    queryKey: ['g-preguntas', id, modulo, tipo, activa],
    queryFn: () => gPreguntas({ curso: cursoId, modulo, tipo, activa }),
  })
  const [edit, setEdit] = useState<Partial<PreguntaGestion> | null>(null)
  const [importar, setImportar] = useState(false)
  const [toast, setToast] = useState<string | null>(null)
  const avisar = (m: string) => { setToast(m); setTimeout(() => setToast(null), 2500) }
  const refrescar = () => qc.invalidateQueries({ queryKey: ['g-preguntas', id] })

  const dup = useMutation({ mutationFn: gDuplicarPregunta, onSuccess: () => { refrescar(); avisar('Pregunta duplicada') } })
  const toggle = useMutation({
    mutationFn: (p: PreguntaGestion) => gEditarPregunta(p.id, { activa: !p.activa }),
    onSuccess: (p) => { refrescar(); avisar(p.activa ? 'Pregunta activada' : 'Pregunta desactivada') },
  })

  const mods = curso.data?.modulos ?? []
  const codigoDe = (m: number | null) => mods.find((x) => x.id === m)?.codigo

  return (
    <div>
      <div className="mb-4 flex flex-wrap items-end gap-3">
        <Field label="Módulo">{(i) => (
          <Select auto id={i} value={modulo} onChange={(e) => setModulo(e.target.value)}>
            <option value="">Todos</option>
            {mods.map((m) => <option key={m.id} value={m.id}>{m.codigo} · {m.titulo}</option>)}
          </Select>
        )}</Field>
        <Field label="Tipo">{(i) => (
          <Select auto id={i} value={tipo} onChange={(e) => setTipo(e.target.value)}>
            <option value="">Todos</option><option value="multiple">Alternativas</option><option value="vf">Verdadero/Falso</option>
          </Select>
        )}</Field>
        <Field label="Estado">{(i) => (
          <Select auto id={i} value={activa} onChange={(e) => setActiva(e.target.value)}>
            <option value="">Todas</option><option value="true">Activas</option><option value="false">Inactivas</option>
          </Select>
        )}</Field>
        <div className="ml-auto flex gap-2">
          <button className="btn" onClick={() => setImportar(true)}><FileUp className="h-4 w-4" aria-hidden /> Importar</button>
          <button className="btn btn-primary" onClick={() => setEdit({ curso: cursoId, tipo: 'multiple', modulo: null, activa: true })}><Plus className="h-4 w-4" aria-hidden /> Nueva</button>
        </div>
      </div>

      <Async q={q} isEmpty={(d) => d.length === 0}
        empty={<Empty title="No hay preguntas con estos filtros">Crea una pregunta o importa un banco desde CSV o Excel.</Empty>}>
        {(ps) => (
          <>
            <p className="mb-3 text-sm text-mute">{ps.length} pregunta{ps.length === 1 ? '' : 's'}</p>
            <ul className="space-y-3">
              {ps.map((p) => (
                <li key={p.id} className={`card p-4 ${p.activa ? '' : 'opacity-70'}`}>
                  <div className="flex items-start gap-3">
                    {codigoDe(p.modulo) && <span aria-hidden className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border-2 border-ember font-display font-extrabold text-ember">{codigoDe(p.modulo)}</span>}
                    <div className="min-w-0 flex-1">
                      <p className="font-medium">{p.enunciado}</p>
                      <ul className="mt-2 space-y-1 text-sm">
                        {p.alternativas.map((a, i) => (
                          <li key={a.id ?? i} className={a.es_correcta ? 'font-medium text-ok' : 'text-mute'}>
                            {String.fromCharCode(65 + i)}. {a.texto} {a.es_correcta && <span className="sr-only">(correcta)</span>}{a.es_correcta && <span aria-hidden>✓</span>}
                          </li>
                        ))}
                      </ul>
                      {!p.activa && <span className="chip mt-2">Inactiva</span>}
                    </div>
                  </div>
                  <div className="mt-3 flex flex-wrap justify-end gap-1">
                    <button className="btn btn-sm" onClick={() => setEdit(p)}><Pencil className="h-4 w-4" aria-hidden /> Editar</button>
                    <button className="btn btn-sm" onClick={() => dup.mutate(p.id)} disabled={dup.isPending}><Copy className="h-4 w-4" aria-hidden /> Duplicar</button>
                    <button className="btn btn-sm" onClick={() => toggle.mutate(p)} disabled={toggle.isPending}><Power className="h-4 w-4" aria-hidden /> {p.activa ? 'Desactivar' : 'Activar'}</button>
                  </div>
                </li>
              ))}
            </ul>
          </>
        )}
      </Async>

      <Modal open={!!edit} onClose={() => setEdit(null)} title={edit?.id ? 'Editar pregunta' : 'Nueva pregunta'}>
        {edit && <PreguntaForm key={edit.id ?? 'nueva'} inicial={edit} modulos={mods.map((m) => ({ id: m.id, label: `${m.codigo} · ${m.titulo}` }))}
          onClose={() => setEdit(null)} onDone={() => { setEdit(null); refrescar(); avisar('Pregunta guardada') }} />}
      </Modal>
      <Modal open={importar} onClose={() => setImportar(false)} title="Importar preguntas">
        {importar && <ImportForm curso={cursoId} onDone={refrescar} />}
      </Modal>
      <Toast msg={toast} />
      {(dup.isError || toggle.isError) && <div className="mt-3"><ErrorBox error={dup.error ?? toggle.error} /></div>}
    </div>
  )
}

const VF: AlternativaG[] = [
  { texto: 'Verdadero', es_correcta: true, orden: 0 },
  { texto: 'Falso', es_correcta: false, orden: 1 },
]
const VACIAS = (): AlternativaG[] => [0, 1, 2, 3].map((i) => ({ texto: '', es_correcta: i === 0, orden: i }))

function PreguntaForm({ inicial, modulos, onClose, onDone }: { inicial: Partial<PreguntaGestion>; modulos: { id: number; label: string }[]; onClose: () => void; onDone: () => void }) {
  const [enunciado, setEnunciado] = useState(inicial.enunciado ?? '')
  const [explicacion, setExplicacion] = useState(inicial.explicacion ?? '')
  const [tipo, setTipo] = useState<'multiple' | 'vf'>(inicial.tipo ?? 'multiple')
  const [modulo, setModulo] = useState<string>(inicial.modulo ? String(inicial.modulo) : '')
  const [alts, setAlts] = useState<AlternativaG[]>(inicial.alternativas?.length ? inicial.alternativas : VACIAS())
  const [error, setError] = useState<string | null>(null)

  const guardar = useMutation({
    mutationFn: () => {
      const d: Partial<PreguntaGestion> = {
        curso: inicial.curso, enunciado, explicacion, tipo, modulo: modulo ? Number(modulo) : null,
        alternativas: alts.map((a, i) => ({ ...a, orden: i })),
      }
      return inicial.id ? gEditarPregunta(inicial.id, d) : gCrearPregunta(d)
    },
    onSuccess: onDone,
  })

  const validar = () => {
    if (!enunciado.trim()) return 'Escribe el enunciado.'
    if (alts.length < 2 || alts.some((a) => !a.texto.trim())) return 'Completa el texto de todas las alternativas (mínimo 2).'
    if (alts.filter((a) => a.es_correcta).length !== 1) return 'Marca exactamente una alternativa correcta.'
    return null
  }

  const cambiarTipo = (t: 'multiple' | 'vf') => {
    setTipo(t)
    setAlts(t === 'vf' ? VF.map((a) => ({ ...a })) : VACIAS())
  }

  return (
    <div className="space-y-4">
      <Field label="Enunciado">{(i) => <textarea id={i} rows={3} className="input" value={enunciado} onChange={(e) => setEnunciado(e.target.value)} />}</Field>
      <div className="grid grid-cols-2 gap-3">
        <Field label="Tipo">{(i) => (
          <Select id={i} value={tipo} onChange={(e) => cambiarTipo(e.target.value as 'multiple' | 'vf')}>
            <option value="multiple">Alternativas</option><option value="vf">Verdadero/Falso</option>
          </Select>
        )}</Field>
        <Field label="Módulo">{(i) => (
          <Select id={i} value={modulo} onChange={(e) => setModulo(e.target.value)}>
            <option value="">Sin módulo</option>
            {modulos.map((m) => <option key={m.id} value={m.id}>{m.label}</option>)}
          </Select>
        )}</Field>
      </div>
      <fieldset>
        <legend className="label">Alternativas (marca la correcta)</legend>
        <div className="space-y-2">
          {alts.map((a, i) => (
            <div key={i} className="flex items-center gap-2">
              <input type="radio" name="correcta" className="h-5 w-5 shrink-0 accent-[rgb(var(--ember))]" checked={a.es_correcta}
                aria-label={`Alternativa ${i + 1} es la correcta`}
                onChange={() => setAlts((l) => l.map((x, j) => ({ ...x, es_correcta: i === j })))} />
              <input className="input" aria-label={`Texto de la alternativa ${i + 1}`} value={a.texto} readOnly={tipo === 'vf'}
                onChange={(e) => setAlts((l) => l.map((x, j) => (j === i ? { ...x, texto: e.target.value } : x)))} />
              {tipo === 'multiple' && alts.length > 2 && (
                <button className="btn btn-ghost btn-sm text-ember" aria-label={`Quitar alternativa ${i + 1}`}
                  onClick={() => setAlts((l) => { const n = l.filter((_, j) => j !== i); if (!n.some((x) => x.es_correcta)) n[0].es_correcta = true; return n })}><Trash2 className="h-4 w-4" /></button>
              )}
            </div>
          ))}
        </div>
        {tipo === 'multiple' && alts.length < 6 && (
          <button className="btn btn-sm mt-2" onClick={() => setAlts((l) => [...l, { texto: '', es_correcta: false, orden: l.length }])}><Plus className="h-4 w-4" aria-hidden /> Alternativa</button>
        )}
      </fieldset>
      <Field label="Explicación (se muestra en la retroalimentación)">{(i) => <textarea id={i} rows={2} className="input" value={explicacion} onChange={(e) => setExplicacion(e.target.value)} />}</Field>
      {error && <p role="alert" className="text-ember">{error}</p>}
      {guardar.isError && <ErrorBox error={guardar.error} />}
      <div className="flex justify-end gap-2">
        <button className="btn" onClick={onClose}>Cancelar</button>
        <button className="btn btn-primary" disabled={guardar.isPending} onClick={() => { const e = validar(); setError(e); if (!e) guardar.mutate() }}>Guardar</button>
      </div>
    </div>
  )
}

function ImportForm({ curso, onDone }: { curso: number; onDone: () => void }) {
  const [file, setFile] = useState<File | null>(null)
  const imp = useMutation({
    mutationFn: () => {
      const fd = new FormData()
      fd.set('file', file!)
      fd.set('curso', String(curso))
      return gImportarPreguntas(fd)
    },
    onSuccess: onDone,
  })
  return (
    <div className="space-y-4">
      <p className="text-mute">Sube un CSV o Excel con las columnas: <code>enunciado, tipo, modulo_codigo, explicacion, correcta</code> (letra A–F) y <code>A, B, C, D, E, F</code>.</p>
      <Field label="Archivo">{(i) => <input id={i} type="file" accept=".csv,.xlsx" className="input" onChange={(e) => setFile(e.target.files?.[0] ?? null)} />}</Field>
      <button className="btn btn-primary" disabled={!file || imp.isPending} onClick={() => imp.mutate()}>Importar</button>
      {imp.isError && <ErrorBox error={imp.error} />}
      {imp.data && (
        <div role="status" className="space-y-2">
          <p className="font-medium text-ok">{imp.data.creadas} pregunta{imp.data.creadas === 1 ? '' : 's'} creada{imp.data.creadas === 1 ? '' : 's'}.</p>
          {imp.data.errores.length > 0 && (
            <>
              <p className="font-medium text-ember">{imp.data.errores.length} fila(s) con errores:</p>
              <ul className="max-h-40 overflow-y-auto text-sm text-mute">
                {imp.data.errores.map((e, i) => <li key={i}>Fila {e.fila}: {e.error}</li>)}
              </ul>
            </>
          )}
        </div>
      )}
    </div>
  )
}
