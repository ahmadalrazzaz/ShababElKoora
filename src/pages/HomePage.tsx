// src/pages/HomePage.tsx
import { useNavigate } from 'react-router-dom'
import { useSessionStore } from '../store/sessionStore'
import { useToastStore } from '../store/toastStore'
import Button from '../components/Button'
import SessionCard from '../components/SessionCard'
import SwipeToDelete from '../components/SwipeToDelete'

export default function HomePage() {
  const navigate = useNavigate()
  const { sessions, selectSession, renameSession, deleteSession, restoreSession } = useSessionStore()
  const showToast = useToastStore(s => s.show)

  function handleSelect(sessionId: string) {
    selectSession(sessionId)
    const session = sessions.find(s => s.id === sessionId)!
    if (session.matches.length > 0) {
      navigate('/session/schedule')
    } else {
      navigate('/session/teams')
    }
  }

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

      {/* Session list */}
      {sessions.length > 0 && (
        <div className="flex flex-col gap-3">
          <h2 className="font-semibold text-sm text-muted uppercase tracking-wide">Active Sessions</h2>
          {sessions.map(session => (
            <SwipeToDelete
              key={session.id}
              onDelete={() => {
                deleteSession(session.id)
                showToast('Session deleted', () => restoreSession(session))
              }}
            >
              <SessionCard
                session={session}
                onSelect={() => handleSelect(session.id)}
                onRename={(name) => renameSession(session.id, name)}
              />
            </SwipeToDelete>
          ))}
        </div>
      )}

      {/* Start new session */}
      <Button fullWidth size="lg" onClick={() => navigate('/session/setup')}>
        Start New Session
      </Button>

      <Button fullWidth variant="ghost" onClick={() => navigate('/history')}>
        View History
      </Button>
    </div>
  )
}
