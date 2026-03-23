import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { useSessionStore, getCurrentSession } from '../store/sessionStore'
import Button from '../components/Button'
import TeamCard from '../components/TeamCard'
import BottomSheet from '../components/BottomSheet'

export default function TeamsPage() {
  const navigate = useNavigate()
  const session = useSessionStore(getCurrentSession)
  const { rerollTeams, movePlayer, renameTeam, confirmTeams } = useSessionStore()
  const [selectedPlayerId, setSelectedPlayerId] = useState<string | null>(null)
  const [hasMoved, setHasMoved] = useState(false)
  const [showRegeneratePrompt, setShowRegeneratePrompt] = useState(false)

  if (!session) { navigate('/'); return null }

  const hasSchedule = session.matches.length > 0
  const hasCompletedMatches = session.matches.some(m => m.status === 'completed')

  function handlePlayerClick(playerId: string) {
    setSelectedPlayerId(prev => prev === playerId ? null : playerId)
  }

  function handleTeamClick(teamId: string) {
    if (!selectedPlayerId) return
    const currentTeam = session!.teams.find(t => t.playerIds.includes(selectedPlayerId))
    if (currentTeam?.id === teamId) { setSelectedPlayerId(null); return }
    movePlayer(selectedPlayerId, teamId)
    setHasMoved(true)
    setSelectedPlayerId(null)
  }

  function handleReroll() {
    setSelectedPlayerId(null)
    rerollTeams()
  }

  // Pre-schedule: lock teams and generate schedule
  function handleConfirm() {
    confirmTeams()
    navigate('/session/schedule')
  }

  // Post-schedule: done editing
  function handleDone() {
    if (hasMoved && hasCompletedMatches) {
      setShowRegeneratePrompt(true)
    } else {
      navigate(-1)
    }
  }

  function handleRegenerate() {
    setShowRegeneratePrompt(false)
    confirmTeams()
    navigate('/session/schedule')
  }

  function handleKeepResults() {
    setShowRegeneratePrompt(false)
    setHasMoved(false)
    navigate(-1)
  }

  function handleCancelPrompt() {
    setShowRegeneratePrompt(false)
    setHasMoved(false) // reset so prompt doesn't re-appear if user taps Done again
  }

  return (
    <div className="py-4 flex flex-col gap-4">
      <div className="flex items-center justify-between">
        <h2 className="text-xl font-bold">Teams</h2>
        {!hasSchedule && (
          <Button variant="secondary" size="sm" onClick={handleReroll}>
            Reroll
          </Button>
        )}
      </div>

      {selectedPlayerId && (
        <div className="bg-primary/10 border border-primary rounded-xl px-4 py-2.5 text-sm text-primary font-medium">
          Tap a team to move{' '}
          <strong>{session.players.find(p => p.id === selectedPlayerId)?.name}</strong>
          {' '}· Tap elsewhere to cancel
        </div>
      )}

      <div
        className="flex flex-col gap-3"
        onClick={(e) => { if (e.target === e.currentTarget) setSelectedPlayerId(null) }}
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

      {hasSchedule ? (
        <Button fullWidth size="lg" onClick={handleDone}>
          Done
        </Button>
      ) : (
        <Button fullWidth size="lg" onClick={handleConfirm}>
          Lock Teams & View Schedule
        </Button>
      )}

      {/* Regenerate prompt */}
      <BottomSheet
        open={showRegeneratePrompt}
        onClose={handleCancelPrompt}
        title="Apply Team Changes"
      >
        <div className="flex flex-col gap-3">
          <p className="text-sm text-muted text-center">
            Some matches have already been played. How should player changes be applied?
          </p>
          <Button fullWidth variant="danger" onClick={handleRegenerate}>
            Regenerate Schedule
            <span className="block text-xs font-normal opacity-80">Clears all results and restarts</span>
          </Button>
          <Button fullWidth onClick={handleKeepResults}>
            Keep Results
            <span className="block text-xs font-normal opacity-80">Apply swap without changing scores</span>
          </Button>
          <Button fullWidth variant="ghost" onClick={handleCancelPrompt}>
            Cancel
          </Button>
        </div>
      </BottomSheet>
    </div>
  )
}
