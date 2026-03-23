import type { Session, HistoryEntry, PlayerProfile } from '../types'

export interface PersistenceAdapter {
  loadHistory(): HistoryEntry[]
  saveHistory(entries: HistoryEntry[]): void
  // Legacy — kept for migration only, do not use in new code
  loadActiveSession(): Session | null
  saveActiveSession(session: Session | null): void
  loadTheme(): 'dark' | 'light'
  saveTheme(theme: 'dark' | 'light'): void
  loadSessions(): Session[]
  saveSessions(sessions: Session[]): void
  loadPlayerProfiles(): PlayerProfile[]
  savePlayerProfiles(profiles: PlayerProfile[]): void
}
