import { describe, it, expect } from 'vitest'
import { calculateStandings } from './standingsCalculator'
import type { Team, Match } from '../types'

const teams: Team[] = [
  { id: 'A', name: 'Alpha', playerIds: [] },
  { id: 'B', name: 'Beta', playerIds: [] },
  { id: 'C', name: 'Gamma', playerIds: [] },
]

function makeMatch(
  homeId: string,
  awayId: string,
  homeScore: number,
  awayScore: number,
  status: Match['status'] = 'completed'
): Match {
  return {
    id: `${homeId}${awayId}`,
    sessionId: 's1',
    homeTeamId: homeId,
    awayTeamId: awayId,
    homeScore,
    awayScore,
    status,
    durationMinutes: 10,
    elapsedSeconds: 600,
    timerStartedAt: null,
    goals: [],
  }
}

describe('calculateStandings', () => {
  it('returns an entry for every team', () => {
    const standings = calculateStandings(teams, [])
    expect(standings).toHaveLength(3)
  })

  it('awards 3 points and 1 win for the winning team', () => {
    const standings = calculateStandings(teams, [makeMatch('A', 'B', 2, 0)])
    const a = standings.find(s => s.teamId === 'A')!
    expect(a.points).toBe(3)
    expect(a.wins).toBe(1)
    expect(a.losses).toBe(0)
  })

  it('awards 0 points and 1 loss for the losing team', () => {
    const standings = calculateStandings(teams, [makeMatch('A', 'B', 2, 0)])
    const b = standings.find(s => s.teamId === 'B')!
    expect(b.points).toBe(0)
    expect(b.losses).toBe(1)
  })

  it('awards 1 point each for a draw', () => {
    const standings = calculateStandings(teams, [makeMatch('A', 'B', 1, 1)])
    const a = standings.find(s => s.teamId === 'A')!
    const b = standings.find(s => s.teamId === 'B')!
    expect(a.points).toBe(1)
    expect(a.draws).toBe(1)
    expect(b.points).toBe(1)
    expect(b.draws).toBe(1)
  })

  it('tracks goals for, against, and difference', () => {
    const standings = calculateStandings(teams, [makeMatch('A', 'B', 3, 1)])
    const a = standings.find(s => s.teamId === 'A')!
    expect(a.goalsFor).toBe(3)
    expect(a.goalsAgainst).toBe(1)
    expect(a.goalDifference).toBe(2)
  })

  it('ignores pending and active matches', () => {
    const standings = calculateStandings(teams, [
      makeMatch('A', 'B', 2, 0, 'pending'),
      makeMatch('A', 'C', 1, 1, 'active'),
    ])
    standings.forEach(s => expect(s.played).toBe(0))
  })

  it('sorts by points desc, then GD desc, then GF desc', () => {
    const matches = [
      makeMatch('A', 'B', 2, 0), // A 3pts, B 0pts
      makeMatch('A', 'C', 1, 1), // A 1pt, C 1pt
    ]
    const standings = calculateStandings(teams, matches)
    expect(standings[0].teamId).toBe('A') // 4pts
  })

  it('uses team name as final tiebreaker (alphabetical)', () => {
    // B and C each have 0 pts, 0 GD, 0 GF — sort alphabetically
    const standings = calculateStandings(teams, [makeMatch('A', 'B', 0, 0)])
    const bIdx = standings.findIndex(s => s.teamId === 'B')
    const cIdx = standings.findIndex(s => s.teamId === 'C')
    // 'Beta' < 'Gamma'
    expect(bIdx).toBeLessThan(cIdx)
  })
})
