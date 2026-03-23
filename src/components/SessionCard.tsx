// src/components/SessionCard.tsx
import { useState } from 'react'
import type { Session } from '../types'

interface SessionCardProps {
  session: Session
  onSelect: () => void
  onRename: (name: string) => void
}

export default function SessionCard({ session, onSelect, onRename }: SessionCardProps) {
  const [editing, setEditing] = useState(false)
  const [nameInput, setNameInput] = useState(session.name)

  const completedCount = session.matches.filter(m => m.status === 'completed').length
  const totalCount = session.matches.length
  const hasSchedule = totalCount > 0

  function handleRename() {
    const trimmed = nameInput.trim()
    if (trimmed && trimmed !== session.name) onRename(trimmed)
    setEditing(false)
  }

  return (
    <div className="bg-surface border border-border rounded-2xl p-4 flex flex-col gap-3">
      <div className="flex items-start justify-between gap-2">
        {editing ? (
          <input
            autoFocus
            value={nameInput}
            onChange={e => setNameInput(e.target.value)}
            onBlur={handleRename}
            onKeyDown={e => { if (e.key === 'Enter') handleRename() }}
            className="flex-1 bg-bg border border-primary rounded-lg px-2 py-1 text-base font-semibold outline-none"
          />
        ) : (
          <button
            onClick={() => setEditing(true)}
            className="flex-1 text-left font-semibold text-base"
            aria-label={`Rename session ${session.name}`}
          >
            {session.name}
          </button>
        )}
      </div>
      <div className="text-sm text-muted">
        {session.date} · {session.players.length} players · {session.teamCount} teams
        {hasSchedule && ` · ${completedCount}/${totalCount} matches`}
      </div>
      <button
        onClick={onSelect}
        className="w-full bg-primary text-white font-semibold py-2.5 rounded-xl min-h-[44px] transition-opacity active:opacity-80"
      >
        {hasSchedule ? 'Continue' : 'Set Up Teams'}
      </button>
    </div>
  )
}
