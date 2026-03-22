import { useNavigate } from 'react-router-dom'
import { useSessionStore } from '../store/sessionStore'
import Button from '../components/Button'

export default function HomePage() {
  const navigate = useNavigate()
  const { session, activeMatchId } = useSessionStore()

  const completedCount = session?.matches.filter(m => m.status === 'completed').length ?? 0
  const totalCount = session?.matches.length ?? 0

  return (
    <div className="py-6 flex flex-col gap-6">
      {/* Brand */}
      <div className="text-center">
        <div className="w-16 h-16 bg-primary/10 rounded-full flex items-center justify-center mx-auto mb-3">
          <span className="text-3xl">⚽</span>
        </div>
        <h1 className="text-2xl font-bold">Shabab El Koora</h1>
        <p className="text-muted text-sm mt-1">Weekly match manager</p>
      </div>

      {/* Active session card */}
      {session && (
        <div className="bg-surface border border-primary/40 rounded-2xl p-4 flex flex-col gap-3">
          <div className="flex items-center justify-between">
            <h2 className="font-semibold">Session in Progress</h2>
            <span className="text-xs text-muted">{session.date}</span>
          </div>
          <div className="text-sm text-muted">
            {session.players.length} players · {session.teamCount} teams ·{' '}
            {completedCount}/{totalCount} matches done
          </div>
          <div className="flex gap-2">
            <Button
              fullWidth
              onClick={() => navigate('/session/schedule')}
            >
              Continue Session
            </Button>
            {activeMatchId && (
              <Button
                variant="secondary"
                onClick={() => navigate(`/session/match/${activeMatchId}`)}
              >
                Live Match
              </Button>
            )}
          </div>
        </div>
      )}

      {/* Start new session */}
      <Button
        fullWidth
        size="lg"
        variant={session ? 'secondary' : 'primary'}
        onClick={() => navigate('/session/setup')}
      >
        {session ? 'Start New Session' : 'Start Session'}
      </Button>

      <Button
        fullWidth
        variant="ghost"
        onClick={() => navigate('/history')}
      >
        View History
      </Button>
    </div>
  )
}
