import { useState, useRef } from 'react'
import { useNavigate } from 'react-router-dom'
import { useSessionStore } from '../store/sessionStore'
import { usePlayerStore } from '../store/playerStore'
import { generateId } from '../utils/id'
import Button from '../components/Button'
import PlayerChip from '../components/PlayerChip'
import PlayerAvatar from '../components/PlayerAvatar'
import type { Player } from '../types'

export default function SetupPage() {
  const navigate = useNavigate()
  const { createSession } = useSessionStore()
  const { profiles } = usePlayerStore()
  const inputRef = useRef<HTMLInputElement>(null)

  const [players, setPlayers] = useState<Player[]>([])
  const [inputValue, setInputValue] = useState('')
  const [teamCount, setTeamCount] = useState(2)
  const [schedulingMode, setSchedulingMode] = useState<'matchCount' | 'duration'>('matchCount')
  const [matchCount, setMatchCount] = useState(10)
  const [totalMinutes, setTotalMinutes] = useState(90)
  const [minutesPerMatch, setMinutesPerMatch] = useState(10)
  const [errors, setErrors] = useState<Record<string, string>>({})

  const derivedMatchCount = schedulingMode === 'duration'
    ? Math.max(1, Math.floor(totalMinutes / minutesPerMatch))
    : matchCount

  function addPlayer() {
    const name = inputValue.trim()
    if (!name) return
    if (players.some(p => p.name.toLowerCase() === name.toLowerCase())) {
      setErrors(e => ({ ...e, player: 'Player already added' }))
      return
    }
    setPlayers(prev => [...prev, { id: generateId(), name }])
    setInputValue('')
    setErrors(e => { const { player: _, ...rest } = e; return rest })
    inputRef.current?.focus()
  }

  function removePlayer(id: string) {
    setPlayers(prev => prev.filter(p => p.id !== id))
  }

  function validate(): boolean {
    const errs: Record<string, string> = {}
    if (players.length < 2) errs.players = 'Add at least 2 players'
    if (derivedMatchCount < 1) errs.matchCount = 'Must have at least 1 match'
    setErrors(errs)
    return Object.keys(errs).length === 0
  }

  function handleStart() {
    if (!validate()) return
    createSession({
      players,
      teamCount,
      schedulingMode,
      matchCount: derivedMatchCount,
      totalMinutes: schedulingMode === 'duration' ? totalMinutes : undefined,
      minutesPerMatch,
    })
    navigate('/session/teams')
  }

  return (
    <div className="py-4 flex flex-col gap-6">
      <h2 className="text-xl font-bold">New Session</h2>

      {/* Section 1: Players */}
      <section className="flex flex-col gap-3">
        <h3 className="font-semibold text-base">Players</h3>
        <div className="flex gap-2">
          <input
            ref={inputRef}
            value={inputValue}
            onChange={e => setInputValue(e.target.value)}
            onKeyDown={e => e.key === 'Enter' && addPlayer()}
            placeholder="Player name"
            className="flex-1 bg-surface border border-border rounded-xl px-4 py-2.5 text-base outline-none
                       focus:border-primary transition-colors min-h-[44px]"
            aria-label="Player name input"
          />
          <Button variant="secondary" onClick={addPlayer} disabled={!inputValue.trim()}>
            Add
          </Button>
        </div>
        {errors.player && <p className="text-danger text-sm">{errors.player}</p>}
        {errors.players && <p className="text-danger text-sm">{errors.players}</p>}
        {players.length > 0 && (
          <div className="flex flex-wrap gap-2">
            {players.map(p => (
              <PlayerChip key={p.id} name={p.name} onRemove={() => removePlayer(p.id)} />
            ))}
          </div>
        )}
        {profiles.length > 0 && (
          <div>
            <p className="text-sm text-muted mb-2">Quick-add from roster:</p>
            <div className="flex flex-wrap gap-2">
              {profiles
                .filter(profile => !players.some(p => p.id === profile.id))
                .map(profile => (
                  <button
                    key={profile.id}
                    onClick={() => setPlayers(prev => [...prev, { id: profile.id, name: profile.name }])}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-sm font-medium
                               bg-surface border border-border text-text-primary hover:border-primary
                               transition-colors select-none min-h-[36px]"
                  >
                    <PlayerAvatar name={profile.name} photo={profile.photo} size={20} />
                    {profile.name}
                  </button>
                ))
              }
            </div>
          </div>
        )}
        <p className="text-muted text-sm">{players.length} player{players.length !== 1 ? 's' : ''} added</p>
      </section>

      {/* Section 2: Teams */}
      <section className="flex flex-col gap-3">
        <h3 className="font-semibold text-base">Teams</h3>
        <div className="flex gap-2">
          {[2, 3, 4].map(n => (
            <button
              key={n}
              onClick={() => setTeamCount(n)}
              className={[
                'flex-1 py-3 rounded-xl border font-semibold text-base transition-colors min-h-[44px]',
                teamCount === n
                  ? 'bg-primary text-white border-primary'
                  : 'bg-surface border-border text-text-primary',
              ].join(' ')}
            >
              {n}
            </button>
          ))}
        </div>
      </section>

      {/* Section 3: Match config */}
      <section className="flex flex-col gap-3">
        <h3 className="font-semibold text-base">Match Config</h3>
        <div className="flex gap-2">
          {(['matchCount', 'duration'] as const).map(mode => (
            <button
              key={mode}
              onClick={() => setSchedulingMode(mode)}
              className={[
                'flex-1 py-2.5 rounded-xl border font-medium text-sm transition-colors min-h-[44px]',
                schedulingMode === mode
                  ? 'bg-primary text-white border-primary'
                  : 'bg-surface border-border text-text-primary',
              ].join(' ')}
            >
              {mode === 'matchCount' ? '# of Matches' : 'Total Time'}
            </button>
          ))}
        </div>

        {schedulingMode === 'matchCount' ? (
          <div>
            <label className="text-sm text-muted block mb-1">Number of matches (1–50)</label>
            <input
              type="number"
              min={1}
              max={50}
              value={matchCount}
              onChange={e => setMatchCount(Math.min(50, Math.max(1, parseInt(e.target.value) || 1)))}
              className="w-full bg-surface border border-border rounded-xl px-4 py-2.5 text-base outline-none focus:border-primary min-h-[44px]"
            />
          </div>
        ) : (
          <div className="flex flex-col gap-3">
            <div>
              <label className="text-sm text-muted block mb-1">Total minutes</label>
              <input
                type="number"
                min={1}
                value={totalMinutes}
                onChange={e => setTotalMinutes(Math.max(1, parseInt(e.target.value) || 1))}
                className="w-full bg-surface border border-border rounded-xl px-4 py-2.5 text-base outline-none focus:border-primary min-h-[44px]"
              />
            </div>
            <div>
              <label className="text-sm text-muted block mb-1">Minutes per match</label>
              <input
                type="number"
                min={1}
                value={minutesPerMatch}
                onChange={e => setMinutesPerMatch(Math.max(1, parseInt(e.target.value) || 1))}
                className="w-full bg-surface border border-border rounded-xl px-4 py-2.5 text-base outline-none focus:border-primary min-h-[44px]"
              />
            </div>
            <p className="text-sm text-muted">
              → <span className="text-text-primary font-medium">{derivedMatchCount} matches</span>
            </p>
          </div>
        )}
        {errors.matchCount && <p className="text-danger text-sm">{errors.matchCount}</p>}

        {schedulingMode === 'matchCount' && (
          <div>
            <label className="text-sm text-muted block mb-1">Minutes per match</label>
            <input
              type="number"
              min={1}
              value={minutesPerMatch}
              onChange={e => setMinutesPerMatch(Math.max(1, parseInt(e.target.value) || 1))}
              className="w-full bg-surface border border-border rounded-xl px-4 py-2.5 text-base outline-none focus:border-primary min-h-[44px]"
            />
          </div>
        )}
      </section>

      <Button
        fullWidth
        size="lg"
        onClick={handleStart}
        disabled={players.length < 2}
      >
        Generate Teams
      </Button>
    </div>
  )
}
