import { useQuery } from '@tanstack/react-query'
import { History } from 'lucide-react'
import { aAuditoria } from '../../api/admin'
import { Async, Empty, PageHeader, ResponsiveTable } from '../../components/ui'
import { fecha } from '../../lib'

export default function Auditoria() {
  const q = useQuery({ queryKey: ['a-auditoria'], queryFn: aAuditoria })
  return (
    <>
      <PageHeader title="Auditoría" subtitle="Últimos 200 cambios en contenido, notas e intentos." />
      <Async q={q} isEmpty={(d) => d.length === 0} empty={<Empty title="Aún no hay registros" icon={<History className="h-8 w-8" />} />}>
        {(rows) => (
          <ResponsiveTable
            rows={rows}
            rowKey={(r) => r.id}
            cols={[
              { header: 'Cuándo', primary: true, cell: (r) => fecha(r.fecha) },
              { header: 'Quién', cell: (r) => r.usuario_nombre },
              { header: 'Acción', cell: (r) => <span className="chip">{r.accion}</span> },
              { header: 'Objeto', cell: (r) => r.objeto },
              { header: 'Detalle', cell: (r) => <code className="break-words text-xs text-mute">{r.detalle ? JSON.stringify(r.detalle) : '—'}</code>, className: 'max-w-xs' },
            ]}
          />
        )}
      </Async>
    </>
  )
}
