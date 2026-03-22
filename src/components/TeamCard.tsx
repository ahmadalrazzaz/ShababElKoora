import type { Team, Player } from '../types'
import PlayerChip from './PlayerChip'

interface TeamCardProps {
  team: Team
  players: Player[]
  selectedPlayerId?: string | null
  onPlayerClick?: (playerId: string) => void
  onTeamClick?: () => void
  isDropTarget?: boolean
  onRename?: (name: string) => void
}

export default function TeamCard({
  team,
  players,
  selectedPlayerId,
  onPlayerClick,
  onTeamClick,
  isDropTarget,
  onRename,
}: TeamCardProps) {
  const teamPlayers = players.filter(p => team.playerIds.includes(p.id))

  return (
    <div
      onClick={onTeamClick}
      className={[
        'rounded-2xl border p-4 transition-colors',
        isDropTarget
          ? 'border-primary bg-primary/10'
          : 'border-border bg-surface',
        onTeamClick ? 'cursor-pointer' : '',
      ].join(' ')}
    >
      {onRename ? (
        <input
          className="font-semibold text-base bg-transparent border-b border-transparent focus:border-primary outline-none w-full mb-3"
          defaultValue={team.name}
          onBlur={(e) => onRename(e.target.value.trim() || team.name)}
          aria-label="Team name"
        />
      ) : (
        <h3 className="font-semibold text-base mb-3">{team.name}</h3>
      )}
      <div className="flex flex-wrap gap-2">
        {teamPlayers.map(player => (
          <PlayerChip
            key={player.id}
            name={player.name}
            selected={selectedPlayerId === player.id}
            onClick={onPlayerClick ? () => onPlayerClick(player.id) : undefined}
          />
        ))}
      </div>
    </div>
  )
}
