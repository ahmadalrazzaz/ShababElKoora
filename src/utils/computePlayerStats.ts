import type { HistoryEntry } from '../types'

export interface PlayerStats {
  goals: number
  assists: number
  matchesPlayed: number
  wins: number
  draws: number
  losses: number
}

// NOTE: Stats are computed from HistoryEntry[] only (completed sessions).
// The current active session is NOT included until it's ended and saved via addEntry.
// Player identity is matched by player `id`. Roster players use profile.id as session player id.
// Manually typed players get freshly generated IDs and will not appear in stats.
export function computePlayerStats(playerId: string, entries: HistoryEntry[]): PlayerStats {
  const stats: PlayerStats = { goals: 0, assists: 0, matchesPlayed: 0, wins: 0, draws: 0, losses: 0 }

  for (const entry of entries) {
    const { teams, matches } = entry.snapshot
    const team = teams.find(t => t.playerIds.includes(playerId))
    if (!team) continue

    for (const match of matches) {
      if (match.status !== 'completed') continue
      if (match.homeTeamId !== team.id && match.awayTeamId !== team.id) continue
      stats.matchesPlayed++

      for (const goal of match.goals) {
        if (goal.scorerId === playerId) stats.goals++
        if (goal.assisterId === playerId) stats.assists++
      }

      const isHome = match.homeTeamId === team.id
      const teamScore = isHome ? match.homeScore : match.awayScore
      const oppScore = isHome ? match.awayScore : match.homeScore
      if (teamScore > oppScore) stats.wins++
      else if (teamScore === oppScore) stats.draws++
      else stats.losses++
    }
  }

  return stats
}
