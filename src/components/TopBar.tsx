import { useRef, useState } from 'react'
import { NavLink, useNavigate } from 'react-router-dom'
import { useThemeStore } from '../store/themeStore'
import { useSessionStore, getCurrentSession } from '../store/sessionStore'
import { useAuthStore } from '../store/authStore'
import { useHistoryStore } from '../store/historyStore'
import { usePlayerStore } from '../store/playerStore'
import { pullAll, pushAll, type PulledData } from '../sync/syncService'
import BottomSheet from './BottomSheet'
import Button from './Button'

function SunIcon() {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} className="w-5 h-5">
      <circle cx="12" cy="12" r="5" />
      <line x1="12" y1="1" x2="12" y2="3" />
      <line x1="12" y1="21" x2="12" y2="23" />
      <line x1="4.22" y1="4.22" x2="5.64" y2="5.64" />
      <line x1="18.36" y1="18.36" x2="19.78" y2="19.78" />
      <line x1="1" y1="12" x2="3" y2="12" />
      <line x1="21" y1="12" x2="23" y2="12" />
      <line x1="4.22" y1="19.78" x2="5.64" y2="18.36" />
      <line x1="18.36" y1="5.64" x2="19.78" y2="4.22" />
    </svg>
  )
}

function MoonIcon() {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} className="w-5 h-5">
      <path d="M21 12.79A9 9 0 1 1 11.21 3 7 7 0 0 0 21 12.79z" />
    </svg>
  )
}

interface TopBarProps {
  title?: string
}

const activeTab = 'text-primary border-b-2 border-primary'
const inactiveTab = 'text-muted border-b-2 border-transparent'

function CloudIcon({ synced }: { synced: boolean }) {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} className="w-5 h-5">
      <path d="M18 10h-1.26A8 8 0 1 0 9 20h9a5 5 0 0 0 0-10z" />
      {!synced && <line x1="2" y1="2" x2="22" y2="22" />}
    </svg>
  )
}

