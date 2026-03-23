import { useState, useRef } from 'react'
import { usePlayerStore } from '../store/playerStore'
import { useHistoryStore } from '../store/historyStore'
import { computePlayerStats } from '../utils/computePlayerStats'
import { compressPhoto } from '../utils/compressPhoto'
import { generateId } from '../utils/id'
import type { HistoryEntry } from '../types'
import PlayerAvatar from '../components/PlayerAvatar'
import Button from '../components/Button'
import BottomSheet from '../components/BottomSheet'

function GoalsChart({ playerId, entries }: { playerId: string; entries: HistoryEntry[] }) {
  const points = entries
    .slice()
    .reverse()
    .map(entry => {
      const team = entry.snapshot.teams.find(t => t.playerIds.includes(playerId))
      if (!team) return null
      const goals = entry.snapshot.matches
        .flatMap(m => m.goals)
        .filter(g => g.scorerId === playerId).length
      return { date: entry.date, goals }
    })
    .filter((p): p is { date: string; goals: number } => p !== null)
    .slice(-8)

  if (points.length < 2) return null

  const max = Math.max(...points.map(p => p.goals), 1)

  return (
    <div className="flex items-end gap-1 mt-2 h-8">
      {points.map((p, i) => (
        <div key={i} className="flex-1 flex flex-col items-center justify-end h-full">
          <div
            className="w-full rounded-sm bg-primary/60 min-h-[2px]"
            style={{ height: `${Math.max((p.goals / max) * 100, p.goals === 0 ? 8 : 15)}%` }}
            title={`${p.date}: ${p.goals}G`}
          />
        </div>
      ))}
    </div>
  )
}

export default function PlayersPage() {
  const { profiles, addProfile, updateProfile, deleteProfile } = usePlayerStore()
  const { entries } = useHistoryStore()
  const [showAddSheet, setShowAddSheet] = useState(false)
  const [editingId, setEditingId] = useState<string | null>(null)
  const [nameInput, setNameInput] = useState('')
  const [photoPreview, setPhotoPreview] = useState<string | undefined>()
  const [uploading, setUploading] = useState(false)
  const fileRef = useRef<HTMLInputElement>(null)

  function resetForm() {
    setNameInput('')
    setPhotoPreview(undefined)
    setUploading(false)
  }

  function openAdd() {
    resetForm()
    setEditingId(null)
    setShowAddSheet(true)
  }

  function openEdit(id: string) {
    const profile = profiles.find(p => p.id === id)
    if (!profile) return
    setNameInput(profile.name)
    setPhotoPreview(profile.photo)
    setEditingId(id)
    setShowAddSheet(true)
  }

  async function handlePhotoChange(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0]
    if (!file) return
    setUploading(true)
    try {
      const dataUrl = await compressPhoto(file)
      setPhotoPreview(dataUrl)
    } catch {
      // ignore compression errors
    } finally {
      setUploading(false)
    }
  }

  function handleSave() {
    const name = nameInput.trim()
    if (!name) return
    if (editingId) {
      updateProfile(editingId, { name, photo: photoPreview })
    } else {
      addProfile({ id: generateId(), name, photo: photoPreview })
    }
    setShowAddSheet(false)
    resetForm()
  }

  return (
    <div className="py-4 flex flex-col gap-4">
      <div className="flex items-center justify-between">
        <h2 className="text-xl font-bold">Players</h2>
        <Button size="sm" onClick={openAdd}>+ Add</Button>
      </div>

      {profiles.length === 0 && (
        <div className="text-center text-muted py-12">
          <p className="text-lg mb-2">No players yet</p>
          <p className="text-sm">Add players to track their stats across sessions.</p>
        </div>
      )}

      <div className="flex flex-col gap-3">
        {profiles.map(profile => {
          const stats = computePlayerStats(profile.id, entries)
          return (
            <div
              key={profile.id}
              className="bg-surface border border-border rounded-2xl p-4 flex items-center gap-3"
            >
              <PlayerAvatar name={profile.name} photo={profile.photo} size={44} />
              <div className="flex-1 min-w-0">
                <div className="font-semibold truncate">{profile.name}</div>
                {stats.matchesPlayed > 0 ? (
                  <>
                    <div className="text-xs text-muted mt-0.5">
                      {`${stats.goals}G · ${stats.assists}A · ${stats.matchesPlayed}MP · ${stats.wins}W/${stats.draws}D/${stats.losses}L · ${Math.round(stats.wins / stats.matchesPlayed * 100)}% WR`}
                    </div>
                    <GoalsChart playerId={profile.id} entries={entries} />
                  </>
                ) : (
                  <div className="text-xs text-muted mt-0.5">No matches played yet</div>
                )}
              </div>
              <div className="flex gap-2 shrink-0">
                <button
                  onClick={() => openEdit(profile.id)}
                  className="text-muted text-sm px-2 py-1 rounded-lg hover:text-text-primary transition-colors min-h-[36px]"
                >
                  Edit
                </button>
                <button
                  onClick={() => deleteProfile(profile.id)}
                  className="text-danger text-sm px-2 py-1 rounded-lg hover:bg-danger/10 transition-colors min-h-[36px]"
                >
                  ×
                </button>
              </div>
            </div>
          )
        })}
      </div>

      {/* Add / Edit player sheet */}
      <BottomSheet
        open={showAddSheet}
        onClose={() => { setShowAddSheet(false); resetForm() }}
        title={editingId ? 'Edit Player' : 'Add Player'}
      >
        <div className="flex flex-col gap-4">
          {/* Photo */}
          <div className="flex items-center gap-3">
            <PlayerAvatar name={nameInput || 'P'} photo={photoPreview} size={56} />
            <div className="flex flex-col gap-1">
              <button
                onClick={() => fileRef.current?.click()}
                disabled={uploading}
                className="text-sm text-primary font-medium disabled:opacity-50"
              >
                {uploading ? 'Compressing…' : photoPreview ? 'Change photo' : 'Add photo'}
              </button>
              {photoPreview && (
                <button
                  onClick={() => setPhotoPreview(undefined)}
                  className="text-sm text-muted"
                >
                  Remove photo
                </button>
              )}
            </div>
            <input
              ref={fileRef}
              type="file"
              accept="image/*"
              className="hidden"
              onChange={handlePhotoChange}
            />
          </div>

          {/* Name */}
          <div>
            <label className="text-sm text-muted block mb-1">Name</label>
            <input
              autoFocus
              value={nameInput}
              onChange={e => setNameInput(e.target.value)}
              onKeyDown={e => e.key === 'Enter' && handleSave()}
              placeholder="Player name"
              className="w-full bg-bg border border-border rounded-xl px-4 py-2.5 text-base outline-none focus:border-primary min-h-[44px]"
            />
          </div>

          <div className="flex gap-2">
            <Button fullWidth variant="ghost" onClick={() => { setShowAddSheet(false); resetForm() }}>
              Cancel
            </Button>
            <Button fullWidth onClick={handleSave} disabled={!nameInput.trim()}>
              {editingId ? 'Save' : 'Add Player'}
            </Button>
          </div>
        </div>
      </BottomSheet>
    </div>
  )
}
