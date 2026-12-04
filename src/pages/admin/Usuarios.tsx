import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { Search } from 'lucide-react'
import { useDeferredValue, useState } from 'react'
import { aEditarUsuario, aUsuarios } from '../../api/admin'
import { Async, Empty, ErrorBox, PageHeader, ResponsiveTable, Select } from '../../components/ui'
import type { Rol, UsuarioAdmin } from '../../types'

const ROLES: Rol[] = ['alumno', 'profesor', 'admin']

export default function Usuarios() {
  const [search, setSearch] = useState('')
  const [rol, setRol] = useState('')
  const s = useDeferredValue(search)
  const qc = useQueryClient()
  const q = useQuery({ queryKey: ['a-usuarios', s, rol], queryFn: () => aUsuarios({ search: s, rol }) })
  const editar = useMutation({
    mutationFn: ({ u, d }: { u: UsuarioAdmin; d: { roles?: Rol[]; is_active?: boolean } }) => aEditarUsuario(u.id, d),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['a-usuarios'] }),
  })

  return (
    <>
      <PageHeader title="Usuarios" subtitle="Asigna roles de Cursos y activa o desactiva cuentas." />
      <div className="mb-4 flex flex-wrap gap-3">
        <div className="relative min-w-[200px] flex-1">
          <label htmlFor="buscar" className="sr-only">Buscar por nombre o RUT</label>
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-mute" aria-hidden />
          <input id="buscar" className="input !pl-9" placeholder="Buscar por nombre o RUT" value={search} onChange={(e) => setSearch(e.target.value)} />
        </div>
        <label className="sr-only" htmlFor="frol">Filtrar por rol</label>
        <Select auto id="frol" value={rol} onChange={(e) => setRol(e.target.value)}>
          <option value="">Todos los roles</option>
          {ROLES.map((r) => <option key={r} value={r}>{r}</option>)}
        </Select>
      </div>
      {editar.isError && <div className="mb-4"><ErrorBox error={editar.error} /></div>}
      <Async q={q} isEmpty={(d) => d.length === 0} empty={<Empty title="No hay usuarios que coincidan">Prueba con otro nombre o RUT.</Empty>}>
        {(rows) => (
          <ResponsiveTable
            rows={rows}
            rowKey={(u) => u.id}
            cols={[
              { header: 'Nombre', primary: true, cell: (u) => <span>{u.nombre} <span className="font-normal text-mute">· {u.rut}</span></span> },
              { header: 'Compañía', cell: (u) => u.cia ?? '—' },
              {
                header: 'Roles',
                cell: (u) => (
                  <fieldset className="flex flex-wrap gap-x-4 gap-y-1 md:justify-start">
                    <legend className="sr-only">Roles de {u.nombre}</legend>
                    {ROLES.map((r) => (
                      <label key={r} className="inline-flex items-center gap-1.5 text-sm">
                        <input type="checkbox" className="h-5 w-5 accent-[rgb(var(--ember))]" checked={u.roles.includes(r)} disabled={editar.isPending}
                          onChange={(e) => editar.mutate({ u, d: { roles: e.target.checked ? [...u.roles, r] : u.roles.filter((x) => x !== r) } })} />
                        {r}
                      </label>
                    ))}
                  </fieldset>
                ),
              },
              {
                header: 'Activo',
                cell: (u) => (
                  <label className="inline-flex items-center gap-2">
                    <input type="checkbox" className="h-5 w-5 accent-[rgb(var(--ember))]" checked={u.is_active} disabled={editar.isPending}
                      onChange={(e) => editar.mutate({ u, d: { is_active: e.target.checked } })} />
                    <span className="text-sm">{u.is_active ? 'Activo' : 'Inactivo'}</span>
                  </label>
                ),
              },
            ]}
          />
        )}
      </Async>
    </>
  )
}