export default function TopBar({ title }: TopBarProps) {
  const { theme, toggleTheme } = useThemeStore()
  const session = useSessionStore(getCurrentSession)
  const { activeMatchId } = useSessionStore()
  const navigate = useNavigate()
  const { mode, pin, signOut, completeSignIn, continueAsGuest } = useAuthStore()
  const sessionStore = useSessionStore()
  const historyStore = useHistoryStore()
  const playerStore = usePlayerStore()

  const [showAccount, setShowAccount] = useState(false)
  const [signingIn, setSigningIn] = useState(false)
  const [digits, setDigits] = useState(['', '', '', ''])
  const [signInError, setSignInError] = useState('')
  const [signInLoading, setSignInLoading] = useState(false)
  const refs = [
    useRef<HTMLInputElement>(null),
    useRef<HTMLInputElement>(null),
    useRef<HTMLInputElement>(null),
    useRef<HTMLInputElement>(null),
  ]

  function openAccount() {
    setShowAccount(true)
    setSigningIn(false)
    setDigits(['', '', '', ''])
    setSignInError('')
  }

  function handleDigit(index: number, value: string) {
    const digit = value.replace(/\D/g, '').slice(-1)
    const next = [...digits]
    next[index] = digit
    setDigits(next)
    setSignInError('')
    if (digit && index < 3) refs[index + 1].current?.focus()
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

  async function handleSignIn() {
    const newPin = digits.join('')
    if (newPin.length !== 4) return
    setSignInLoading(true)
    setSignInError('')
    try {
      const cloud = await pullAll(newPin)
      const hasCloud = cloud.sessions.length > 0 || cloud.history.length > 0 || cloud.players.length > 0
      if (hasCloud) {
        sessionStore.hydrate(cloud.sessions)
        historyStore.hydrate(cloud.history)
        playerStore.hydrate(cloud.players)
      } else {
        const local: PulledData = {
          sessions: sessionStore.sessions,
          history: historyStore.entries,
          players: playerStore.profiles,
        }
        await pushAll(newPin, local)
      }
      completeSignIn(newPin)
      setShowAccount(false)
    } catch {
      setSignInError('Connection failed. Try again.')
    } finally {
      setSignInLoading(false)
    }
  }

  function handleSignOut() {
    signOut()
    setShowAccount(false)
  }

  function handleSwitchToGuest() {
    continueAsGuest()
    setShowAccount(false)
  }

  const completed = session?.matches.filter(m => m.status === 'completed').length ?? 0
  const total = session?.matches.length ?? 0
  const progress = total > 0 ? (completed / total) * 100 : 0

  const currentMatch =
    session?.matches.find(m => m.id === activeMatchId) ??
    session?.matches.find(m => m.status === 'active' || m.status === 'overtime')
  const matchDisabled = !currentMatch

  return (
    <header className="sticky top-0 bg-surface border-b border-border z-40">
      <div className="flex items-center justify-between px-4 h-14 max-w-lg mx-auto">
        <h1 className="text-base font-semibold truncate">
          {title ?? (session ? session.name : 'Shabab El Koora')}
        </h1>
        <div className="flex items-center gap-1">
          <button
            onClick={openAccount}
            className={`p-2 rounded-lg transition-colors ${mode === 'synced' ? 'text-primary' : 'text-muted hover:text-text-primary'}`}
            aria-label="Account"
          >
            <CloudIcon synced={mode === 'synced'} />
          </button>
          <button
            onClick={toggleTheme}
            className="p-2 rounded-lg text-muted hover:text-text-primary transition-colors"
            aria-label={`Switch to ${theme === 'dark' ? 'light' : 'dark'} mode`}
          >
            {theme === 'dark' ? <SunIcon /> : <MoonIcon />}
          </button>
        </div>
      </div>

      {session && (
        <div className="flex max-w-lg mx-auto px-4">
          <NavLink
            to="/session/schedule"
            className={({ isActive }) =>
              `flex-1 text-center text-sm font-medium py-2 transition-colors ${isActive ? activeTab : inactiveTab}`
            }
          >
            Schedule
          </NavLink>
          <button
            onClick={() => currentMatch && navigate(`/session/match/${currentMatch.id}`)}
            disabled={matchDisabled}
            className={`flex-1 text-center text-sm font-medium py-2 border-b-2 border-transparent transition-colors ${matchDisabled ? 'text-muted/40' : 'text-muted'}`}
          >
            Match
          </button>
          <NavLink
            to="/session/standings"
            className={({ isActive }) =>
              `flex-1 text-center text-sm font-medium py-2 transition-colors ${isActive ? activeTab : inactiveTab}`
            }
          >
            Standings
          </NavLink>
        </div>
      )}

      {session && total > 0 && (
        <div className="h-1 bg-border">
          <div
            className="h-1 bg-primary transition-all duration-500"
            style={{ width: `${progress}%` }}
          />
        </div>
      )}

      <BottomSheet open={showAccount} onClose={() => setShowAccount(false)} title="Account">
        {mode === 'synced' ? (
          <div className="flex flex-col gap-4">
            <div className="flex items-center gap-3 bg-primary/10 rounded-2xl p-4">
              <div className="w-10 h-10 rounded-full bg-primary/20 flex items-center justify-center">
                <CloudIcon synced />
              </div>
              <div>
                <p className="font-semibold text-sm">Synced</p>
                <p className="text-xs text-muted">PIN: {pin}</p>
              </div>
            </div>
            <p className="text-xs text-muted">
              Your data syncs automatically. Friends using PIN <strong>{pin}</strong> see the same sessions and history.
            </p>
            <Button fullWidth variant="secondary" onClick={handleSignOut}>
              Sign Out
            </Button>
          </div>
        ) : signingIn ? (
          <div className="flex flex-col gap-4">
            <p className="text-sm text-muted">Enter a 4-digit PIN to sync your data</p>
            <div className="flex gap-3 justify-center">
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
                    'w-12 h-12 text-center text-xl font-bold rounded-xl border-2 bg-bg outline-none transition-colors',
                    d ? 'border-primary' : 'border-border',
                    'focus:border-primary',
                  ].join(' ')}
                  autoFocus={i === 0}
                />
              ))}
            </div>
            {signInError && <p className="text-xs text-danger text-center">{signInError}</p>}
            <div className="flex gap-2">
              <Button fullWidth variant="ghost" onClick={() => setSigningIn(false)}>Back</Button>
              <Button
                fullWidth
                onClick={handleSignIn}
                disabled={digits.join('').length !== 4 || signInLoading}
              >
                {signInLoading ? 'Connecting…' : 'Sign In'}
              </Button>
            </div>
          </div>
        ) : (
          <div className="flex flex-col gap-3">
            <div className="flex items-center gap-3 bg-surface border border-border rounded-2xl p-4">
              <div className="w-10 h-10 rounded-full bg-border flex items-center justify-center text-muted">
                <CloudIcon synced={false} />
              </div>
              <div>
                <p className="font-semibold text-sm">Guest Mode</p>
                <p className="text-xs text-muted">Data stored on this device only</p>
              </div>
            </div>
            <Button fullWidth onClick={() => setSigningIn(true)}>
              Sign In with PIN
            </Button>
            {mode === 'guest' ? null : (
              <Button fullWidth variant="ghost" onClick={handleSwitchToGuest}>
                Continue as Guest
              </Button>
            )}
          </div>
        )}
      </BottomSheet>
    </header>
  )
}
