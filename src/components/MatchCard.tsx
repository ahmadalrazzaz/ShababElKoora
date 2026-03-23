import type { Match, Team } from '../types'

interface MatchCardProps {
  match: Match
  teams: Team[]
  matchNumber: number
  onPlay?: () => void
  onTap?: () => void  // called when tapping a completed match
}

const statusLabel: Record<Match['status'], string> = {
  pending: 'Upcoming',
  active: 'Live',
  overtime: 'Overtime',
  completed: 'Final',
}

const statusColor: Record<Match['status'], string> = {
  pending: 'text-muted',
  active: 'text-primary',
  overtime: 'text-yellow-500',
  completed: 'text-muted',
}

export default function MatchCard({ match, teams, matchNumber, onPlay, onTap }: MatchCardProps) {
  const home = teams.find(t => t.id === match.homeTeamId)
  const away = teams.find(t => t.id === match.awayTeamId)

  return (
    <div
      className={[
        "bg-surface border border-border rounded-2xl p-4 flex items-center gap-3",
        match.status === 'completed' && onTap ? 'cursor-pointer active:bg-surface/80' : '',
      ].join(' ')}
      onClick={match.status === 'completed' ? onTap : undefined}
    >
      <span className="text-muted text-sm w-8 shrink-0">#{matchNumber}</span>
      <div className="flex-1 flex items-center justify-between gap-2">
        <span className="font-medium text-sm flex-1 truncate">{home?.name}</span>
        <div className="text-center shrink-0">
          {match.status === 'completed' || match.status === 'active' || match.status === 'overtime' ? (
            <span className="font-bold text-lg tabular-nums">
              {match.homeScore} – {match.awayScore}
            </span>
          ) : (
            <span className="text-muted text-sm">vs</span>
          )}
          <div className={`text-xs ${statusColor[match.status]}`}>
            {statusLabel[match.status]}
          </div>
        </div>
        <span className="font-medium text-sm flex-1 text-right truncate">{away?.name}</span>
      </div>
      {onPlay && match.status === 'pending' && (
        <button
          onClick={onPlay}
          className="shrink-0 bg-primary text-white text-sm font-semibold px-3 py-1.5 rounded-lg min-h-[36px]"
        >
          Play
        </button>
      )}
      {match.status === 'active' && onPlay && (
        <button
          onClick={onPlay}
          className="shrink-0 bg-yellow-500 text-white text-sm font-semibold px-3 py-1.5 rounded-lg min-h-[36px]"
        >
          Resume
        </button>
      )}
    </div>
  )
}
