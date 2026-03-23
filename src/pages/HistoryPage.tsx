import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { useHistoryStore } from '../store/historyStore'
import { useToastStore } from '../store/toastStore'
import { format, parseISO } from 'date-fns'
import type { HistoryEntry } from '../types'
import SwipeToDelete from '../components/SwipeToDelete'
import BottomSheet from '../components/BottomSheet'
import Button from '../components/Button'

export default function HistoryPage() {
  const navigate = useNavigate()
  const { entries, deleteEntry, addEntry } = useHistoryStore()
  const showToast = useToastStore(s => s.show)
  const [pendingDelete, setPendingDelete] = useState<HistoryEntry | null>(null)

  function confirmDelete() {
    if (!pendingDelete) return
    const entry = pendingDelete
    setPendingDelete(null)
    deleteEntry(entry.id)
    showToast('Session deleted', () => addEntry(entry))
  }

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
        <SwipeToDelete key={entry.id} onDelete={() => setPendingDelete(entry)}>
          <div className="w-full bg-surface border border-border rounded-2xl p-4">
            <button
              onClick={() => navigate(`/history/${entry.id}`)}
              className="w-full text-left flex items-center justify-between min-w-0"
            >
              <div className="min-w-0">
                <p className="font-semibold text-base">
                  {format(parseISO(entry.date), 'MMM d, yyyy')}
                </p>
                <p className="text-sm text-muted">
                  {entry.playerCount} players · {entry.teamCount} teams
                </p>
              </div>
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} className="w-5 h-5 text-muted shrink-0 ml-2">
                <polyline points="9 18 15 12 9 6" />
              </svg>
            </button>
          </div>
        </SwipeToDelete>
      ))}

      {/* Delete confirmation */}
      <BottomSheet
        open={pendingDelete !== null}
        onClose={() => setPendingDelete(null)}
        title="Delete session?"
      >
        <p className="text-sm text-muted mb-4">
          This will permanently delete the session from {pendingDelete ? format(parseISO(pendingDelete.date), 'MMM d, yyyy') : ''}. You can undo immediately after.
        </p>
        <div className="flex gap-2">
          <Button fullWidth variant="ghost" onClick={() => setPendingDelete(null)}>Cancel</Button>
          <Button fullWidth variant="danger" onClick={confirmDelete}>Delete</Button>
        </div>
      </BottomSheet>
    </div>
  )
}
