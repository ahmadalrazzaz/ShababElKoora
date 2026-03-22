import { create } from 'zustand'
import { localStorageAdapter } from '../persistence/localStorage'

interface ThemeState {
  theme: 'dark' | 'light'
  toggleTheme: () => void
}

export const useThemeStore = create<ThemeState>((set) => ({
  theme: localStorageAdapter.loadTheme(),
  toggleTheme: () =>
    set((state) => {
      const next = state.theme === 'dark' ? 'light' : 'dark'
      localStorageAdapter.saveTheme(next)
      return { theme: next }
    }),
}))
