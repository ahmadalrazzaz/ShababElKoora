import type { Match, Team, Player } from '../types'
import { formatMatchSecond } from '../utils/formatMatchSecond'

interface MatchTimelineProps {
  match: Match
  teams: Team[]
  players: Player[]
}

export default function MatchTimeline({ match, teams, players }: MatchTimelineProps) {
  const sorted = [...match.goals].sort((a, b) => a.matchSecond - b.matchSecond)

  const homeTeam = teams.find(t => t.id === match.homeTeamId)
  const awayTeam = teams.find(t => t.id === match.awayTeamId)

  if (sorted.length === 0) {
    return (
      <div className="text-center text-muted text-sm py-6">No goals recorded</div>
    )
  }

  return (
    <div className="flex flex-col divide-y divide-border">
      {sorted.map(goal => {
        const team = teams.find(t => t.id === goal.teamId)
        const isHome = team?.id === match.homeTeamId
        const scorer = players.find(p => p.id === goal.scorerId)
        const assister = players.find(p => p.id === goal.assisterId)

        return (
          <div key={goal.id} className="py-3 flex items-center gap-3">
            <span className="text-muted text-sm tabular-nums w-10 shrink-0 text-right">
              {formatMatchSecond(goal.matchSecond)}
            </span>
            <div className={`w-2 h-2 rounded-full shrink-0 ${isHome ? 'bg-primary' : 'bg-yellow-500'}`} />
            <div className="flex-1 min-w-0">
              <div className="text-sm font-medium">{team?.name ?? 'Unknown'}</div>
              <div className="text-xs text-muted">
                {scorer ? scorer.name : 'Unknown scorer'}
                {assister ? ` · assist: ${assister.name}` : ''}
              </div>
            </div>
          </div>
        )
      })}
      <div className="pt-3 text-center text-xs text-muted">
        Final: {homeTeam?.name} {match.homeScore} – {match.awayScore} {awayTeam?.name}
      </div>
    </div>
  )
}
