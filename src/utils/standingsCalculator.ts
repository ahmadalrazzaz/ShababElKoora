import type { Match, Standing, Team } from '../types'

export function calculateStandings(teams: Team[], matches: Match[]): Standing[] {
  const completed = matches.filter(m => m.status === 'completed')
  const teamNameMap = new Map(teams.map(t => [t.id, t.name]))

  const map = new Map<string, Standing>(
    teams.map(t => [
      t.id,
      {
        teamId: t.id,
        played: 0,
        wins: 0,
        draws: 0,
        losses: 0,
        goalsFor: 0,
        goalsAgainst: 0,
        goalDifference: 0,
        points: 0,
      },
    ])
  )

  for (const match of completed) {
    const home = map.get(match.homeTeamId)!
    const away = map.get(match.awayTeamId)!

    home.played++
    away.played++
    home.goalsFor += match.homeScore
    home.goalsAgainst += match.awayScore
    away.goalsFor += match.awayScore
    away.goalsAgainst += match.homeScore

    if (match.homeScore > match.awayScore) {
      home.wins++
      home.points += 3
      away.losses++
    } else if (match.homeScore < match.awayScore) {
      away.wins++
      away.points += 3
      home.losses++
    } else {
      home.draws++
      home.points++
      away.draws++
      away.points++
    }
  }

  return Array.from(map.values())
    .map(s => ({ ...s, goalDifference: s.goalsFor - s.goalsAgainst }))
    .sort((a, b) => {
      if (b.points !== a.points) return b.points - a.points
      if (b.goalDifference !== a.goalDifference) return b.goalDifference - a.goalDifference
      if (b.goalsFor !== a.goalsFor) return b.goalsFor - a.goalsFor
      return (teamNameMap.get(a.teamId) ?? '').localeCompare(teamNameMap.get(b.teamId) ?? '')
    })
}
