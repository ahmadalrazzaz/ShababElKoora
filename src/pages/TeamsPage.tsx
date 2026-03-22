import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { useSessionStore } from '../store/sessionStore'
import Button from '../components/Button'
import TeamCard from '../components/TeamCard'

export default function TeamsPage() {
  const navigate = useNavigate()
  const { session, rerollTeams, movePlayer, renameTeam, confirmTeams } = useSessionStore()
  const [selectedPlayerId, setSelectedPlayerId] = useState<string | null>(null)

  if (!session) {
    navigate('/')
    return null
  }

  function handlePlayerClick(playerId: string) {
    setSelectedPlayerId(prev => prev === playerId ? null : playerId)
  }

  function handleTeamClick(teamId: string) {
    if (!selectedPlayerId) return
    const currentTeam = session!.teams.find(t => t.playerIds.includes(selectedPlayerId))
    if (currentTeam?.id === teamId) {
      setSelectedPlayerId(null)
      return
    }
    movePlayer(selectedPlayerId, teamId)
    setSelectedPlayerId(null)
  }

  function handleReroll() {
    setSelectedPlayerId(null)
    rerollTeams()
  }

  function handleConfirm() {
    confirmTeams()
    navigate('/session/schedule')
  }

  return (
    <div className="py-4 flex flex-col gap-4">
      <div className="flex items-center justify-between">
        <h2 className="text-xl font-bold">Teams</h2>
        <Button variant="secondary" size="sm" onClick={handleReroll}>
          Reroll
        </Button>
      </div>

      {selectedPlayerId && (
        <div className="bg-primary/10 border border-primary rounded-xl px-4 py-2.5 text-sm text-primary font-medium">
          Tap a team to move{' '}
          <strong>
            {session.players.find(p => p.id === selectedPlayerId)?.name}
          </strong>{' '}
          · Tap elsewhere to cancel
        </div>
      )}

      <div
        className="flex flex-col gap-3"
        onClick={(e) => {
          if (e.target === e.currentTarget) setSelectedPlayerId(null)
        }}
      >
        {session.teams.map(team => {
          const selectedPlayerCurrentTeamId = selectedPlayerId
            ? session.teams.find(t => t.playerIds.includes(selectedPlayerId))?.id
            : null
          const isDropTarget = !!selectedPlayerId && selectedPlayerCurrentTeamId !== team.id
          return (
            <TeamCard
              key={team.id}
              team={team}
              players={session.players}
              selectedPlayerId={selectedPlayerId}
              onPlayerClick={handlePlayerClick}
              onTeamClick={selectedPlayerId ? () => handleTeamClick(team.id) : undefined}
              isDropTarget={isDropTarget}
              onRename={(name) => renameTeam(team.id, name)}
            />
          )
        })}
      </div>

      <Button fullWidth size="lg" onClick={handleConfirm}>
        Lock Teams & View Schedule
      </Button>
    </div>
  )
}
