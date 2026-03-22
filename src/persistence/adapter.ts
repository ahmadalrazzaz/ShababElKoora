import type { Session, HistoryEntry } from '../types'

export interface PersistenceAdapter {
  loadHistory(): HistoryEntry[]
  saveHistory(entries: HistoryEntry[]): void
  loadActiveSession(): Session | null
  saveActiveSession(session: Session | null): void
  loadTheme(): 'dark' | 'light'
  saveTheme(theme: 'dark' | 'light'): void
}
