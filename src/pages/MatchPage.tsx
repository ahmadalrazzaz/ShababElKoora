import { useState, useEffect, useRef } from 'react'
import { useParams, useNavigate } from 'react-router-dom'
import { useSessionStore, getCurrentSession } from '../store/sessionStore'
import TimerDisplay from '../components/TimerDisplay'
import ScoreControl from '../components/ScoreControl'
import BottomSheet from '../components/BottomSheet'
import GoalLogItem from '../components/GoalLogItem'
import Button from '../components/Button'
import PlayerChip from '../components/PlayerChip'

export default function MatchPage() {
  const { matchId } = useParams<{ matchId: string }>()
  const navigate = useNavigate()
  const session = useSessionStore(getCurrentSession)
  const {
    timerStatus,
    timerStartedAt,
    pauseTimer,
    resumeTimer,
    logGoal,
    removeLastGoal,
    endMatch,
    setOvertime,
  } = useSessionStore()

  const match = session?.matches.find(m => m.id === matchId)
  const [liveElapsed, setLiveElapsed] = useState(match?.elapsedSeconds ?? 0)
  const [goalSheet, setGoalSheet] = useState<{ teamId: string } | null>(null)
  const [scorerId, setScorerId] = useState<string | undefined>()
  const [assisterId, setAssisterId] = useState<string | undefined>()
  const overtimeFiredRef = useRef(false)
  const [showEndConfirm, setShowEndConfirm] = useState(false)

  useEffect(() => {
    if (!match) return
    overtimeFiredRef.current = match.status === 'overtime' || match.status === 'completed'
  }, [matchId]) // Only reset on matchId change

  useEffect(() => {
    if (!match || timerStatus !== 'running' || !timerStartedAt) {
      setLiveElapsed(match?.elapsedSeconds ?? 0)
      return
    }

    const tick = () => {
      const elapsed = (match.elapsedSeconds) + Math.floor((Date.now() - timerStartedAt) / 1000)
      setLiveElapsed(elapsed)

      // Trigger overtime if just crossed the threshold
      const durationSeconds = match.durationMinutes * 60
      if (elapsed >= durationSeconds && !overtimeFiredRef.current) {
        overtimeFiredRef.current = true
        setOvertime(match.id)
      }
    }

    tick() // Immediate tick
    const interval = setInterval(tick, 500)
    return () => clearInterval(interval)
  }, [timerStatus, timerStartedAt, match?.elapsedSeconds, match?.durationMinutes])

  if (!session || !match) {
    navigate('/session/schedule')
    return null
  }

  const homeTeam = session.teams.find(t => t.id === match.homeTeamId)!
  const awayTeam = session.teams.find(t => t.id === match.awayTeamId)!
  const durationSeconds = match.durationMinutes * 60
  const isRunning = timerStatus === 'running'
  const isPaused = timerStatus === 'paused'
  const isIdle = timerStatus === 'idle'

  const goalTeam = goalSheet
    ? session.teams.find(t => t.id === goalSheet.teamId)
    : null
  const goalTeamPlayers = goalTeam
    ? session.players.filter(p => goalTeam.playerIds.includes(p.id))
    : []

  function handleGoalPress(teamId: string) {
    setScorerId(undefined)
    setAssisterId(undefined)
    setGoalSheet({ teamId })
  }

  function handleConfirmGoal() {
    if (!goalSheet) return
    logGoal(goalSheet.teamId, scorerId, assisterId, liveElapsed)
    setGoalSheet(null)
    setScorerId(undefined)
    setAssisterId(undefined)
  }

  function handleEndMatch() {
    endMatch()
    navigate('/session/schedule')
  }

  return (
    <div className="py-4 flex flex-col gap-6">
      {/* Teams header */}
      <div className="text-center text-sm text-muted font-medium">
        {homeTeam.name} vs {awayTeam.name}
      </div>

      {/* Score controls */}
      <div className="flex items-start gap-4">
        <ScoreControl
          teamName={homeTeam.name}
          score={match.homeScore}
          onIncrement={() => handleGoalPress(homeTeam.id)}
          onDecrement={() => removeLastGoal(homeTeam.id)}
          align="left"
        />
        <div className="flex flex-col items-center pt-10 shrink-0">
          <span className="text-2xl font-bold text-muted">–</span>
        </div>
        <ScoreControl
          teamName={awayTeam.name}
          score={match.awayScore}
          onIncrement={() => handleGoalPress(awayTeam.id)}
          onDecrement={() => removeLastGoal(awayTeam.id)}
          align="right"
        />
      </div>

      {/* Timer */}
      <div className="flex flex-col items-center gap-4">
        <TimerDisplay
          totalSeconds={liveElapsed}
          durationSeconds={durationSeconds}
          status={timerStatus}
        />
        <div className="flex gap-3">
          {(isIdle || isPaused) && (
            <Button onClick={resumeTimer} size="lg">
              {liveElapsed === 0 ? 'Start Match' : 'Resume'}
            </Button>
          )}
          {isRunning && (
            <Button onClick={pauseTimer} variant="secondary" size="lg">Pause</Button>
          )}
          <Button
            onClick={() => setShowEndConfirm(true)}
            variant="danger"
            size="lg"
          >
            End Match
          </Button>
        </div>
      </div>

      {/* Goal log */}
      {match.goals.length > 0 && (
        <div className="bg-surface border border-border rounded-2xl px-4 divide-y divide-border">
          {[...match.goals].reverse().map(goal => {
            const team = session.teams.find(t => t.id === goal.teamId)
            return (
              <GoalLogItem
                key={goal.id}
                goal={goal}
                players={session.players}
                teamName={team?.name ?? ''}
              />
            )
          })}
        </div>
      )}

      {/* End match confirmation */}
      <BottomSheet
        open={showEndConfirm}
        onClose={() => setShowEndConfirm(false)}
        title="End Match?"
      >
        <div className="flex flex-col gap-3">
          <p className="text-sm text-muted text-center">
            Are you sure you want to end this match?
          </p>
          <Button fullWidth variant="danger" onClick={handleEndMatch}>
            Yes, End Match
          </Button>
          <Button fullWidth variant="ghost" onClick={() => setShowEndConfirm(false)}>
            Cancel
          </Button>
        </div>
      </BottomSheet>

      {/* Goal attribution sheet */}
      <BottomSheet
        open={!!goalSheet}
        onClose={() => setGoalSheet(null)}
        title="Who scored?"
      >
        <div className="flex flex-col gap-4">
          <div>
            <p className="text-sm text-muted mb-2">Scorer (optional)</p>
            <div className="flex flex-wrap gap-2">
              {goalTeamPlayers.map(p => (
                <PlayerChip
                  key={p.id}
                  name={p.name}
                  selected={scorerId === p.id}
                  onClick={() => setScorerId(prev => prev === p.id ? undefined : p.id)}
                />
              ))}
            </div>
          </div>
          {scorerId && (
            <div>
              <p className="text-sm text-muted mb-2">Assist (optional)</p>
              <div className="flex flex-wrap gap-2">
                {goalTeamPlayers
                  .filter(p => p.id !== scorerId)
                  .map(p => (
                    <PlayerChip
                      key={p.id}
                      name={p.name}
                      selected={assisterId === p.id}
                      onClick={() => setAssisterId(prev => prev === p.id ? undefined : p.id)}
                    />
                  ))}
              </div>
            </div>
          )}
          <div className="flex gap-2 pt-2">
            <Button fullWidth variant="secondary" onClick={() => setGoalSheet(null)}>
              Skip
            </Button>
            <Button fullWidth onClick={handleConfirmGoal}>
              Confirm
            </Button>
          </div>
        </div>
      </BottomSheet>
    </div>
  )
}
