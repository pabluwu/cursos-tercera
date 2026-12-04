import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { GraduationCap, Plus, Users } from 'lucide-react'
import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { gCrearCurso, gListarCursos } from '../../api/gestion'
import { Async, Empty, ErrorBox, Field, Modal, PageHeader } from '../../components/ui'
import { ESTADO_CURSO_CHIP } from '../../lib'

export default function GestionCursos() {
  const q = useQuery({ queryKey: ['g-cursos'], queryFn: gListarCursos })
  const qc = useQueryClient()
  const nav = useNavigate()
  const [abierto, setAbierto] = useState(false)
  const [titulo, setTitulo] = useState('')
  const [descripcion, setDescripcion] = useState('')
  const crear = useMutation({
    mutationFn: () => gCrearCurso({ titulo, descripcion, estado: 'borrador' }),
    onSuccess: (c) => {
      qc.invalidateQueries({ queryKey: ['g-cursos'] })
      nav(`/gestion/cursos/${c.id}`)
    },
  })

  return (
    <>
      <PageHeader
        title="Mis cursos"
        subtitle="Los cursos que dictas. Entra a uno para editar su contenido, preguntas y alumnos."
        actions={<button className="btn btn-primary" onClick={() => setAbierto(true)}><Plus className="h-4 w-4" aria-hidden /> Nuevo curso</button>}
      />
      <Async
        q={q}
        isEmpty={(d) => d.length === 0}
        empty={<Empty title="No tienes cursos asignados" icon={<GraduationCap className="h-8 w-8" />}>Crea un curso nuevo o pide a un administrador que te asigne uno.</Empty>}
      >
        {(cursos) => (
          <ul className="grid gap-4 sm:grid-cols-2">
            {cursos.map((c) => (
              <li key={c.id}>
                <Link to={`/gestion/cursos/${c.id}`} className="card flex h-full flex-col gap-3 p-5 hover:shadow-lift">
                  <div className="flex items-start justify-between gap-3">
                    <h2 className="text-xl font-bold">{c.titulo}</h2>
                    <span className={ESTADO_CURSO_CHIP[c.estado]}>{c.estado}</span>
                  </div>
                  <p className="line-clamp-2 text-mute">{c.descripcion}</p>
                  <p className="mt-auto flex items-center gap-4 text-sm text-mute">
                    <span className="flex items-center gap-1"><Users className="h-4 w-4" aria-hidden /> {c.num_alumnos} alumnos</span>
                    <span>{c.num_lecciones} lecciones</span>
                  </p>
                </Link>
              </li>
            ))}
          </ul>
        )}
      </Async>

      <Modal
        open={abierto}
        onClose={() => setAbierto(false)}
        title="Nuevo curso"
        footer={
          <>
            <button className="btn" onClick={() => setAbierto(false)}>Cancelar</button>
            <button className="btn btn-primary" disabled={!titulo.trim() || crear.isPending} onClick={() => crear.mutate()}>Crear curso</button>
          </>
        }
      >
        <div className="space-y-4">
          <Field label="Título">{(id) => <input id={id} className="input" value={titulo} onChange={(e) => setTitulo(e.target.value)} />}</Field>
          <Field label="Descripción">{(id) => <textarea id={id} rows={3} className="input" value={descripcion} onChange={(e) => setDescripcion(e.target.value)} />}</Field>
          {crear.isError && <ErrorBox error={crear.error} />}
        </div>
      </Modal>
    </>
  )
}
