import { NavLink, useNavigate } from 'react-router-dom'
import { useSessionStore } from '../store/sessionStore'

function ScheduleIcon() {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} className="w-6 h-6">
      <rect x="3" y="4" width="18" height="18" rx="2" />
      <line x1="16" y1="2" x2="16" y2="6" />
      <line x1="8" y1="2" x2="8" y2="6" />
      <line x1="3" y1="10" x2="21" y2="10" />
    </svg>
  )
}

function MatchIcon() {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} className="w-6 h-6">
      <circle cx="12" cy="12" r="10" />
      <path d="M12 2a15.3 15.3 0 0 1 4 10 15.3 15.3 0 0 1-4 10 15.3 15.3 0 0 1-4-10 15.3 15.3 0 0 1 4-10z" />
      <line x1="2" y1="12" x2="22" y2="12" />
    </svg>
  )
}

function StandingsIcon() {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} className="w-6 h-6">
      <line x1="18" y1="20" x2="18" y2="10" />
      <line x1="12" y1="20" x2="12" y2="4" />
      <line x1="6" y1="20" x2="6" y2="14" />
    </svg>
  )
}

function HomeIcon() {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} className="w-6 h-6">
      <path d="M3 9l9-7 9 7v11a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z" />
      <polyline points="9 22 9 12 15 12 15 22" />
    </svg>
  )
}

function HistoryIcon() {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} className="w-6 h-6">
      <polyline points="12 8 12 12 14 14" />
      <path d="M3.05 11a9 9 0 1 1 .5 4m-.5 5v-5h5" />
    </svg>
  )
}

const activeClass = 'text-primary'
const inactiveClass = 'text-muted'

export default function BottomNav() {
  const { session, activeMatchId } = useSessionStore()
  const navigate = useNavigate()

  if (session) {
    const currentMatch =
      session.matches.find(m => m.id === activeMatchId) ??
      session.matches.find(m => m.status === 'active' || m.status === 'overtime')
    const matchDisabled = !currentMatch

    return (
      <nav className="fixed bottom-0 left-0 right-0 bg-surface border-t border-border z-40">
        <div className="flex justify-around items-center h-16 max-w-lg mx-auto">
          <NavLink
            to="/session/schedule"
            className={({ isActive }) =>
              `flex flex-col items-center gap-0.5 text-xs font-medium ${isActive ? activeClass : inactiveClass}`
            }
          >
            <ScheduleIcon />
            Schedule
          </NavLink>

          <button
            onClick={() => currentMatch && navigate(`/session/match/${currentMatch.id}`)}
            disabled={matchDisabled}
            className={`flex flex-col items-center gap-0.5 text-xs font-medium ${matchDisabled ? 'text-muted/40' : inactiveClass}`}
            aria-label="Current match"
          >
            <MatchIcon />
            Match
          </button>

          <NavLink
            to="/session/standings"
            className={({ isActive }) =>
              `flex flex-col items-center gap-0.5 text-xs font-medium ${isActive ? activeClass : inactiveClass}`
            }
          >
            <StandingsIcon />
            Standings
          </NavLink>
        </div>
      </nav>
    )
  }

  return (
    <nav className="fixed bottom-0 left-0 right-0 bg-surface border-t border-border z-40">
      <div className="flex justify-around items-center h-16 max-w-lg mx-auto">
        <NavLink
          to="/"
          end
          className={({ isActive }) =>
            `flex flex-col items-center gap-0.5 text-xs font-medium ${isActive ? activeClass : inactiveClass}`
          }
        >
          <HomeIcon />
          Home
        </NavLink>
        <NavLink
          to="/history"
          className={({ isActive }) =>
            `flex flex-col items-center gap-0.5 text-xs font-medium ${isActive ? activeClass : inactiveClass}`
          }
        >
          <HistoryIcon />
          History
        </NavLink>
      </div>
    </nav>
  )
}
