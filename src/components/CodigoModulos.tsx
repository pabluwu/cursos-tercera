import type { ModuloCurso } from '../types'

/** C·A·L·M·A: cada letra es una brasa que se enciende cuando el módulo está completo. */
export default function CodigoModulos({ modulos }: { modulos: ModuloCurso[] }) {
  const items = modulos.filter((m) => m.codigo && m.codigo.trim().length <= 2 && m.codigo !== '0')
  if (!items.length) return null
  return (
    <ol className="flex items-center gap-1.5" aria-label="Módulos del programa">
      {items.map((m, i) => {
        const hechas = m.lecciones.filter((l) => l.completada).length
        const completo = m.lecciones.length > 0 && hechas === m.lecciones.length
        const algo = hechas > 0
        return (
          <li
            key={m.id}
            className="brasa-on"
            style={{ animationDelay: `${i * 90}ms` }}
            aria-label={`${m.codigo}: ${m.titulo}, ${completo ? 'completo' : algo ? 'en progreso' : 'pendiente'}`}
          >
            <span
              aria-hidden
              className={`flex h-11 w-11 items-center justify-center rounded-lg font-display text-2xl font-extrabold sm:h-12 sm:w-12 sm:text-3xl ${
                completo
                  ? 'bg-ember text-ember-ink'
                  : algo
                    ? 'border-2 border-ember text-ember'
                    : 'border border-line text-mute'
              }`}
            >
              {m.codigo}
            </span>
          </li>
        )
      })}
    </ol>
  )
}
