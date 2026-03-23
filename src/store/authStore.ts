import { create } from 'zustand'
import { setSyncPin } from '../sync/syncService'

export type AuthMode = 'undecided' | 'guest' | 'synced'

interface AuthState {
  mode: AuthMode
  pin: string | null
  completeSignIn: (pin: string) => void
  continueAsGuest: () => void
  signOut: () => void
}

const STORAGE_KEY_MODE = 'skk_auth_mode'
const STORAGE_KEY_PIN = 'skk_pin'

const storedMode = localStorage.getItem(STORAGE_KEY_MODE) as 'guest' | 'synced' | null
const storedPin = localStorage.getItem(STORAGE_KEY_PIN)

const initialMode: AuthMode =
  storedMode === 'guest' ? 'guest' :
  storedMode === 'synced' && storedPin ? 'synced' :
  'undecided'

// Restore sync pin on page load so stores start syncing immediately
if (initialMode === 'synced' && storedPin) {
  setSyncPin(storedPin)
}

export const useAuthStore = create<AuthState>((set) => ({
  mode: initialMode,
  pin: initialMode === 'synced' ? storedPin : null,

  completeSignIn: (pin) => {
    localStorage.setItem(STORAGE_KEY_MODE, 'synced')
    localStorage.setItem(STORAGE_KEY_PIN, pin)
    setSyncPin(pin)
    set({ mode: 'synced', pin })
  },

  continueAsGuest: () => {
    localStorage.setItem(STORAGE_KEY_MODE, 'guest')
    localStorage.removeItem(STORAGE_KEY_PIN)
    setSyncPin(null)
    set({ mode: 'guest', pin: null })
  },

  signOut: () => {
    localStorage.removeItem(STORAGE_KEY_MODE)
    localStorage.removeItem(STORAGE_KEY_PIN)
    setSyncPin(null)
    set({ mode: 'undecided', pin: null })
  },
}))
