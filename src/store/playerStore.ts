import { create } from 'zustand'
import { localStorageAdapter } from '../persistence/localStorage'
import type { PlayerProfile } from '../types'
import { syncUpsertPlayer, syncDeletePlayer } from '../sync/syncService'

interface PlayerState {
  profiles: PlayerProfile[]
  addProfile: (profile: PlayerProfile) => void
  updateProfile: (id: string, updates: Partial<Omit<PlayerProfile, 'id'>>) => void
  deleteProfile: (id: string) => void
  hydrate: (profiles: PlayerProfile[]) => void
  applyRemotePlayer: (profile: PlayerProfile) => void
  applyRemotePlayerDelete: (id: string) => void
}

export const usePlayerStore = create<PlayerState>((set, get) => ({
  profiles: localStorageAdapter.loadPlayerProfiles(),

  addProfile: (profile) => {
    const profiles = [...get().profiles, profile]
    localStorageAdapter.savePlayerProfiles(profiles)
    syncUpsertPlayer(profile)
    set({ profiles })
  },

  updateProfile: (id, updates) => {
    const profiles = get().profiles.map(p => p.id === id ? { ...p, ...updates } : p)
    localStorageAdapter.savePlayerProfiles(profiles)
    const updated = profiles.find(p => p.id === id)
    if (updated) syncUpsertPlayer(updated)
    set({ profiles })
  },

  deleteProfile: (id) => {
    const profiles = get().profiles.filter(p => p.id !== id)
    localStorageAdapter.savePlayerProfiles(profiles)
    syncDeletePlayer(id)
    set({ profiles })
  },

  hydrate: (profiles) => {
    localStorageAdapter.savePlayerProfiles(profiles)
    set({ profiles })
  },

  applyRemotePlayer: (profile) =>
    set((state) => {
      const exists = state.profiles.some(p => p.id === profile.id)
      const next = exists
        ? state.profiles.map(p => p.id === profile.id ? profile : p)
        : [...state.profiles, profile]
      localStorageAdapter.savePlayerProfiles(next)
      return { profiles: next }
    }),

  applyRemotePlayerDelete: (id) =>
    set((state) => {
      const next = state.profiles.filter(p => p.id !== id)
      localStorageAdapter.savePlayerProfiles(next)
      return { profiles: next }
    }),
}))
