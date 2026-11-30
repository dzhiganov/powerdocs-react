import { create } from 'zustand'
import type { Doc, User } from './types'
import { getCookie, setCookie } from './utils'

interface State {
  user: User | null
  setUser: (user: User | null) => void
  theme: 'light' | 'dark'
  setTheme: (theme: 'light' | 'dark') => void
  sidebarOpen: boolean
  toggleSidebar: () => void
  docs: Doc[]
  setDocs: (docs: Doc[]) => void
}

function applyTheme(theme: 'light' | 'dark') {
  document.documentElement.classList.toggle('dark', theme === 'dark')
  setCookie('theme', theme)
  useStore.setState({ theme })
}

export const useStore = create<State>((set) => ({
  user: null,
  setUser: (user) => {
    if (user?.theme) applyTheme(user.theme)
    set({ user })
  },
  theme: getCookie('theme') === 'dark' ? 'dark' : 'light',
  setTheme: (theme) => {
    applyTheme(theme)
    set({ theme })
  },
  sidebarOpen: true,
  toggleSidebar: () => set((s) => ({ sidebarOpen: !s.sidebarOpen })),
  docs: [],
  setDocs: (docs) => set({ docs }),
}))
