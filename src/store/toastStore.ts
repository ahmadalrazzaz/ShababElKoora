import { create } from 'zustand'

interface ToastItem {
  id: number
  message: string
  onUndo?: () => void
}

interface ToastState {
  toast: ToastItem | null
  show: (message: string, onUndo?: () => void) => void
  dismiss: () => void
}

let nextId = 0

export const useToastStore = create<ToastState>((set) => ({
  toast: null,
  show: (message, onUndo) => {
    const id = ++nextId
    set({ toast: { id, message, onUndo } })
    setTimeout(() => {
      set((state) => state.toast?.id === id ? { toast: null } : state)
    }, 4000)
  },
  dismiss: () => set({ toast: null }),
}))
