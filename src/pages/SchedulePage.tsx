import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { useSessionStore, getCurrentSession } from '../store/sessionStore'
import { useHistoryStore } from '../store/historyStore'
import Button from '../components/Button'
import MatchCard from '../components/MatchCard'
import BottomSheet from '../components/BottomSheet'
import MatchTimeline from '../components/MatchTimeline'

export default function SchedulePage() {
  const navigate = useNavigate()
  const session = useSessionStore(getCurrentSession)
  const { deleteSession, endSession } = useSessionStore()
  const { addEntry } = useHistoryStore()
  const [showEndMenu, setShowEndMenu] = useState(false)
  const [showEndPrompt, setShowEndPrompt] = useState(false)
  const [timelineMatch, setTimelineMatch] = useState<string | null>(null)

  const selectedMatch = session?.matches.find(m => m.id === timelineMatch)

  if (!session) { navigate('/'); return null }

  const allCompleted = session.matches.length > 0 &&
    session.matches.every(m => m.status === 'completed')

  function handlePlay(matchId: string) {
    useSessionStore.getState().startMatch(matchId)
    navigate(`/session/match/${matchId}`)
  }

  function handleEndCompleted() {
    const entry = endSession('completed')
    addEntry(entry)
    navigate(`/history/${entry.id}`)
  }

  function handleSaveIncomplete() {
    setShowEndPrompt(false)
    const entry = endSession('incomplete')
    addEntry(entry)
    navigate(`/history/${entry.id}`)
  }

  function handleDeleteSession() {
    setShowEndPrompt(false)
    deleteSession(session!.id)
    navigate('/')
  }

  return (
    <div className="py-4 flex flex-col gap-4">
      <div className="flex items-center justify-between">
        <h2 className="text-xl font-bold">Schedule</h2>
        <div className="flex items-center gap-2">
          <button
            onClick={() => navigate('/session/teams')}
            className="text-muted text-sm px-2 py-1 rounded-lg hover:text-text-primary transition-colors min-h-[36px]"
          >
            Edit Teams
          </button>
          <button
            onClick={() => setShowEndMenu(m => !m)}
            className="text-muted p-2 rounded-lg"
            aria-label="Session menu"
          >
            ···
          </button>
        </div>
      </div>

      {showEndMenu && (
        <>
          {/* Click-outside overlay */}
          <div className="fixed inset-0 z-10" onClick={() => setShowEndMenu(false)} aria-hidden="true" />
          <div className="relative z-20 bg-surface border border-border rounded-xl overflow-hidden">
            <button
              onClick={() => { setShowEndMenu(false); setShowEndPrompt(true) }}
              className="w-full text-left px-4 py-3 text-danger font-medium hover:bg-danger/5 transition-colors"
            >
              End Session Early
            </button>
          </div>
        </>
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
            onTap={match.status === 'completed' ? () => setTimelineMatch(match.id) : undefined}
          />
        ))}
      </div>

      {allCompleted && (
        <Button fullWidth size="lg" onClick={handleEndCompleted}>
          End Session & Save
        </Button>
      )}

      {/* End session early prompt */}
      <BottomSheet
        open={showEndPrompt}
        onClose={() => setShowEndPrompt(false)}
        title="End Session Early"
      >
        <div className="flex flex-col gap-3">
          <p className="text-sm text-muted text-center">
            What would you like to do with this session?
          </p>
          <Button fullWidth onClick={handleSaveIncomplete}>
            Save as Incomplete
          </Button>
          <Button fullWidth variant="danger" onClick={handleDeleteSession}>
            Delete Session
          </Button>
          <Button fullWidth variant="ghost" onClick={() => setShowEndPrompt(false)}>
            Cancel
          </Button>
        </div>
      </BottomSheet>

      {/* Match timeline */}
      <BottomSheet
        open={!!timelineMatch && !!selectedMatch}
        onClose={() => setTimelineMatch(null)}
        title="Match Timeline"
      >
        {selectedMatch && (
          <MatchTimeline
            match={selectedMatch}
            teams={session.teams}
            players={session.players}
          />
        )}
      </BottomSheet>
    </div>
  )
}
