import { useMutation, useQuery } from '@tanstack/react-query'
import { useDeferredValue, useState } from 'react'
import { aInscribir, aUsuarios } from '../../api/admin'
import { gListarCursos } from '../../api/gestion'
import { Async, Confirm, ErrorBox, Field, PageHeader, Select } from '../../components/ui'

type Modo = 'usuarios' | 'cia' | 'todos'

export default function Inscripciones() {
  const cursos = useQuery({ queryKey: ['g-cursos'], queryFn: gListarCursos })
  const [curso, setCurso] = useState('')
  const [modo, setModo] = useState<Modo>('usuarios')
  const [search, setSearch] = useState('')
  const s = useDeferredValue(search)
  const [sel, setSel] = useState<Set<number>>(new Set())
  const [cia, setCia] = useState('')
  const [confirmar, setConfirmar] = useState(false)
  const usuarios = useQuery({ queryKey: ['a-usuarios', s, ''], queryFn: () => aUsuarios({ search: s }), enabled: modo === 'usuarios' })

  const inscribir = useMutation({
    mutationFn: () => aInscribir({
      curso: Number(curso),
      ...(modo === 'usuarios' ? { usuario_ids: [...sel] } : modo === 'cia' ? { cia: cia.trim() } : { todos: true }),
    }),
    onSuccess: () => { setConfirmar(false); setSel(new Set()) },
  })

  const listo = !!curso && (modo === 'usuarios' ? sel.size > 0 : modo === 'cia' ? !!cia.trim() : true)
  const resumen = modo === 'usuarios' ? `${sel.size} usuario(s) seleccionado(s)` : modo === 'cia' ? `todos los usuarios de la compañía «${cia}»` : 'TODOS los usuarios activos'

  return (
    <>
      <PageHeader title="Inscripciones" subtitle="Inscribe alumnos en un curso: por selección, por compañía o a todos." />
      <div className="card max-w-3xl space-y-5 p-5">
        <Field label="Curso">{(i) => (
          <Select id={i} value={curso} onChange={(e) => setCurso(e.target.value)}>
            <option value="">Elige un curso…</option>
            {cursos.data?.map((c) => <option key={c.id} value={c.id}>{c.titulo}</option>)}
          </Select>
        )}</Field>

        <fieldset>
          <legend className="label">¿A quiénes?</legend>
          <div className="flex flex-wrap gap-2">
            {([['usuarios', 'Usuarios elegidos'], ['cia', 'Una compañía'], ['todos', 'Todos']] as [Modo, string][]).map(([m, l]) => (
              <label key={m} className={`btn cursor-pointer has-[:focus-visible]:outline has-[:focus-visible]:outline-[3px] has-[:focus-visible]:outline-ember ${modo === m ? 'border-ember bg-ember-soft text-ember' : ''}`}>
                <input type="radio" name="modo" className="sr-only" checked={modo === m} onChange={() => setModo(m)} /> {l}
              </label>
            ))}
          </div>
        </fieldset>

        {modo === 'usuarios' && (
          <div className="space-y-3">
            <Field label="Buscar por nombre o RUT">{(i) => <input id={i} className="input" value={search} onChange={(e) => setSearch(e.target.value)} />}</Field>
            <Async q={usuarios} isEmpty={(d) => d.length === 0} empty={<p className="text-mute">Sin resultados.</p>}>
              {(us) => (
                <ul className="max-h-72 space-y-1 overflow-y-auto rounded-xl border border-line p-2">
                  {us.map((u) => (
                    <li key={u.id}>
                      <label className="flex items-center gap-3 rounded-lg px-2 py-2 hover:bg-raised">
                        <input type="checkbox" className="h-5 w-5 accent-[rgb(var(--ember))]" checked={sel.has(u.id)}
                          onChange={(e) => setSel((p) => { const n = new Set(p); if (e.target.checked) n.add(u.id); else n.delete(u.id); return n })} />
                        {u.nombre} <span className="text-sm text-mute">{u.rut}{u.cia ? ` · ${u.cia}` : ''}</span>
                      </label>
                    </li>
                  ))}
                </ul>
              )}
            </Async>
          </div>
        )}
        {modo === 'cia' && <Field label="Compañía" hint="Tal como figura en el perfil, por ejemplo 3.">{(i) => <input id={i} className="input" value={cia} onChange={(e) => setCia(e.target.value)} />}</Field>}
        {modo === 'todos' && <p className="rounded-xl bg-warn-soft px-4 py-3 text-warn">Se inscribirá a todos los usuarios de la plataforma en este curso.</p>}

        {inscribir.isError && <ErrorBox error={inscribir.error} />}
        {inscribir.data && (
          <p role="status" className="rounded-xl bg-ok-soft px-4 py-3 text-ok">
            {inscribir.data.creadas} inscripciones nuevas · {inscribir.data.existentes} ya estaban inscritos.
          </p>
        )}
        <button className="btn btn-primary" disabled={!listo} onClick={() => setConfirmar(true)}>Inscribir</button>
      </div>

      <Confirm open={confirmar} title="Confirmar inscripción" confirmLabel="Inscribir" busy={inscribir.isPending} onConfirm={() => inscribir.mutate()} onCancel={() => setConfirmar(false)}>
        Vas a inscribir a {resumen} en «{cursos.data?.find((c) => String(c.id) === curso)?.titulo}».
      </Confirm>
    </>
  )
}
