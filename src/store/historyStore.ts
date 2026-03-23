import { create } from 'zustand'
import { localStorageAdapter } from '../persistence/localStorage'
import type { HistoryEntry } from '../types'
import { syncUpsertHistoryEntry, syncDeleteHistoryEntry } from '../sync/syncService'

interface HistoryState {
  entries: HistoryEntry[]
  addEntry: (entry: HistoryEntry) => void
  deleteEntry: (id: string) => void
  hydrate: (entries: HistoryEntry[]) => void
  applyRemoteEntry: (entry: HistoryEntry) => void
  applyRemoteEntryDelete: (id: string) => void
}

export const useHistoryStore = create<HistoryState>((set) => ({
  entries: localStorageAdapter.loadHistory(),

  addEntry: (entry) =>
    set((state) => {
      const next = [entry, ...state.entries]
      localStorageAdapter.saveHistory(next)
      syncUpsertHistoryEntry(entry)
      return { entries: next }
    }),

  deleteEntry: (id) =>
    set((state) => {
      const next = state.entries.filter(e => e.id !== id)
      localStorageAdapter.saveHistory(next)
      syncDeleteHistoryEntry(id)
      return { entries: next }
    }),

  hydrate: (entries) => {
    localStorageAdapter.saveHistory(entries)
    set({ entries })
  },

  applyRemoteEntry: (entry) =>
    set((state) => {
      const exists = state.entries.some(e => e.id === entry.id)
      const next = exists
        ? state.entries.map(e => e.id === entry.id ? entry : e)
        : [entry, ...state.entries]
      localStorageAdapter.saveHistory(next)
      return { entries: next }
    }),

  applyRemoteEntryDelete: (id) =>
    set((state) => {
      const next = state.entries.filter(e => e.id !== id)
      localStorageAdapter.saveHistory(next)
      return { entries: next }
    }),
}))
