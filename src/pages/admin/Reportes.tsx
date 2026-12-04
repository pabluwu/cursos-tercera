import { useQuery } from '@tanstack/react-query'
import { BarChart3 } from 'lucide-react'
import { aReportes } from '../../api/admin'
import ProgressRing from '../../components/ProgressRing'
import { Async, Empty, PageHeader, ResponsiveTable } from '../../components/ui'

export default function Reportes() {
  const q = useQuery({ queryKey: ['a-reportes'], queryFn: aReportes })
  return (
    <>
      <PageHeader title="Reportes" subtitle="Avance global, resultados y asistencia presencial por curso." />
      <Async q={q} isEmpty={(d) => d.cursos.length === 0} empty={<Empty title="Sin datos todavía" icon={<BarChart3 className="h-8 w-8" />} />}>
        {(d) => (
          <ResponsiveTable
            rows={d.cursos}
            rowKey={(c) => c.id}
            cols={[
              { header: 'Curso', primary: true, cell: (c) => c.titulo },
              { header: 'Inscritos', cell: (c) => c.inscritos },
              { header: 'En curso', cell: (c) => c.en_curso },
              { header: 'Aprobados', cell: (c) => c.aprobados },
              { header: 'Reprobados', cell: (c) => c.reprobados },
              { header: 'Completados', cell: (c) => c.completados },
              { header: 'Vencidos', cell: (c) => c.vencidos },
              { header: 'Asistencia presencial', cell: (c) => c.asistencia_presencial },
              { header: 'Avance promedio', cell: (c) => <ProgressRing pct={c.progreso_promedio} size={44} stroke={5} /> },
            ]}
          />
        )}
      </Async>
    </>
  )
}
