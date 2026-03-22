import { create } from 'zustand'
import { localStorageAdapter } from '../persistence/localStorage'
import type { HistoryEntry } from '../types'

interface HistoryState {
  entries: HistoryEntry[]
  addEntry: (entry: HistoryEntry) => void
}

export const useHistoryStore = create<HistoryState>((set) => ({
  entries: localStorageAdapter.loadHistory(),
  addEntry: (entry) =>
    set((state) => {
      const next = [entry, ...state.entries]
      localStorageAdapter.saveHistory(next)
      return { entries: next }
    }),
}))
