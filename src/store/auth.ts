import { create } from 'zustand'
import type { Me } from '../types'

const read = (k: string) => {
  try {
    return localStorage.getItem(k)
  } catch {
    return null
  }
}

interface AuthState {
  accessToken: string | null
  refreshToken: string | null
  me: Me | null
  setTokens: (access: string, refresh?: string) => void
  setMe: (me: Me | null) => void
  logout: () => void
}

export const useAuth = create<AuthState>((set) => ({
  accessToken: read('access'),
  refreshToken: read('refresh'),
  me: (() => {
    try {
      return JSON.parse(read('me') || 'null') as Me | null
    } catch {
      return null
    }
  })(),
  setTokens: (access, refresh) => {
    localStorage.setItem('access', access)
    if (refresh) localStorage.setItem('refresh', refresh)
    set((s) => ({ accessToken: access, refreshToken: refresh ?? s.refreshToken }))
  },
  setMe: (me) => {
    if (me) localStorage.setItem('me', JSON.stringify(me))
    else localStorage.removeItem('me')
    set({ me })
  },
  logout: () => {
    ;['access', 'refresh', 'me'].forEach((k) => localStorage.removeItem(k))
    set({ accessToken: null, refreshToken: null, me: null })
  },
}))
