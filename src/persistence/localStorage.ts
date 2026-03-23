import type { PersistenceAdapter } from './adapter'
import type { Session, HistoryEntry, PlayerProfile } from '../types'

const KEYS = {
  HISTORY: 'sek_history',
  SESSION: 'sek_session',      // legacy — for migration only
  SESSIONS: 'sek_sessions',   // NEW
  PLAYERS: 'sek_players',     // NEW
  THEME: 'sek_theme',
} as const

function safeGet<T>(key: string): T | null {
  try {
    const raw = localStorage.getItem(key)
    return raw ? (JSON.parse(raw) as T) : null
  } catch {
    return null
  }
}

function safeSave(key: string, value: unknown): void {
  try {
    localStorage.setItem(key, JSON.stringify(value))
  } catch {
    // Storage full or unavailable — fail silently
  }
}

export const localStorageAdapter: PersistenceAdapter = {
  loadHistory: () => safeGet<HistoryEntry[]>(KEYS.HISTORY) ?? [],
  saveHistory: (entries) => safeSave(KEYS.HISTORY, entries),
  loadActiveSession: () => safeGet<Session>(KEYS.SESSION),
  saveActiveSession: (session) => {
    if (session === null) {
      try { localStorage.removeItem(KEYS.SESSION) } catch { /* unavailable */ }
    } else {
      safeSave(KEYS.SESSION, session)
    }
  },
  loadTheme: () => safeGet<'dark' | 'light'>(KEYS.THEME) ?? 'dark',
  saveTheme: (theme) => safeSave(KEYS.THEME, theme),
  loadSessions: (): Session[] => {
    // Migration: convert old single-session key to array
    const legacy = safeGet<Session>(KEYS.SESSION)
    if (legacy) {
      const migrated: Session = {
        ...legacy,
        name: legacy.date,
        status: 'active',
      }
      safeSave(KEYS.SESSIONS, [migrated])
      try { localStorage.removeItem(KEYS.SESSION) } catch { /* unavailable */ }
      return [migrated]
    }
    return safeGet<Session[]>(KEYS.SESSIONS) ?? []
  },
  saveSessions: (sessions) => safeSave(KEYS.SESSIONS, sessions),
  loadPlayerProfiles: () => safeGet<PlayerProfile[]>(KEYS.PLAYERS) ?? [],
  savePlayerProfiles: (profiles) => safeSave(KEYS.PLAYERS, profiles),
}
