import { useNavigate } from 'react-router-dom'
import { useHistoryStore } from '../store/historyStore'
import { format, parseISO } from 'date-fns'

export default function HistoryPage() {
  const navigate = useNavigate()
  const { entries } = useHistoryStore()

  if (entries.length === 0) {
    return (
      <div className="py-12 text-center">
        <p className="text-muted">No past sessions yet.</p>
        <p className="text-sm text-muted mt-1">Complete a session to see it here.</p>
      </div>
    )
  }

  return (
    <div className="py-4 flex flex-col gap-3">
      <h2 className="text-xl font-bold">History</h2>
      {entries.map(entry => (
        <button
          key={entry.id}
          onClick={() => navigate(`/history/${entry.id}`)}
          className="w-full bg-surface border border-border rounded-2xl p-4 text-left flex items-center justify-between"
        >
          <div>
            <p className="font-semibold text-base">
              {format(parseISO(entry.date), 'MMM d, yyyy')}
            </p>
            <p className="text-sm text-muted">
              {entry.playerCount} players · {entry.teamCount} teams
            </p>
          </div>
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} className="w-5 h-5 text-muted">
            <polyline points="9 18 15 12 9 6" />
          </svg>
        </button>
      ))}
    </div>
  )
}
