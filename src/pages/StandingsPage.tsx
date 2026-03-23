import { useNavigate } from 'react-router-dom'
import { useSessionStore, getCurrentSession } from '../store/sessionStore'
import StandingsTable from '../components/StandingsTable'

export default function StandingsPage() {
  const navigate = useNavigate()
  const session = useSessionStore(getCurrentSession)

  if (!session) {
    navigate('/')
    return null
  }

  return (
    <div className="py-4 flex flex-col gap-4">
      <h2 className="text-xl font-bold">Standings</h2>
      <StandingsTable standings={session.standings} teams={session.teams} />
      <p className="text-xs text-muted text-center">
        Win = 3pts · Draw = 1pt · Loss = 0pts
      </p>
    </div>
  )
}
