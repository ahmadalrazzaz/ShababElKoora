import type { Match } from '../types'
import { generateId } from './id'

export function generateRoundRobinRounds(teamIds: string[]): [string, string][][] {
  const teams = [...teamIds]
  if (teams.length % 2 !== 0) teams.push('__BYE__')
  const n = teams.length
  const rounds: [string, string][][] = []

  for (let round = 0; round < n - 1; round++) {
    const matches: [string, string][] = []
    for (let i = 0; i < n / 2; i++) {
      const home = teams[i]
      const away = teams[n - 1 - i]
      if (home !== '__BYE__' && away !== '__BYE__') {
        matches.push([home, away])
      }
    }
    rounds.push(matches)
    // Rotate: fix teams[0], rotate the rest clockwise
    const last = teams[n - 1]
    teams.splice(1, 0, last)
    teams.splice(n, 1)
  }

  return rounds
}

export function generateMatches(
  sessionId: string,
  teamIds: string[],
  matchCount: number,
  minutesPerMatch: number
): Match[] {
  const rounds = generateRoundRobinRounds(teamIds)
  const pairs: [string, string][] = []
  let roundIdx = 0

  while (pairs.length < matchCount) {
    const round = rounds[roundIdx % rounds.length]
    for (const pair of round) {
      if (pairs.length >= matchCount) break
      pairs.push(pair)
    }
    roundIdx++
  }

  return pairs.map(([homeTeamId, awayTeamId]) => ({
    id: generateId(),
    sessionId,
    homeTeamId,
    awayTeamId,
    homeScore: 0,
    awayScore: 0,
    status: 'pending' as const,
    durationMinutes: minutesPerMatch,
    elapsedSeconds: 0,
    timerStartedAt: null,
    goals: [],
  }))
}
