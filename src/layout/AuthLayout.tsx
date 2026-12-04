import { Check, Flame, Lock, Play } from 'lucide-react'
import type { ReactNode } from 'react'

/** Pantallas públicas (login y recuperar contraseña): panel de marca en desktop + contenido centrado. */
export default function AuthLayout({ children }: { children: ReactNode }) {
  return (
    <div className="grid min-h-screen lg:grid-cols-2">
      <div className="relative hidden overflow-hidden bg-carbon-900 p-12 text-arena-100 lg:flex lg:flex-col lg:justify-between">
        <div className="flex items-center gap-2 font-display text-xl font-extrabold"><Flame className="h-7 w-7 text-brasa-400" aria-hidden /> Cursos · Tercera Compañía</div>
        <div>
          {/* Lecciones que se encienden una a una: el avance desbloquea la siguiente */}
          <div className="mb-6 flex gap-2" aria-hidden>
            {(['hecha', 'hecha', 'hecha', 'actual', 'bloqueada'] as const).map((estado, i) => (
              <span
                key={i}
                className={`brasa-on flex h-16 w-16 items-center justify-center rounded-xl ${
                  estado === 'hecha'
                    ? 'bg-brasa-500 text-white'
                    : estado === 'actual'
                      ? 'border-2 border-brasa-400 text-brasa-400'
                      : 'border border-carbon-600 text-carbon-500'
                }`}
                style={{ animationDelay: `${i * 120}ms` }}
              >
                {estado === 'hecha' ? <Check className="h-8 w-8" strokeWidth={3} /> : estado === 'actual' ? <Play className="h-7 w-7" /> : <Lock className="h-7 w-7" />}
              </span>
            ))}
          </div>
          <p className="max-w-md font-display text-3xl font-bold leading-tight">Formación continua para quienes sirven en la Tercera.</p>
        </div>
        <p className="text-sm text-arena-400">Plataforma educativa · 3.ª Compañía de Bomberos de Quillota</p>
      </div>

      <div className="flex items-center justify-center px-5 py-10">
        <div className="w-full max-w-sm space-y-5">
          <div className="flex items-center gap-2 font-display text-xl font-extrabold lg:hidden"><Flame className="h-6 w-6 text-ember" aria-hidden /> Cursos</div>
          {children}
        </div>
      </div>
    </div>
  )
}
