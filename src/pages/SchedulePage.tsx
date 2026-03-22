import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { useSessionStore } from '../store/sessionStore'
import { useHistoryStore } from '../store/historyStore'
import Button from '../components/Button'
import MatchCard from '../components/MatchCard'

export default function SchedulePage() {
  const navigate = useNavigate()
  const { session, startMatch, endSession } = useSessionStore()
  const { addEntry } = useHistoryStore()
  const [showEndMenu, setShowEndMenu] = useState(false)

  if (!session) {
    navigate('/')
    return null
  }

  const allCompleted = session.matches.every(m => m.status === 'completed')

  function handlePlay(matchId: string) {
    startMatch(matchId)
    navigate(`/session/match/${matchId}`)
  }

  function handleEndSession() {
    const entry = endSession()
    addEntry(entry)
    navigate(`/history/${entry.id}`)
  }

  return (
    <div className="py-4 flex flex-col gap-4">
      <div className="flex items-center justify-between">
        <h2 className="text-xl font-bold">Schedule</h2>
        <button
          onClick={() => setShowEndMenu(m => !m)}
          className="text-muted p-2 rounded-lg"
          aria-label="Session menu"
        >
          ···
        </button>
      </div>

      {showEndMenu && (
        <div className="bg-surface border border-border rounded-xl overflow-hidden">
          <button
            onClick={() => { setShowEndMenu(false); handleEndSession() }}
            className="w-full text-left px-4 py-3 text-danger font-medium hover:bg-danger/5 transition-colors"
          >
            End Session Early
          </button>
        </div>
      )}

      <div className="flex flex-col gap-2">
        {session.matches.map((match, idx) => (
          <MatchCard
            key={match.id}
            match={match}
            teams={session.teams}
            matchNumber={idx + 1}
            onPlay={
              match.status === 'pending' || match.status === 'active'
                ? () => handlePlay(match.id)
                : undefined
            }
          />
        ))}
      </div>

      {allCompleted && (
        <Button fullWidth size="lg" onClick={handleEndSession}>
          End Session & Save
        </Button>
      )}
    </div>
  )
}
