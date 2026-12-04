import { create } from 'zustand'

// Tema claro/oscuro: clase `dark` en <html>, persistido en localStorage.
type Tema = 'light' | 'dark'

const inicial = (): Tema => {
  try {
    const t = localStorage.getItem('theme')
    if (t === 'dark' || t === 'light') return t
  } catch {
    /* sin storage */
  }
  return window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light'
}

interface TemaState {
  tema: Tema
  toggle: () => void
}

const aplicar = (t: Tema) => document.documentElement.classList.toggle('dark', t === 'dark')

export const useTema = create<TemaState>((set, get) => {
  const t = inicial()
  aplicar(t)
  return {
    tema: t,
    toggle: () => {
      const n: Tema = get().tema === 'dark' ? 'light' : 'dark'
      aplicar(n)
      try {
        localStorage.setItem('theme', n)
      } catch {
        /* ignorar */
      }
      set({ tema: n })
    },
  }
})
