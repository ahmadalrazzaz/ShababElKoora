import type { GoalEvent, Player } from '../types'

interface GoalLogItemProps {
  goal: GoalEvent
  players: Player[]
  teamName: string
}

function formatTime(seconds: number): string {
  const m = Math.floor(seconds / 60)
  const s = seconds % 60
  return `${m}:${String(s).padStart(2, '0')}`
}

export default function GoalLogItem({ goal, players, teamName }: GoalLogItemProps) {
  const scorer = players.find(p => p.id === goal.scorerId)
  const assister = players.find(p => p.id === goal.assisterId)

  return (
    <div className="flex items-start gap-3 py-2">
      <span className="text-primary font-bold text-sm tabular-nums w-10 shrink-0">
        {formatTime(goal.matchSecond)}'
      </span>
      <div className="flex-1">
        <span className="font-medium text-sm">
          {scorer ? scorer.name : 'Unknown'}{' '}
          <span className="text-muted font-normal">({teamName})</span>
        </span>
        {assister && (
          <div className="text-xs text-muted">Assist: {assister.name}</div>
        )}
      </div>
    </div>
  )
}
