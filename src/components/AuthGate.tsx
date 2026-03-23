import { useRef, useState } from 'react'
import { useAuthStore } from '../store/authStore'
import { useSessionStore } from '../store/sessionStore'
import { useHistoryStore } from '../store/historyStore'
import { usePlayerStore } from '../store/playerStore'
import { pullAll, pushAll, type PulledData } from '../sync/syncService'
import Button from './Button'
import BottomSheet from './BottomSheet'

export default function AuthGate() {
  const { mode, completeSignIn, continueAsGuest } = useAuthStore()
  const sessionStore = useSessionStore()
  const historyStore = useHistoryStore()
  const playerStore = usePlayerStore()

  const [digits, setDigits] = useState(['', '', '', ''])
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const [conflictData, setConflictData] = useState<{ pin: string; cloud: PulledData } | null>(null)
  const refs = [
    useRef<HTMLInputElement>(null),
    useRef<HTMLInputElement>(null),
    useRef<HTMLInputElement>(null),
    useRef<HTMLInputElement>(null),
  ]

  if (mode !== 'undecided') return null

  const pin = digits.join('')
  const pinComplete = pin.length === 4

  function handleDigit(index: number, value: string) {
    const digit = value.replace(/\D/g, '').slice(-1)
    const next = [...digits]
    next[index] = digit
    setDigits(next)
    setError('')
    if (digit && index < 3) {
      refs[index + 1].current?.focus()
    }
  }

  function handleKeyDown(index: number, e: React.KeyboardEvent<HTMLInputElement>) {
    if (e.key === 'Backspace') {
      if (digits[index]) {
        const next = [...digits]
        next[index] = ''
        setDigits(next)
      } else if (index > 0) {
        refs[index - 1].current?.focus()
      }
    }
  }

  function getLocalData(): PulledData {
    return {
      sessions: sessionStore.sessions,
      history: historyStore.entries,
      players: playerStore.profiles,
    }
  }

  function hasLocalData(data: PulledData) {
    return data.sessions.length > 0 || data.history.length > 0 || data.players.length > 0
  }

  function applyCloudData(data: PulledData, pin: string) {
    sessionStore.hydrate(data.sessions)
    historyStore.hydrate(data.history)
    playerStore.hydrate(data.players)
    completeSignIn(pin)
  }

  async function handleSignIn() {
    if (!pinComplete) return
    setLoading(true)
    setError('')
    try {
      const cloud = await pullAll(pin)
      const local = getLocalData()
      const hasCloud = hasLocalData(cloud)
      const hasLocal = hasLocalData(local)

      if (hasCloud && hasLocal) {
        // Both have data — ask what to do
        setConflictData({ pin, cloud })
      } else if (hasCloud) {
        // Only cloud data — just load it
        applyCloudData(cloud, pin)
      } else if (hasLocal) {
        // Only local — upload it then sign in
        await pushAll(pin, local)
        completeSignIn(pin)
      } else {
        // Fresh account, no data anywhere
        completeSignIn(pin)
      }
    } catch {
      setError('Could not connect. Check your internet and try again.')
    } finally {
      setLoading(false)
    }
  }

  async function handleKeepLocal() {
    if (!conflictData) return
    setLoading(true)
    try {
      const local = getLocalData()
      await pushAll(conflictData.pin, local)
      // Pull back to get merged state (cloud + local merged by upsert)
      const merged = await pullAll(conflictData.pin)
      applyCloudData(merged, conflictData.pin)
    } catch {
      setError('Sync failed. Try again.')
    } finally {
      setConflictData(null)
      setLoading(false)
    }
  }

  function handleUseCloud() {
    if (!conflictData) return
    applyCloudData(conflictData.cloud, conflictData.pin)
    setConflictData(null)
  }

  return (
    <div className="fixed inset-0 bg-bg z-50 flex flex-col items-center justify-center px-6">
      <div className="w-full max-w-sm flex flex-col items-center gap-6">
        {/* Branding */}
        <div className="text-center">
          <div className="w-20 h-20 bg-primary/10 rounded-full flex items-center justify-center mx-auto mb-4">
            <span className="text-4xl">⚽</span>
          </div>
          <h1 className="text-2xl font-bold">Shabab El Koora</h1>
          <p className="text-muted text-sm mt-1">Weekly match manager</p>
        </div>

        {/* PIN entry */}
        <div className="w-full flex flex-col items-center gap-4">
          <div className="text-center">
            <p className="font-semibold text-base">Enter a 4-digit PIN</p>
            <p className="text-xs text-muted mt-1">Friends using the same PIN share the same data</p>
          </div>

          <div className="flex gap-3">
            {digits.map((d, i) => (
              <input
                key={i}
                ref={refs[i]}
                type="text"
                inputMode="numeric"
                maxLength={1}
                value={d}
                onChange={e => handleDigit(i, e.target.value)}
                onKeyDown={e => handleKeyDown(i, e)}
                className={[
                  'w-14 h-14 text-center text-2xl font-bold rounded-2xl border-2 bg-surface outline-none transition-colors',
                  d ? 'border-primary' : 'border-border',
                  'focus:border-primary',
                ].join(' ')}
                autoFocus={i === 0}
              />
            ))}
          </div>

          {error && <p className="text-xs text-danger text-center">{error}</p>}

          <Button
            fullWidth
            onClick={handleSignIn}
            disabled={!pinComplete || loading}
          >
            {loading ? 'Connecting…' : 'Sign In / Create Account'}
          </Button>
        </div>

        {/* Divider */}
        <div className="w-full flex items-center gap-3">
          <div className="flex-1 h-px bg-border" />
          <span className="text-xs text-muted">or</span>
          <div className="flex-1 h-px bg-border" />
        </div>

        {/* Guest */}
        <Button fullWidth variant="ghost" onClick={continueAsGuest}>
          Continue as Guest
        </Button>
        <p className="text-xs text-muted text-center -mt-4">
          Data stays on this device only
        </p>
      </div>

      {/* Conflict resolution sheet */}
      <BottomSheet
        open={conflictData !== null}
        onClose={() => setConflictData(null)}
        title="You have existing data"
      >
        <p className="text-sm text-muted mb-5">
          This PIN already has data in the cloud. What would you like to do with your local data?
        </p>
        <div className="flex flex-col gap-2">
          <Button fullWidth onClick={handleKeepLocal} disabled={loading}>
            {loading ? 'Syncing…' : 'Upload local + merge with cloud'}
          </Button>
          <Button fullWidth variant="secondary" onClick={handleUseCloud} disabled={loading}>
            Use cloud data (discard local)
          </Button>
          <Button fullWidth variant="ghost" onClick={() => setConflictData(null)} disabled={loading}>
            Cancel
          </Button>
        </div>
      </BottomSheet>
    </div>
  )
}
