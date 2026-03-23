import { beforeEach, describe, expect, it } from 'vitest'
import { localStorageAdapter } from './localStorage'

beforeEach(() => localStorage.clear())

describe('loadSessions', () => {
  it('returns empty array when nothing is stored', () => {
    expect(localStorageAdapter.loadSessions()).toEqual([])
  })

  it('migrates legacy sek_session key to sek_sessions on first load', () => {
    const legacy = {
      id: 'abc', date: '2026-01-01', teamCount: 2, schedulingMode: 'matchCount',
      matchCount: 5, minutesPerMatch: 10, players: [], teams: [], matches: [], standings: [],
    }
    localStorage.setItem('sek_session', JSON.stringify(legacy))
    const sessions = localStorageAdapter.loadSessions()
    expect(sessions).toHaveLength(1)
    expect(sessions[0].name).toBe('2026-01-01')
    expect(sessions[0].status).toBe('active')
    expect(localStorage.getItem('sek_session')).toBeNull()
    expect(localStorage.getItem('sek_sessions')).not.toBeNull()
  })

  it('calling loadSessions a second time after migration does not duplicate the entry', () => {
    const legacy = {
      id: 'abc', date: '2026-01-01', teamCount: 2, schedulingMode: 'matchCount',
      matchCount: 5, minutesPerMatch: 10, players: [], teams: [], matches: [], standings: [],
    }
    localStorage.setItem('sek_session', JSON.stringify(legacy))
    localStorageAdapter.loadSessions() // first call — triggers migration
    const sessions = localStorageAdapter.loadSessions() // second call — must not duplicate
    expect(sessions).toHaveLength(1)
  })

  it('round-trips sessions', () => {
    const session = {
      id: '1', name: 'Friday', date: '2026-03-22', status: 'active' as const,
      teamCount: 2, schedulingMode: 'matchCount' as const, matchCount: 5,
      minutesPerMatch: 10, players: [], teams: [], matches: [], standings: [],
    }
    localStorageAdapter.saveSessions([session])
    expect(localStorageAdapter.loadSessions()).toEqual([session])
  })
})

describe('player profiles', () => {
  it('returns empty array when nothing stored', () => {
    expect(localStorageAdapter.loadPlayerProfiles()).toEqual([])
  })

  it('round-trips player profiles', () => {
    const profiles = [{ id: '1', name: 'Ahmed' }, { id: '2', name: 'Omar', photo: 'data:image/jpeg;base64,abc' }]
    localStorageAdapter.savePlayerProfiles(profiles)
    expect(localStorageAdapter.loadPlayerProfiles()).toEqual(profiles)
  })
})
