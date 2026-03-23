import { describe, expect, it } from 'vitest'
import { computePlayerStats } from './computePlayerStats'
import type { HistoryEntry } from '../types'

function makeEntry(overrides: object = {}): HistoryEntry {
  const session = {
    id: 's1', name: 'Test', status: 'completed', date: '2026-01-01',
    teamCount: 2, schedulingMode: 'matchCount', matchCount: 1, minutesPerMatch: 10,
    players: [{ id: 'p1', name: 'Ahmed' }, { id: 'p2', name: 'Omar' }],
    teams: [
      { id: 't1', name: 'A', playerIds: ['p1'] },
      { id: 't2', name: 'B', playerIds: ['p2'] },
    ],
    matches: [{
      id: 'm1', sessionId: 's1', homeTeamId: 't1', awayTeamId: 't2',
      homeScore: 2, awayScore: 1, status: 'completed', durationMinutes: 10,
      elapsedSeconds: 600,
      goals: [
        { id: 'g1', matchId: 'm1', teamId: 't1', scorerId: 'p1', matchSecond: 60 },
        { id: 'g2', matchId: 'm1', teamId: 't1', scorerId: 'p1', assisterId: 'p2', matchSecond: 120 },
        { id: 'g3', matchId: 'm1', teamId: 't2', scorerId: 'p2', matchSecond: 300 },
      ],
    }],
    standings: [],
    ...overrides,
  }
  return { id: 'h1', date: '2026-01-01', playerCount: 2, teamCount: 2, snapshot: session as any }
}

describe('computePlayerStats', () => {
  it('counts goals and assists', () => {
    const stats = computePlayerStats('p1', [makeEntry()])
    expect(stats.goals).toBe(2)
    expect(stats.assists).toBe(0)
  })

  it('counts assists for assister', () => {
    const stats = computePlayerStats('p2', [makeEntry()])
    expect(stats.goals).toBe(1)
    expect(stats.assists).toBe(1)
  })

  it('counts matches played', () => {
    const stats = computePlayerStats('p1', [makeEntry()])
    expect(stats.matchesPlayed).toBe(1)
  })

  it('records a win', () => {
    const stats = computePlayerStats('p1', [makeEntry()])
    expect(stats.wins).toBe(1)
    expect(stats.draws).toBe(0)
    expect(stats.losses).toBe(0)
  })

  it('records a loss for the losing side', () => {
    const stats = computePlayerStats('p2', [makeEntry()])
    expect(stats.wins).toBe(0)
    expect(stats.losses).toBe(1)
  })

  it('returns zeroes when player not in any entry', () => {
    const stats = computePlayerStats('p99', [makeEntry()])
    expect(stats.goals).toBe(0)
    expect(stats.matchesPlayed).toBe(0)
  })

  it('aggregates across multiple entries', () => {
    const stats = computePlayerStats('p1', [makeEntry(), makeEntry()])
    expect(stats.goals).toBe(4)
    expect(stats.matchesPlayed).toBe(2)
  })

  it('does not count matches the player team was not part of', () => {
    const session = {
      id: 's2', name: 'Test3', status: 'completed', date: '2026-01-01',
      teamCount: 3, schedulingMode: 'matchCount', matchCount: 2, minutesPerMatch: 10,
      players: [{ id: 'p1', name: 'Ahmed' }, { id: 'p2', name: 'Omar' }, { id: 'p3', name: 'Ziad' }],
      teams: [
        { id: 't1', name: 'A', playerIds: ['p1'] },
        { id: 't2', name: 'B', playerIds: ['p2'] },
        { id: 't3', name: 'C', playerIds: ['p3'] },
      ],
      matches: [
        {
          id: 'm1', sessionId: 's2', homeTeamId: 't1', awayTeamId: 't2',
          homeScore: 1, awayScore: 0, status: 'completed', durationMinutes: 10,
          elapsedSeconds: 600, timerStartedAt: null, goals: [],
        },
        {
          id: 'm2', sessionId: 's2', homeTeamId: 't2', awayTeamId: 't3',
          homeScore: 2, awayScore: 1, status: 'completed', durationMinutes: 10,
          elapsedSeconds: 600, timerStartedAt: null, goals: [],
        },
      ],
      standings: [],
    }
    const entry: HistoryEntry = { id: 'h2', date: '2026-01-01', playerCount: 3, teamCount: 3, snapshot: session as any }
    const stats = computePlayerStats('p1', [entry])
    expect(stats.matchesPlayed).toBe(1) // only m1 involves t1
    expect(stats.wins).toBe(1)
    expect(stats.losses).toBe(0)
  })
})
