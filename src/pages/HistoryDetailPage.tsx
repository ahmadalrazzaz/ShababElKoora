import { useParams, useNavigate } from 'react-router-dom'
import { useHistoryStore } from '../store/historyStore'
import { format, parseISO } from 'date-fns'
import StandingsTable from '../components/StandingsTable'
import MatchCard from '../components/MatchCard'

export default function HistoryDetailPage() {
  const { id } = useParams<{ id: string }>()
  const navigate = useNavigate()
  const { entries, deleteEntry } = useHistoryStore()
  const entry = entries.find(e => e.id === id)

  if (!entry) {
    navigate('/history')
    return null
  }

  const { snapshot } = entry

  return (
    <div className="py-4 flex flex-col gap-6">
      {/* Header */}
      <div className="flex items-start justify-between gap-2">
        <div>
          <h2 className="text-xl font-bold">
            {format(parseISO(entry.date), 'MMMM d, yyyy')}
          </h2>
          <p className="text-muted text-sm mt-1">
            {entry.playerCount} players · {entry.teamCount} teams ·{' '}
            {snapshot.matches.length} matches
          </p>
        </div>
        <button
          onClick={() => { deleteEntry(entry.id); navigate('/history') }}
          className="text-muted hover:text-danger transition-colors p-1 shrink-0 min-h-[44px] min-w-[44px] flex items-center justify-center text-xl"
          aria-label="Delete session"
        >
          ×
        </button>
      </div>

      {/* Standings */}
      <section>
        <h3 className="font-semibold text-base mb-3">Final Standings</h3>
        <StandingsTable standings={snapshot.standings} teams={snapshot.teams} />
      </section>

      {/* Matches */}
      <section>
        <h3 className="font-semibold text-base mb-3">Matches</h3>
        <div className="flex flex-col gap-2">
          {snapshot.matches.map((match, idx) => (
            <MatchCard
              key={match.id}
              match={match}
              teams={snapshot.teams}
              matchNumber={idx + 1}
            />
          ))}
        </div>
      </section>

      {/* Teams */}
      <section>
        <h3 className="font-semibold text-base mb-3">Teams</h3>
        <div className="flex flex-col gap-3">
          {snapshot.teams.map(team => (
            <div key={team.id} className="bg-surface border border-border rounded-xl p-4">
              <p className="font-semibold mb-2">{team.name}</p>
              <div className="flex flex-wrap gap-2">
                {snapshot.players
                  .filter(p => team.playerIds.includes(p.id))
                  .map(p => (
                    <span
                      key={p.id}
                      className="text-sm bg-bg border border-border rounded-full px-3 py-1"
                    >
                      {p.name}
                    </span>
                  ))}
              </div>
            </div>
          ))}
        </div>
      </section>
    </div>
  )
}
