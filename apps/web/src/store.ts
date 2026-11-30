import { create } from 'zustand'
import type { Doc, User } from './types'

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

export const useStore = create<State>((set) => ({
  user: null,
  setUser: (user) => set({ user }),
  theme: 'light',
  setTheme: (theme) => {
    document.documentElement.classList.toggle('dark', theme === 'dark')
    set({ theme })
  },
  sidebarOpen: true,
  toggleSidebar: () => set((s) => ({ sidebarOpen: !s.sidebarOpen })),
  docs: [],
  setDocs: (docs) => set({ docs }),
}))
