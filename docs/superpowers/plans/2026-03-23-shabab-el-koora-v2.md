# Shabab El Koora v2 — Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Add 6 features to the Shabab El Koora app: multiple concurrent sessions, post-schedule team editing, match timeline, end-match confirmation, a player stats page, and a global player roster with photos.

**Architecture:** All 6 features build on the existing React 19 + Vite + Zustand + Tailwind v3 stack. The biggest structural change is refactoring `sessionStore` from a single `session: Session | null` to `sessions: Session[]` with a `currentSessionId`. A new `playerStore` holds the global roster. New persistence methods are added behind the existing `PersistenceAdapter` interface. All other features are isolated UI additions on top.

**Tech Stack:** React 19, TypeScript, Zustand v5, Tailwind CSS v3, React Router v7, vitest + @testing-library/react, localStorage via PersistenceAdapter.

---

## File Map

**Modified:**
- `src/types/index.ts` — add `name`, `status` to `Session`; add `PlayerProfile`
- `src/persistence/adapter.ts` — 4 new methods
- `src/persistence/localStorage.ts` — implement new methods + migration from `sek_session` → `sek_sessions`
- `src/store/sessionStore.ts` — refactor to plural sessions + new actions
- `src/pages/HomePage.tsx` — redesign as session list
- `src/pages/TeamsPage.tsx` — add post-schedule edit mode
- `src/pages/SchedulePage.tsx` — edit teams button, match timeline tap, incomplete-end prompt
- `src/pages/MatchPage.tsx` — end-match confirmation dialog
- `src/pages/SetupPage.tsx` — quick-add from roster section
- `src/App.tsx` — add `/players` route
- `src/components/BottomNav.tsx` — Players tab in no-session nav
- `src/components/MatchCard.tsx` — `onTap` prop for completed matches
- `src/components/PlayerChip.tsx` — optional `photo` prop

**New:**
- `src/store/playerStore.ts` — global player roster store
- `src/utils/compressPhoto.ts` — canvas-based JPEG compression to ~100×100px
- `src/utils/computePlayerStats.ts` — aggregate stats from HistoryEntry[]
- `src/components/SessionCard.tsx` — session list card with rename/delete
- `src/components/MatchTimeline.tsx` — chronological goal event list
- `src/components/PlayerAvatar.tsx` — photo or initials circle
- `src/pages/PlayersPage.tsx` — roster management + per-player stats

**Tests:**
- `src/persistence/localStorage.test.ts`
- `src/store/sessionStore.test.ts`
- `src/store/playerStore.test.ts`
- `src/utils/compressPhoto.test.ts`
- `src/utils/computePlayerStats.test.ts`

---

## Task 1: Extend types and persistence adapter

**Files:**
- Modify: `src/types/index.ts`
- Modify: `src/persistence/adapter.ts`
- Modify: `src/persistence/localStorage.ts`
- Create: `src/persistence/localStorage.test.ts`

- [ ] **Step 1: Write failing tests**

```ts
// src/persistence/localStorage.test.ts
import { beforeEach, describe, expect, it } from 'vitest'
import { localStorageAdapter } from './localStorage'

beforeEach(() => localStorage.clear())

describe('loadSessions', () => {
  it('returns empty array when nothing is stored', () => {
    expect(localStorageAdapter.loadSessions()).toEqual([])
  })

  it('migrates legacy sek_session key to sek_sessions on first load', () => {
    const legacy = {
      id: 'abc', date: '2026-01-01', teamCount: 2, schedulingMode: 'matchCount',
      matchCount: 5, minutesPerMatch: 10, players: [], teams: [], matches: [], standings: [],
    }
    localStorage.setItem('sek_session', JSON.stringify(legacy))
    const sessions = localStorageAdapter.loadSessions()
    expect(sessions).toHaveLength(1)
    expect(sessions[0].name).toBe('2026-01-01')
    expect(sessions[0].status).toBe('active')
    expect(localStorage.getItem('sek_session')).toBeNull()
    expect(localStorage.getItem('sek_sessions')).not.toBeNull()
  })

  it('calling loadSessions a second time after migration does not duplicate the entry', () => {
    const legacy = {
      id: 'abc', date: '2026-01-01', teamCount: 2, schedulingMode: 'matchCount',
      matchCount: 5, minutesPerMatch: 10, players: [], teams: [], matches: [], standings: [],
    }
    localStorage.setItem('sek_session', JSON.stringify(legacy))
    localStorageAdapter.loadSessions() // first call — triggers migration
    const sessions = localStorageAdapter.loadSessions() // second call — must not duplicate
    expect(sessions).toHaveLength(1)
  })

  it('round-trips sessions', () => {
    const session = {
      id: '1', name: 'Friday', date: '2026-03-22', status: 'active' as const,
      teamCount: 2, schedulingMode: 'matchCount' as const, matchCount: 5,
      minutesPerMatch: 10, players: [], teams: [], matches: [], standings: [],
    }
    localStorageAdapter.saveSessions([session])
    expect(localStorageAdapter.loadSessions()).toEqual([session])
  })
})

describe('player profiles', () => {
  it('returns empty array when nothing stored', () => {
    expect(localStorageAdapter.loadPlayerProfiles()).toEqual([])
  })

  it('round-trips player profiles', () => {
    const profiles = [{ id: '1', name: 'Ahmed' }, { id: '2', name: 'Omar', photo: 'data:image/jpeg;base64,abc' }]
    localStorageAdapter.savePlayerProfiles(profiles)
    expect(localStorageAdapter.loadPlayerProfiles()).toEqual(profiles)
  })
})
```

- [ ] **Step 2: Run test to confirm they fail**

Run: `npx vitest run src/persistence/localStorage.test.ts`
Expected: FAIL — `loadSessions is not a function`, `saveSessions is not a function`, etc.

- [ ] **Step 3: Extend types**

```ts
// src/types/index.ts — add to existing file
export interface PlayerProfile {
  id: string
  name: string
  photo?: string  // compressed JPEG data URL, ~100×100px
}

// Modify Session interface — add two new required fields:
export interface Session {
  id: string
  name: string                                           // NEW — default = date string
  status: 'active' | 'incomplete' | 'completed'         // NEW
  date: string
  teamCount: number
  schedulingMode: 'matchCount' | 'duration'
  matchCount: number
  totalMinutes?: number
  minutesPerMatch: number
  players: Player[]
  teams: Team[]
  matches: Match[]
  standings: Standing[]
}
```

- [ ] **Step 4: Extend PersistenceAdapter interface**

```ts
// src/persistence/adapter.ts — add 4 methods to existing interface
export interface PersistenceAdapter {
  loadHistory(): HistoryEntry[]
  saveHistory(entries: HistoryEntry[]): void
  // Legacy — kept for migration only, do not use in new code
  loadActiveSession(): Session | null
  saveActiveSession(session: Session | null): void
  // NEW
  loadSessions(): Session[]
  saveSessions(sessions: Session[]): void
  loadPlayerProfiles(): PlayerProfile[]
  savePlayerProfiles(profiles: PlayerProfile[]): void
  loadTheme(): 'dark' | 'light'
  saveTheme(theme: 'dark' | 'light'): void
}
```

- [ ] **Step 5: Implement new methods in localStorage adapter with migration**

```ts
// src/persistence/localStorage.ts — add to KEYS and implement new methods

const KEYS = {
  HISTORY: 'sek_history',
  SESSION: 'sek_session',      // legacy — for migration only
  SESSIONS: 'sek_sessions',   // NEW
  PLAYERS: 'sek_players',     // NEW
  THEME: 'sek_theme',
} as const

// Add to localStorageAdapter:
loadSessions: (): Session[] => {
  // Migration: convert old single-session key to array
  const legacy = safeGet<Session>(KEYS.SESSION)
  if (legacy) {
    const migrated: Session = {
      ...legacy,
      name: legacy.date,
      status: 'active',
    }
    safeSave(KEYS.SESSIONS, [migrated])
    try { localStorage.removeItem(KEYS.SESSION) } catch { /* unavailable */ }
    return [migrated]
  }
  return safeGet<Session[]>(KEYS.SESSIONS) ?? []
},
saveSessions: (sessions) => safeSave(KEYS.SESSIONS, sessions),
loadPlayerProfiles: () => safeGet<PlayerProfile[]>(KEYS.PLAYERS) ?? [],
savePlayerProfiles: (profiles) => safeSave(KEYS.PLAYERS, profiles),
```

- [ ] **Step 6: Run tests — confirm they pass**

Run: `npx vitest run src/persistence/localStorage.test.ts`
Expected: PASS (4 tests)

- [ ] **Step 7: Commit**

```bash
git add src/types/index.ts src/persistence/adapter.ts src/persistence/localStorage.ts src/persistence/localStorage.test.ts
git commit -m "feat: extend types and persistence adapter for v2 (multi-session, player profiles)"
```

---

## Task 2: Refactor session store to plural sessions

**Files:**
- Modify: `src/store/sessionStore.ts`
- Create: `src/store/sessionStore.test.ts`

This is the biggest change. The store shifts from `session: Session | null` to `sessions: Session[]` + `currentSessionId: string | null`. All existing actions are preserved and operate on `currentSessionId`. New actions: `selectSession`, `renameSession`, `deleteSession`, `endSessionEarly`.

- [ ] **Step 1: Write failing tests**

```ts
// src/store/sessionStore.test.ts
import { beforeEach, describe, expect, it } from 'vitest'
import { useSessionStore } from './sessionStore'

const setup = {
  players: [{ id: 'p1', name: 'A' }, { id: 'p2', name: 'B' }],
  teamCount: 2, schedulingMode: 'matchCount' as const,
  matchCount: 1, minutesPerMatch: 10,
}

beforeEach(() => {
  useSessionStore.setState({
    sessions: [], currentSessionId: null,
    activeMatchId: null, timerStatus: 'idle', timerStartedAt: null,
  })
  localStorage.clear()
})

describe('createSession', () => {
  it('adds a session and sets currentSessionId', () => {
    useSessionStore.getState().createSession(setup)
    const { sessions, currentSessionId } = useSessionStore.getState()
    expect(sessions).toHaveLength(1)
    expect(currentSessionId).toBe(sessions[0].id)
    expect(sessions[0].name).toBe(sessions[0].date)
    expect(sessions[0].status).toBe('active')
  })
})

describe('selectSession', () => {
  it('sets currentSessionId', () => {
    useSessionStore.getState().createSession(setup)
    useSessionStore.getState().createSession(setup)
    const { sessions } = useSessionStore.getState()
    useSessionStore.getState().selectSession(sessions[0].id)
    expect(useSessionStore.getState().currentSessionId).toBe(sessions[0].id)
  })
})

describe('renameSession', () => {
  it('updates session name without touching matches', () => {
    useSessionStore.getState().createSession(setup)
    const { sessions } = useSessionStore.getState()
    useSessionStore.getState().renameSession(sessions[0].id, 'Friday Night')
    const updated = useSessionStore.getState().sessions[0]
    expect(updated.name).toBe('Friday Night')
    expect(updated.matches).toEqual(sessions[0].matches) // unchanged
  })
})

describe('deleteSession', () => {
  it('removes session from array', () => {
    useSessionStore.getState().createSession(setup)
    const id = useSessionStore.getState().sessions[0].id
    useSessionStore.getState().deleteSession(id)
    expect(useSessionStore.getState().sessions).toHaveLength(0)
    expect(useSessionStore.getState().currentSessionId).toBeNull()
  })
})

describe('endSession', () => {
  it('returns a HistoryEntry with status completed and removes session', () => {
    useSessionStore.getState().createSession(setup)
    const entry = useSessionStore.getState().endSession('completed')
    expect(entry.snapshot.status).toBe('completed')
    expect(useSessionStore.getState().sessions).toHaveLength(0)
    expect(useSessionStore.getState().currentSessionId).toBeNull()
  })

  it('returns a HistoryEntry with status incomplete when ended early', () => {
    useSessionStore.getState().createSession(setup)
    const entry = useSessionStore.getState().endSession('incomplete')
    expect(entry.snapshot.status).toBe('incomplete')
  })

  // NOTE: endSession does NOT call historyStore.addEntry internally (no circular dependency).
  // Callers (SchedulePage) are responsible for addEntry(entry). If you add a code path that
  // ends a session, you MUST also call addEntry or history will be silently lost.
})
```

- [ ] **Step 2: Run tests — confirm they fail**

Run: `npx vitest run src/store/sessionStore.test.ts`
Expected: FAIL — `sessions is not iterable` or `selectSession is not a function`

- [ ] **Step 3: Rewrite session store**

```ts
// src/store/sessionStore.ts (full rewrite)
import { create } from 'zustand'
import { localStorageAdapter } from '../persistence/localStorage'
import type { Session, Player, GoalEvent, HistoryEntry } from '../types'
import { generateId } from '../utils/id'
import { balanceTeams } from '../utils/teamBalancer'
import { generateMatches } from '../utils/roundRobin'
import { calculateStandings } from '../utils/standingsCalculator'
import { format } from 'date-fns'

interface SessionSetup {
  players: Player[]
  teamCount: number
  schedulingMode: 'matchCount' | 'duration'
  matchCount: number
  totalMinutes?: number
  minutesPerMatch: number
}

interface SessionState {
  sessions: Session[]
  currentSessionId: string | null
  activeMatchId: string | null
  timerStatus: 'idle' | 'running' | 'paused'
  timerStartedAt: number | null

  // Session management
  createSession: (setup: SessionSetup) => void
  selectSession: (sessionId: string) => void
  renameSession: (sessionId: string, name: string) => void
  deleteSession: (sessionId: string) => void
  endSession: (status: 'completed' | 'incomplete') => HistoryEntry

  // Team editing (operate on currentSessionId)
  rerollTeams: () => void
  movePlayer: (playerId: string, toTeamId: string) => void
  renameTeam: (teamId: string, name: string) => void
  confirmTeams: () => void

  // Match lifecycle
  startMatch: (matchId: string) => void
  pauseTimer: () => void
  resumeTimer: () => void
  syncElapsed: (elapsedSeconds: number) => void
  setOvertime: (matchId: string) => void
  logGoal: (teamId: string, scorerId?: string, assisterId?: string, liveElapsed?: number) => void
  removeLastGoal: (teamId: string) => void
  endMatch: () => void
}

function persistSessions(sessions: Session[]) {
  localStorageAdapter.saveSessions(sessions)
}

// Standalone helper — does NOT live in Zustand state, avoiding the stored-function
// selector equality problem. Components use: useSessionStore(s => getCurrentSession(s))
export function getCurrentSession(state: Pick<SessionState, 'sessions' | 'currentSessionId'>): Session | null {
  return state.sessions.find(s => s.id === state.currentSessionId) ?? null
}

function updateCurrent(
  sessions: Session[],
  currentSessionId: string | null,
  updater: (s: Session) => Session
): Session[] {
  if (!currentSessionId) return sessions
  return sessions.map(s => s.id === currentSessionId ? updater(s) : s)
}

export const useSessionStore = create<SessionState>((set, get) => ({
  sessions: localStorageAdapter.loadSessions(),
  currentSessionId: null,
  activeMatchId: null,
  timerStatus: 'idle',
  timerStartedAt: null,

  createSession: (setup) => {
    const id = generateId()
    const today = format(new Date(), 'yyyy-MM-dd')
    const teams = balanceTeams(setup.players, setup.teamCount)
    const session: Session = {
      id,
      name: today,
      status: 'active',
      date: today,
      teamCount: setup.teamCount,
      schedulingMode: setup.schedulingMode,
      matchCount: setup.matchCount,
      totalMinutes: setup.totalMinutes,
      minutesPerMatch: setup.minutesPerMatch,
      players: setup.players,
      teams,
      matches: [],
      standings: [],
    }
    const sessions = [...get().sessions, session]
    persistSessions(sessions)
    set({ sessions, currentSessionId: id, activeMatchId: null, timerStatus: 'idle', timerStartedAt: null })
  },

  selectSession: (sessionId) => {
    set({ currentSessionId: sessionId, activeMatchId: null, timerStatus: 'idle', timerStartedAt: null })
  },

  renameSession: (sessionId, name) => {
    const sessions = get().sessions.map(s => s.id === sessionId ? { ...s, name } : s)
    persistSessions(sessions)
    set({ sessions })
  },

  deleteSession: (sessionId) => {
    const { sessions: allSessions, currentSessionId: currId } = get()
    const sessions = allSessions.filter(s => s.id !== sessionId)
    const currentSessionId = currId === sessionId ? null : currId
    persistSessions(sessions)
    set({ sessions, currentSessionId, activeMatchId: null, timerStatus: 'idle', timerStartedAt: null })
  },

  endSession: (status) => {
    const { sessions, currentSessionId } = get()
    const session = sessions.find(s => s.id === currentSessionId)
    if (!session) throw new Error('No current session')
    const finishedSession = { ...session, status }
    const entry: HistoryEntry = {
      id: generateId(),
      date: session.date,
      playerCount: session.players.length,
      teamCount: session.teamCount,
      snapshot: finishedSession,
    }
    const nextSessions = sessions.filter(s => s.id !== currentSessionId)
    persistSessions(nextSessions)
    set({ sessions: nextSessions, currentSessionId: null, activeMatchId: null, timerStatus: 'idle', timerStartedAt: null })
    // IMPORTANT: callers MUST call historyStore.addEntry(entry) after this to persist history.
    // The session store does not depend on historyStore to avoid circular dependencies.
    return entry
  },

  rerollTeams: () => {
    const session = getCurrentSession(get())
    if (!session) return
    const existingNames = session.teams.map(t => t.name)
    const teams = balanceTeams(session.players, session.teamCount, existingNames)
    const sessions = updateCurrent(get().sessions, get().currentSessionId, s => ({ ...s, teams, matches: [] }))
    persistSessions(sessions)
    set({ sessions })
  },

  movePlayer: (playerId, toTeamId) => {
    const session = getCurrentSession(get())
    if (!session) return
    const teams = session.teams.map(team => ({
      ...team,
      playerIds: team.id === toTeamId
        ? [...team.playerIds.filter(id => id !== playerId), playerId]
        : team.playerIds.filter(id => id !== playerId),
    }))
    const sessions = updateCurrent(get().sessions, get().currentSessionId, s => ({ ...s, teams }))
    persistSessions(sessions)
    set({ sessions })
  },

  renameTeam: (teamId, name) => {
    const session = getCurrentSession(get())
    if (!session) return
    const teams = session.teams.map(t => t.id === teamId ? { ...t, name } : t)
    const sessions = updateCurrent(get().sessions, get().currentSessionId, s => ({ ...s, teams }))
    persistSessions(sessions)
    set({ sessions })
  },

  confirmTeams: () => {
    const session = getCurrentSession(get())
    if (!session) return
    const matches = generateMatches(
      session.id,
      session.teams.map(t => t.id),
      session.matchCount,
      session.minutesPerMatch
    )
    const standings = calculateStandings(session.teams, matches)
    const sessions = updateCurrent(get().sessions, get().currentSessionId, s => ({ ...s, matches, standings }))
    persistSessions(sessions)
    set({ sessions })
  },

  startMatch: (matchId) => {
    const session = getCurrentSession(get())
    if (!session) return
    const sessions = updateCurrent(get().sessions, get().currentSessionId, s => ({
      ...s,
      matches: s.matches.map(m => m.id === matchId ? { ...m, status: 'active' as const } : m),
    }))
    persistSessions(sessions)
    set({ sessions, activeMatchId: matchId, timerStatus: 'running', timerStartedAt: Date.now() })
  },

  pauseTimer: () => {
    const { activeMatchId, timerStartedAt } = get()
    const session = getCurrentSession(get())
    if (!session || !activeMatchId || !timerStartedAt) return
    const extra = Math.floor((Date.now() - timerStartedAt) / 1000)
    const sessions = updateCurrent(get().sessions, get().currentSessionId, s => ({
      ...s,
      matches: s.matches.map(m =>
        m.id === activeMatchId ? { ...m, elapsedSeconds: m.elapsedSeconds + extra } : m
      ),
    }))
    persistSessions(sessions)
    set({ sessions, timerStatus: 'paused', timerStartedAt: null })
  },

  resumeTimer: () => {
    set({ timerStatus: 'running', timerStartedAt: Date.now() })
  },

  syncElapsed: (elapsedSeconds) => {
    const { activeMatchId } = get()
    const session = getCurrentSession(get())
    if (!session || !activeMatchId) return
    const sessions = updateCurrent(get().sessions, get().currentSessionId, s => ({
      ...s,
      matches: s.matches.map(m => m.id === activeMatchId ? { ...m, elapsedSeconds } : m),
    }))
    set({ sessions }) // intentionally no persist — high-frequency tick
  },

  setOvertime: (matchId) => {
    const session = getCurrentSession(get())
    if (!session) return
    const sessions = updateCurrent(get().sessions, get().currentSessionId, s => ({
      ...s,
      matches: s.matches.map(m =>
        m.id === matchId && m.status === 'active' ? { ...m, status: 'overtime' as const } : m
      ),
    }))
    persistSessions(sessions)
    set({ sessions })
    if ('vibrate' in navigator) navigator.vibrate([200, 100, 200])
  },

  logGoal: (teamId, scorerId, assisterId, liveElapsed) => {
    const { activeMatchId, timerStartedAt } = get()
    const session = getCurrentSession(get())
    if (!session || !activeMatchId) return
    const match = session.matches.find(m => m.id === activeMatchId)
    if (!match) return
    const currentSecond = liveElapsed ?? (
      timerStartedAt
        ? match.elapsedSeconds + Math.floor((Date.now() - timerStartedAt) / 1000)
        : match.elapsedSeconds
    )
    const goal: GoalEvent = {
      id: generateId(), matchId: activeMatchId, teamId, scorerId, assisterId,
      matchSecond: currentSecond,
    }
    const isHome = match.homeTeamId === teamId
    const sessions = updateCurrent(get().sessions, get().currentSessionId, s => {
      const matches = s.matches.map(m =>
        m.id === activeMatchId
          ? {
              ...m,
              homeScore: isHome ? m.homeScore + 1 : m.homeScore,
              awayScore: !isHome ? m.awayScore + 1 : m.awayScore,
              goals: [...m.goals, goal],
            }
          : m
      )
      return { ...s, matches, standings: calculateStandings(s.teams, matches) }
    })
    persistSessions(sessions)
    set({ sessions })
  },

  removeLastGoal: (teamId) => {
    const { activeMatchId } = get()
    const session = getCurrentSession(get())
    if (!session || !activeMatchId) return
    const match = session.matches.find(m => m.id === activeMatchId)
    if (!match) return
    const teamGoals = match.goals.filter(g => g.teamId === teamId)
    if (teamGoals.length === 0) return
    const lastGoalId = teamGoals[teamGoals.length - 1].id
    const isHome = match.homeTeamId === teamId
    const sessions = updateCurrent(get().sessions, get().currentSessionId, s => {
      const matches = s.matches.map(m =>
        m.id === activeMatchId
          ? {
              ...m,
              homeScore: isHome ? Math.max(0, m.homeScore - 1) : m.homeScore,
              awayScore: !isHome ? Math.max(0, m.awayScore - 1) : m.awayScore,
              goals: m.goals.filter(g => g.id !== lastGoalId),
            }
          : m
      )
      return { ...s, matches, standings: calculateStandings(s.teams, matches) }
    })
    persistSessions(sessions)
    set({ sessions })
  },

  endMatch: () => {
    const { activeMatchId, timerStartedAt, timerStatus } = get()
    const session = getCurrentSession(get())
    if (!session || !activeMatchId) return
    let extra = 0
    if (timerStatus === 'running' && timerStartedAt) {
      extra = Math.floor((Date.now() - timerStartedAt) / 1000)
    }
    const sessions = updateCurrent(get().sessions, get().currentSessionId, s => {
      const matches = s.matches.map(m =>
        m.id === activeMatchId
          ? { ...m, status: 'completed' as const, elapsedSeconds: m.elapsedSeconds + extra }
          : m
      )
      return { ...s, matches, standings: calculateStandings(s.teams, matches) }
    })
    persistSessions(sessions)
    set({ sessions, activeMatchId: null, timerStatus: 'idle', timerStartedAt: null })
  },
}))
```

- [ ] **Step 4: Fix TypeScript errors from Session interface changes**

`session: Session | null` is gone from the store. Pages that destructured it must now use the `getCurrentSession` helper exported from the store file.

Pages to update: `TeamsPage.tsx`, `SchedulePage.tsx`, `MatchPage.tsx`, `StandingsPage.tsx`, `BottomNav.tsx`.

```ts
// In each page, replace:
import { useSessionStore } from '../store/sessionStore'
const { session, ... } = useSessionStore()

// With:
import { useSessionStore, getCurrentSession } from '../store/sessionStore'
const session = useSessionStore(getCurrentSession)
const { startMatch, endMatch, ... } = useSessionStore()
```

`BottomNav.tsx` — same pattern:
```ts
const session = useSessionStore(getCurrentSession)
const { activeMatchId } = useSessionStore()
```

Note: using `useSessionStore(getCurrentSession)` as a selector is safe because `getCurrentSession` is a stable function reference (module-level, not created inside the store state), so Zustand's equality check works correctly.

- [ ] **Step 5: Run tests — confirm they pass**

Run: `npx vitest run src/store/sessionStore.test.ts`
Expected: PASS (6 tests)

- [ ] **Step 6: Run full test suite to check for regressions**

Run: `npx vitest run`
Expected: all tests PASS

- [ ] **Step 7: Commit**

```bash
git add src/store/sessionStore.ts src/store/sessionStore.test.ts src/pages/ src/components/BottomNav.tsx
git commit -m "refactor: session store plural sessions, currentSessionId"
```

---

## Task 3: Global player store + photo compression utility

**Files:**
- Create: `src/store/playerStore.ts`
- Create: `src/utils/compressPhoto.ts`
- Create: `src/utils/compressPhoto.test.ts`
- Create: `src/store/playerStore.test.ts`

- [ ] **Step 1: Write failing tests**

```ts
// src/utils/compressPhoto.test.ts
// NOTE: jsdom does not implement HTMLCanvasElement.toDataURL, Image.onload, or
// URL.createObjectURL. We test the module shape and mock the DOM APIs so the
// Promise resolves, rather than testing actual pixel output (which belongs in
// an e2e or browser test).
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { compressPhoto } from './compressPhoto'

beforeEach(() => {
  // Provide minimal stubs so the Promise resolves in jsdom
  vi.stubGlobal('URL', {
    createObjectURL: () => 'blob:mock',
    revokeObjectURL: () => {},
  })
  const mockCtx = { drawImage: vi.fn() }
  const mockCanvas = { width: 0, height: 0, getContext: () => mockCtx, toDataURL: () => 'data:image/jpeg;base64,mock' }
  vi.spyOn(document, 'createElement').mockImplementation((tag: string) => {
    if (tag === 'canvas') return mockCanvas as unknown as HTMLCanvasElement
    return document.createElement(tag)
  })
})

describe('compressPhoto', () => {
  it('returns a data URL string starting with data:', async () => {
    // Manually trigger img.onload by overriding Image
    const OriginalImage = globalThis.Image
    class MockImage {
      onload: (() => void) | null = null
      onerror: (() => void) | null = null
      set src(_: string) { setTimeout(() => this.onload?.(), 0) }
      width = 200
      height = 200
    }
    vi.stubGlobal('Image', MockImage)

    const blob = new Blob([new Uint8Array(4)], { type: 'image/jpeg' })
    const file = new File([blob], 'test.jpg', { type: 'image/jpeg' })
    const result = await compressPhoto(file)

    expect(typeof result).toBe('string')
    expect(result.startsWith('data:')).toBe(true)

    vi.stubGlobal('Image', OriginalImage)
  })
})
```

```ts
// src/store/playerStore.test.ts
import { beforeEach, describe, expect, it } from 'vitest'
import { usePlayerStore } from './playerStore'

beforeEach(() => {
  usePlayerStore.setState({ profiles: [] })
  localStorage.clear()
})

describe('addProfile', () => {
  it('adds a player profile', () => {
    usePlayerStore.getState().addProfile({ id: 'p1', name: 'Ahmed' })
    expect(usePlayerStore.getState().profiles).toHaveLength(1)
    expect(usePlayerStore.getState().profiles[0].name).toBe('Ahmed')
  })
})

describe('updateProfile', () => {
  it('updates name and photo', () => {
    usePlayerStore.getState().addProfile({ id: 'p1', name: 'Ahmed' })
    usePlayerStore.getState().updateProfile('p1', { name: 'Ahmed Z', photo: 'data:image/jpeg;base64,xx' })
    const p = usePlayerStore.getState().profiles[0]
    expect(p.name).toBe('Ahmed Z')
    expect(p.photo).toBe('data:image/jpeg;base64,xx')
  })
})

describe('deleteProfile', () => {
  it('removes the profile', () => {
    usePlayerStore.getState().addProfile({ id: 'p1', name: 'Ahmed' })
    usePlayerStore.getState().deleteProfile('p1')
    expect(usePlayerStore.getState().profiles).toHaveLength(0)
  })
})
```

- [ ] **Step 2: Run tests — confirm they fail**

Run: `npx vitest run src/utils/compressPhoto.test.ts src/store/playerStore.test.ts`
Expected: FAIL

- [ ] **Step 3: Implement compressPhoto**

```ts
// src/utils/compressPhoto.ts
const MAX_PX = 100
const QUALITY = 0.7

export function compressPhoto(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const img = new Image()
    const url = URL.createObjectURL(file)
    img.onload = () => {
      const ratio = Math.min(MAX_PX / img.width, MAX_PX / img.height, 1)
      const w = Math.round(img.width * ratio)
      const h = Math.round(img.height * ratio)
      const canvas = document.createElement('canvas')
      canvas.width = w
      canvas.height = h
      const ctx = canvas.getContext('2d')!
      ctx.drawImage(img, 0, 0, w, h)
      URL.revokeObjectURL(url)
      resolve(canvas.toDataURL('image/jpeg', QUALITY))
    }
    img.onerror = () => { URL.revokeObjectURL(url); reject(new Error('Failed to load image')) }
    img.src = url
  })
}
```

- [ ] **Step 4: Implement playerStore**

```ts
// src/store/playerStore.ts
import { create } from 'zustand'
import { localStorageAdapter } from '../persistence/localStorage'
import type { PlayerProfile } from '../types'

interface PlayerState {
  profiles: PlayerProfile[]
  addProfile: (profile: PlayerProfile) => void
  updateProfile: (id: string, updates: Partial<Omit<PlayerProfile, 'id'>>) => void
  deleteProfile: (id: string) => void
}

export const usePlayerStore = create<PlayerState>((set, get) => ({
  profiles: localStorageAdapter.loadPlayerProfiles(),

  addProfile: (profile) => {
    const profiles = [...get().profiles, profile]
    localStorageAdapter.savePlayerProfiles(profiles)
    set({ profiles })
  },

  updateProfile: (id, updates) => {
    const profiles = get().profiles.map(p => p.id === id ? { ...p, ...updates } : p)
    localStorageAdapter.savePlayerProfiles(profiles)
    set({ profiles })
  },

  deleteProfile: (id) => {
    const profiles = get().profiles.filter(p => p.id !== id)
    localStorageAdapter.savePlayerProfiles(profiles)
    set({ profiles })
  },
}))
```

- [ ] **Step 5: Run tests — confirm they pass**

Run: `npx vitest run src/utils/compressPhoto.test.ts src/store/playerStore.test.ts`
Expected: PASS

- [ ] **Step 6: Commit**

```bash
git add src/utils/compressPhoto.ts src/utils/compressPhoto.test.ts src/store/playerStore.ts src/store/playerStore.test.ts
git commit -m "feat: player store and photo compression utility"
```

---

## Task 4: Feature 1 — Redesign HomePage as session list

**Files:**
- Modify: `src/pages/HomePage.tsx`
- Create: `src/components/SessionCard.tsx`

This page now shows all active sessions as cards. Each card shows: session name, date, progress (X/Y matches done), and rename/delete actions.

- [ ] **Step 1: Create SessionCard component**

```tsx
// src/components/SessionCard.tsx
import { useState } from 'react'
import type { Session } from '../types'

interface SessionCardProps {
  session: Session
  onSelect: () => void
  onRename: (name: string) => void
  onDelete: () => void
}

export default function SessionCard({ session, onSelect, onRename, onDelete }: SessionCardProps) {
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
        <button
          onClick={onDelete}
          className="text-muted hover:text-danger transition-colors p-1 shrink-0"
          aria-label="Delete session"
        >
          ×
        </button>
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
```

- [ ] **Step 2: Rewrite HomePage**

```tsx
// src/pages/HomePage.tsx
import { useNavigate } from 'react-router-dom'
import { useSessionStore } from '../store/sessionStore'
import Button from '../components/Button'
import SessionCard from '../components/SessionCard'

export default function HomePage() {
  const navigate = useNavigate()
  const { sessions, selectSession, renameSession, deleteSession } = useSessionStore()

  function handleSelect(sessionId: string) {
    selectSession(sessionId)
    const session = sessions.find(s => s.id === sessionId)!
    if (session.matches.length > 0) {
      navigate('/session/schedule')
    } else {
      navigate('/session/teams')
    }
  }

  return (
    <div className="py-6 flex flex-col gap-6">
      {/* Brand */}
      <div className="text-center">
        <div className="w-16 h-16 bg-primary/10 rounded-full flex items-center justify-center mx-auto mb-3">
          <span className="text-3xl">⚽</span>
        </div>
        <h1 className="text-2xl font-bold">Shabab El Koora</h1>
        <p className="text-muted text-sm mt-1">Weekly match manager</p>
      </div>

      {/* Session list */}
      {sessions.length > 0 && (
        <div className="flex flex-col gap-3">
          <h2 className="font-semibold text-sm text-muted uppercase tracking-wide">Active Sessions</h2>
          {sessions.map(session => (
            <SessionCard
              key={session.id}
              session={session}
              onSelect={() => handleSelect(session.id)}
              onRename={(name) => renameSession(session.id, name)}
              onDelete={() => deleteSession(session.id)}
            />
          ))}
        </div>
      )}

      {/* Start new session */}
      <Button fullWidth size="lg" onClick={() => navigate('/session/setup')}>
        Start New Session
      </Button>

      <Button fullWidth variant="ghost" onClick={() => navigate('/history')}>
        View History
      </Button>
    </div>
  )
}
```

- [ ] **Step 3: Run app and verify session list renders correctly**

Run: `npm run dev`
Expected: Home page shows empty state + "Start New Session" button. After creating a session, it appears as a card with rename (tap name) and delete (×) buttons.

- [ ] **Step 4: Commit**

```bash
git add src/pages/HomePage.tsx src/components/SessionCard.tsx
git commit -m "feat: homepage redesigned as session list (feature 1)"
```

---

## Task 5: Feature 1 — End session with incomplete/delete prompt

**Files:**
- Modify: `src/pages/SchedulePage.tsx`
- Modify: `src/store/historyStore.ts` (no changes needed — `addEntry` works unchanged)

The "End Session Early" menu option now shows a BottomSheet with two choices: "Save as incomplete" or "Delete session". The existing "End Session & Save" button (shown when all matches complete) calls `endSession('completed')`.

- [ ] **Step 1: Update SchedulePage**

```tsx
// src/pages/SchedulePage.tsx — key changes only (show full diff):
import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { useSessionStore, getCurrentSession } from '../store/sessionStore'
import { useHistoryStore } from '../store/historyStore'
import Button from '../components/Button'
import MatchCard from '../components/MatchCard'
import BottomSheet from '../components/BottomSheet'
// ... MatchTimeline import will be added in Task 7

export default function SchedulePage() {
  const navigate = useNavigate()
  const session = useSessionStore(getCurrentSession)
  const { deleteSession, endSession } = useSessionStore()
  const { addEntry } = useHistoryStore()
  const [showEndMenu, setShowEndMenu] = useState(false)
  const [showEndPrompt, setShowEndPrompt] = useState(false)
  // ... matchTimeline state added in Task 7

  if (!session) { navigate('/'); return null }

  const allCompleted = session.matches.length > 0 &&
    session.matches.every(m => m.status === 'completed')

  function handlePlay(matchId: string) {
    useSessionStore.getState().startMatch(matchId)
    navigate(`/session/match/${matchId}`)
  }

  function handleEndCompleted() {
    const entry = endSession('completed')
    addEntry(entry)
    navigate(`/history/${entry.id}`)
  }

  function handleSaveIncomplete() {
    setShowEndPrompt(false)
    const entry = endSession('incomplete')
    addEntry(entry)
    navigate(`/history/${entry.id}`)
  }

  function handleDeleteSession() {
    setShowEndPrompt(false)
    deleteSession(session.id)
    navigate('/')
  }

  return (
    <div className="py-4 flex flex-col gap-4">
      <div className="flex items-center justify-between">
        <h2 className="text-xl font-bold">Schedule</h2>
        <div className="flex items-center gap-2">
          <button
            onClick={() => navigate('/session/teams')}
            className="text-muted text-sm px-2 py-1 rounded-lg hover:text-text-primary transition-colors min-h-[36px]"
          >
            Edit Teams
          </button>
          <button
            onClick={() => setShowEndMenu(m => !m)}
            className="text-muted p-2 rounded-lg"
            aria-label="Session menu"
          >
            ···
          </button>
        </div>
      </div>

      {showEndMenu && (
        <>
          {/* Click-outside overlay */}
          <div className="fixed inset-0 z-10" onClick={() => setShowEndMenu(false)} aria-hidden="true" />
          <div className="relative z-20 bg-surface border border-border rounded-xl overflow-hidden">
            <button
              onClick={() => { setShowEndMenu(false); setShowEndPrompt(true) }}
              className="w-full text-left px-4 py-3 text-danger font-medium hover:bg-danger/5 transition-colors"
            >
              End Session Early
            </button>
          </div>
        </>
      )}

      <div className="flex flex-col gap-2">
        {session.matches.map((match, idx) => (
          <MatchCard
            key={match.id}
            match={match}
            teams={session.teams}
            matchNumber={idx + 1}
            onPlay={
              match.status === 'pending' || match.status === 'active'
                ? () => handlePlay(match.id)
                : undefined
            }
          />
        ))}
      </div>

      {allCompleted && (
        <Button fullWidth size="lg" onClick={handleEndCompleted}>
          End Session & Save
        </Button>
      )}

      {/* End session early prompt */}
      <BottomSheet
        open={showEndPrompt}
        onClose={() => setShowEndPrompt(false)}
        title="End Session Early"
      >
        <div className="flex flex-col gap-3">
          <p className="text-sm text-muted text-center">
            What would you like to do with this session?
          </p>
          <Button fullWidth onClick={handleSaveIncomplete}>
            Save as Incomplete
          </Button>
          <Button fullWidth variant="danger" onClick={handleDeleteSession}>
            Delete Session
          </Button>
          <Button fullWidth variant="ghost" onClick={() => setShowEndPrompt(false)}>
            Cancel
          </Button>
        </div>
      </BottomSheet>
    </div>
  )
}
```

- [ ] **Step 2: Run app and verify**

Run: `npm run dev`
Expected: "End Session Early" menu item opens a BottomSheet with Save/Delete/Cancel. Both paths work correctly.

- [ ] **Step 3: Commit**

```bash
git add src/pages/SchedulePage.tsx
git commit -m "feat: end-session early prompt — save incomplete or delete (feature 1)"
```

---

## Task 6: Feature 2 — Edit teams after session started

**Files:**
- Modify: `src/pages/TeamsPage.tsx`

TeamsPage detects whether it's in pre-schedule or post-schedule mode:
- **Pre-schedule** (`session.matches.length === 0`): existing behavior — "Lock Teams & View Schedule" button
- **Post-schedule** (`session.matches.length > 0`): "Done" button; on tap, if moves happened AND completed matches exist → show BottomSheet: "Regenerate schedule" vs "Keep results"

- [ ] **Step 1: Update TeamsPage**

```tsx
// src/pages/TeamsPage.tsx
import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { useSessionStore, getCurrentSession } from '../store/sessionStore'
import Button from '../components/Button'
import TeamCard from '../components/TeamCard'
import BottomSheet from '../components/BottomSheet'

export default function TeamsPage() {
  const navigate = useNavigate()
  const session = useSessionStore(getCurrentSession)
  const { rerollTeams, movePlayer, renameTeam, confirmTeams } = useSessionStore()
  const [selectedPlayerId, setSelectedPlayerId] = useState<string | null>(null)
  const [hasMoved, setHasMoved] = useState(false)
  const [showRegeneratePrompt, setShowRegeneratePrompt] = useState(false)

  if (!session) { navigate('/'); return null }

  const hasSchedule = session.matches.length > 0
  const hasCompletedMatches = session.matches.some(m => m.status === 'completed')

  function handlePlayerClick(playerId: string) {
    setSelectedPlayerId(prev => prev === playerId ? null : playerId)
  }

  function handleTeamClick(teamId: string) {
    if (!selectedPlayerId) return
    const currentTeam = session!.teams.find(t => t.playerIds.includes(selectedPlayerId))
    if (currentTeam?.id === teamId) { setSelectedPlayerId(null); return }
    movePlayer(selectedPlayerId, teamId)
    setHasMoved(true)
    setSelectedPlayerId(null)
  }

  function handleReroll() {
    setSelectedPlayerId(null)
    rerollTeams()
  }

  // Pre-schedule: lock teams and generate schedule
  function handleConfirm() {
    confirmTeams()
    navigate('/session/schedule')
  }

  // Post-schedule: done editing
  function handleDone() {
    if (hasMoved && hasCompletedMatches) {
      setShowRegeneratePrompt(true)
    } else {
      navigate(-1)
    }
  }

  function handleRegenerate() {
    setShowRegeneratePrompt(false)
    confirmTeams()
    navigate('/session/schedule')
  }

  function handleKeepResults() {
    setShowRegeneratePrompt(false)
    setHasMoved(false)
    navigate(-1)
  }

  function handleCancelPrompt() {
    setShowRegeneratePrompt(false)
    setHasMoved(false) // reset so prompt doesn't re-appear if user taps Done again
  }

  return (
    <div className="py-4 flex flex-col gap-4">
      <div className="flex items-center justify-between">
        <h2 className="text-xl font-bold">Teams</h2>
        {!hasSchedule && (
          <Button variant="secondary" size="sm" onClick={handleReroll}>
            Reroll
          </Button>
        )}
      </div>

      {selectedPlayerId && (
        <div className="bg-primary/10 border border-primary rounded-xl px-4 py-2.5 text-sm text-primary font-medium">
          Tap a team to move{' '}
          <strong>{session.players.find(p => p.id === selectedPlayerId)?.name}</strong>
          {' '}· Tap elsewhere to cancel
        </div>
      )}

      <div
        className="flex flex-col gap-3"
        onClick={(e) => { if (e.target === e.currentTarget) setSelectedPlayerId(null) }}
      >
        {session.teams.map(team => {
          const selectedPlayerCurrentTeamId = selectedPlayerId
            ? session.teams.find(t => t.playerIds.includes(selectedPlayerId))?.id
            : null
          const isDropTarget = !!selectedPlayerId && selectedPlayerCurrentTeamId !== team.id
          return (
            <TeamCard
              key={team.id}
              team={team}
              players={session.players}
              selectedPlayerId={selectedPlayerId}
              onPlayerClick={handlePlayerClick}
              onTeamClick={selectedPlayerId ? () => handleTeamClick(team.id) : undefined}
              isDropTarget={isDropTarget}
              onRename={(name) => renameTeam(team.id, name)}
            />
          )
        })}
      </div>

      {hasSchedule ? (
        <Button fullWidth size="lg" onClick={handleDone}>
          Done
        </Button>
      ) : (
        <Button fullWidth size="lg" onClick={handleConfirm}>
          Lock Teams & View Schedule
        </Button>
      )}

      {/* Regenerate prompt */}
      <BottomSheet
        open={showRegeneratePrompt}
        onClose={handleCancelPrompt}
        title="Apply Team Changes"
      >
        <div className="flex flex-col gap-3">
          <p className="text-sm text-muted text-center">
            Some matches have already been played. How should player changes be applied?
          </p>
          <Button fullWidth variant="danger" onClick={handleRegenerate}>
            Regenerate Schedule
            <span className="block text-xs font-normal opacity-80">Clears all results and restarts</span>
          </Button>
          <Button fullWidth onClick={handleKeepResults}>
            Keep Results
            <span className="block text-xs font-normal opacity-80">Apply swap without changing scores</span>
          </Button>
          <Button fullWidth variant="ghost" onClick={handleCancelPrompt}>
            Cancel
          </Button>
        </div>
      </BottomSheet>
    </div>
  )
}
```

- [ ] **Step 2: Run app and verify**

Run: `npm run dev`
- Navigate to an active session with a schedule → click "Edit Teams" in SchedulePage
- Move a player → tap "Done"
- If no completed matches: goes back silently
- If completed matches exist: shows prompt with Regenerate / Keep Results / Cancel

- [ ] **Step 3: Commit**

```bash
git add src/pages/TeamsPage.tsx
git commit -m "feat: post-schedule team editing with regenerate/keep prompt (feature 2)"
```

---

## Task 7: Feature 3 — Match timeline for completed matches

**Files:**
- Create: `src/utils/formatMatchSecond.ts`
- Create: `src/components/MatchTimeline.tsx`
- Modify: `src/components/MatchCard.tsx`
- Modify: `src/pages/SchedulePage.tsx`
- Create: `src/utils/formatMatchSecond.test.ts`

- [ ] **Step 1: Write failing test**

```ts
// src/utils/formatMatchSecond.test.ts
import { describe, expect, it } from 'vitest'
import { formatMatchSecond } from './formatMatchSecond'

describe('formatMatchSecond', () => {
  it('formats 0 seconds as 0\'', () => expect(formatMatchSecond(0)).toBe("0'"))
  it('formats 65 seconds as 1\'', () => expect(formatMatchSecond(65)).toBe("1'"))
  it('formats 600 seconds as 10\'', () => expect(formatMatchSecond(600)).toBe("10'"))
  it('formats 3723 seconds as 62\'', () => expect(formatMatchSecond(3723)).toBe("62'"))
})
```

- [ ] **Step 2: Run test — confirm it fails**

Run: `npx vitest run src/utils/formatMatchSecond.test.ts`
Expected: FAIL

- [ ] **Step 3: Implement formatMatchSecond**

```ts
// src/utils/formatMatchSecond.ts
export function formatMatchSecond(seconds: number): string {
  return `${Math.floor(seconds / 60)}'`
}
```

- [ ] **Step 4: Run test — confirm it passes**

Run: `npx vitest run src/utils/formatMatchSecond.test.ts`
Expected: PASS (4 tests)

- [ ] **Step 5: Create MatchTimeline component**

```tsx
// src/components/MatchTimeline.tsx
import type { Match, Team, Player } from '../types'
import { formatMatchSecond } from '../utils/formatMatchSecond'

interface MatchTimelineProps {
  match: Match
  teams: Team[]
  players: Player[]
}

export default function MatchTimeline({ match, teams, players }: MatchTimelineProps) {
  const sorted = [...match.goals].sort((a, b) => a.matchSecond - b.matchSecond)

  const homeTeam = teams.find(t => t.id === match.homeTeamId)
  const awayTeam = teams.find(t => t.id === match.awayTeamId)

  if (sorted.length === 0) {
    return (
      <div className="text-center text-muted text-sm py-6">No goals recorded</div>
    )
  }

  return (
    <div className="flex flex-col divide-y divide-border">
      {sorted.map(goal => {
        const team = teams.find(t => t.id === goal.teamId)
        const isHome = team?.id === match.homeTeamId
        const scorer = players.find(p => p.id === goal.scorerId)
        const assister = players.find(p => p.id === goal.assisterId)

        return (
          <div key={goal.id} className="py-3 flex items-center gap-3">
            <span className="text-muted text-sm tabular-nums w-10 shrink-0 text-right">
              {formatMatchSecond(goal.matchSecond)}
            </span>
            <div className={`w-2 h-2 rounded-full shrink-0 ${isHome ? 'bg-primary' : 'bg-yellow-500'}`} />
            <div className="flex-1 min-w-0">
              <div className="text-sm font-medium">{team?.name ?? 'Unknown'}</div>
              <div className="text-xs text-muted">
                {scorer ? scorer.name : 'Unknown scorer'}
                {assister ? ` · assist: ${assister.name}` : ''}
              </div>
            </div>
          </div>
        )
      })}
      <div className="pt-3 text-center text-xs text-muted">
        Final: {homeTeam?.name} {match.homeScore} – {match.awayScore} {awayTeam?.name}
      </div>
    </div>
  )
}
```

- [ ] **Step 6: Add onTap prop to MatchCard**

```tsx
// src/components/MatchCard.tsx — add onTap to props
interface MatchCardProps {
  match: Match
  teams: Team[]
  matchNumber: number
  onPlay?: () => void
  onTap?: () => void  // NEW — called when tapping a completed match
}

// In the component, wrap the root div:
<div
  className={[
    "bg-surface border border-border rounded-2xl p-4 flex items-center gap-3",
    match.status === 'completed' && onTap ? 'cursor-pointer active:bg-surface/80' : '',
  ].join(' ')}
  onClick={match.status === 'completed' ? onTap : undefined}
>
  {/* existing content unchanged */}
</div>
```

- [ ] **Step 7: Wire up in SchedulePage**

Add to SchedulePage (after the `showEndPrompt` state):
```tsx
const [timelineMatch, setTimelineMatch] = useState<string | null>(null)
const selectedMatch = session.matches.find(m => m.id === timelineMatch)
```

Add `onTap` to MatchCard render:
```tsx
<MatchCard
  key={match.id}
  match={match}
  teams={session.teams}
  matchNumber={idx + 1}
  onPlay={...}
  onTap={match.status === 'completed' ? () => setTimelineMatch(match.id) : undefined}
/>
```

Add MatchTimeline BottomSheet (before closing `</div>`):
```tsx
<BottomSheet
  open={!!timelineMatch && !!selectedMatch}
  onClose={() => setTimelineMatch(null)}
  title={`Match Timeline`}
>
  {selectedMatch && (
    <MatchTimeline
      match={selectedMatch}
      teams={session.teams}
      players={session.players}
    />
  )}
</BottomSheet>
```

Add the import at the top of SchedulePage:
```tsx
import MatchTimeline from '../components/MatchTimeline'
```

- [ ] **Step 8: Run full test suite**

Run: `npx vitest run`
Expected: all tests PASS

- [ ] **Step 9: Commit**

```bash
git add src/utils/formatMatchSecond.ts src/utils/formatMatchSecond.test.ts \
  src/components/MatchTimeline.tsx src/components/MatchCard.tsx src/pages/SchedulePage.tsx
git commit -m "feat: match timeline bottom sheet for completed matches (feature 3)"
```

---

## Task 8: Feature 4 — End match confirmation dialog

**Files:**
- Modify: `src/pages/MatchPage.tsx`

Add a `showEndConfirm` state. "End Match" button sets it to `true`. A BottomSheet shows "Confirm — end this match?" with a confirm and cancel button.

- [ ] **Step 1: Update MatchPage**

Add state near top of component:
```tsx
const [showEndConfirm, setShowEndConfirm] = useState(false)
```

Change `handleEndMatch`:
```tsx
function handleEndMatch() {
  endMatch()
  navigate('/session/schedule')
}
```

Replace the "End Match" button:
```tsx
<Button
  onClick={() => setShowEndConfirm(true)}
  variant="danger"
  size="lg"
>
  End Match
</Button>
```

Add the confirmation BottomSheet before the closing `</div>` of the return:
```tsx
<BottomSheet
  open={showEndConfirm}
  onClose={() => setShowEndConfirm(false)}
  title="End Match?"
>
  <div className="flex flex-col gap-3">
    <p className="text-sm text-muted text-center">
      Are you sure you want to end this match?
    </p>
    <Button fullWidth variant="danger" onClick={handleEndMatch}>
      Yes, End Match
    </Button>
    <Button fullWidth variant="ghost" onClick={() => setShowEndConfirm(false)}>
      Cancel
    </Button>
  </div>
</BottomSheet>
```

- [ ] **Step 2: Verify no test regressions**

Run: `npx vitest run`
Expected: all tests PASS

- [ ] **Step 3: Commit**

```bash
git add src/pages/MatchPage.tsx
git commit -m "feat: end match confirmation dialog (feature 4)"
```

---

## Task 9: Feature 5&6 — Player stats utility + PlayersPage

**Files:**
- Create: `src/utils/computePlayerStats.ts`
- Create: `src/utils/computePlayerStats.test.ts`
- Create: `src/components/PlayerAvatar.tsx`
- Create: `src/pages/PlayersPage.tsx`
- Modify: `src/components/PlayerChip.tsx`
- Modify: `src/pages/SetupPage.tsx`

- [ ] **Step 1: Write failing tests for computePlayerStats**

```ts
// src/utils/computePlayerStats.test.ts
import { describe, expect, it } from 'vitest'
import { computePlayerStats } from './computePlayerStats'
import type { HistoryEntry } from '../types'

function makeEntry(overrides: object = {}): HistoryEntry {
  const session = {
    id: 's1', name: 'Test', status: 'completed', date: '2026-01-01',
    teamCount: 2, schedulingMode: 'matchCount', matchCount: 1, minutesPerMatch: 10,
    players: [{ id: 'p1', name: 'Ahmed' }, { id: 'p2', name: 'Omar' }],
    teams: [
      { id: 't1', name: 'A', playerIds: ['p1'] },
      { id: 't2', name: 'B', playerIds: ['p2'] },
    ],
    matches: [{
      id: 'm1', sessionId: 's1', homeTeamId: 't1', awayTeamId: 't2',
      homeScore: 2, awayScore: 1, status: 'completed', durationMinutes: 10,
      elapsedSeconds: 600,
      goals: [
        { id: 'g1', matchId: 'm1', teamId: 't1', scorerId: 'p1', matchSecond: 60 },
        { id: 'g2', matchId: 'm1', teamId: 't1', scorerId: 'p1', assisterId: 'p2', matchSecond: 120 },
        { id: 'g3', matchId: 'm1', teamId: 't2', scorerId: 'p2', matchSecond: 300 },
      ],
    }],
    standings: [],
    ...overrides,
  }
  return { id: 'h1', date: '2026-01-01', playerCount: 2, teamCount: 2, snapshot: session as any }
}

describe('computePlayerStats', () => {
  it('counts goals and assists', () => {
    const stats = computePlayerStats('p1', [makeEntry()])
    expect(stats.goals).toBe(2)
    expect(stats.assists).toBe(0)
  })

  it('counts assists for assister', () => {
    const stats = computePlayerStats('p2', [makeEntry()])
    expect(stats.goals).toBe(1)
    expect(stats.assists).toBe(1)
  })

  it('counts matches played', () => {
    const stats = computePlayerStats('p1', [makeEntry()])
    expect(stats.matchesPlayed).toBe(1)
  })

  it('records a win', () => {
    const stats = computePlayerStats('p1', [makeEntry()])
    expect(stats.wins).toBe(1)
    expect(stats.draws).toBe(0)
    expect(stats.losses).toBe(0)
  })

  it('records a loss for the losing side', () => {
    const stats = computePlayerStats('p2', [makeEntry()])
    expect(stats.wins).toBe(0)
    expect(stats.losses).toBe(1)
  })

  it('returns zeroes when player not in any entry', () => {
    const stats = computePlayerStats('p99', [makeEntry()])
    expect(stats.goals).toBe(0)
    expect(stats.matchesPlayed).toBe(0)
  })

  it('aggregates across multiple entries', () => {
    const stats = computePlayerStats('p1', [makeEntry(), makeEntry()])
    expect(stats.goals).toBe(4)
    expect(stats.matchesPlayed).toBe(2)
  })
})
```

- [ ] **Step 2: Run test — confirm it fails**

Run: `npx vitest run src/utils/computePlayerStats.test.ts`
Expected: FAIL

**Design notes for implementer:**
- Stats are computed from `HistoryEntry[]` only — the current active session is NOT included. A session's stats only appear after `endSession` → `addEntry`. Document this in a code comment.
- Player identity across sessions is matched by player `id`. When quick-adding from roster (Task 9 Step 8), the roster's `profile.id` is used as the session player's `id`. Players manually typed in SetupPage get freshly generated IDs and will not match any roster profile. This is a known limitation — manual-entry players do not accumulate stats on the Players page.

- [ ] **Step 3: Implement computePlayerStats**

```ts
// src/utils/computePlayerStats.ts
import type { HistoryEntry } from '../types'

export interface PlayerStats {
  goals: number
  assists: number
  matchesPlayed: number
  wins: number
  draws: number
  losses: number
}

export function computePlayerStats(playerId: string, entries: HistoryEntry[]): PlayerStats {
  const stats: PlayerStats = { goals: 0, assists: 0, matchesPlayed: 0, wins: 0, draws: 0, losses: 0 }

  for (const entry of entries) {
    const { teams, matches } = entry.snapshot
    const team = teams.find(t => t.playerIds.includes(playerId))
    if (!team) continue

    for (const match of matches) {
      if (match.status !== 'completed') continue
      stats.matchesPlayed++

      for (const goal of match.goals) {
        if (goal.scorerId === playerId) stats.goals++
        if (goal.assisterId === playerId) stats.assists++
      }

      const isHome = match.homeTeamId === team.id
      const teamScore = isHome ? match.homeScore : match.awayScore
      const oppScore = isHome ? match.awayScore : match.homeScore
      if (teamScore > oppScore) stats.wins++
      else if (teamScore === oppScore) stats.draws++
      else stats.losses++
    }
  }

  return stats
}
```

- [ ] **Step 4: Run test — confirm it passes**

Run: `npx vitest run src/utils/computePlayerStats.test.ts`
Expected: PASS (7 tests)

- [ ] **Step 5: Create PlayerAvatar component**

```tsx
// src/components/PlayerAvatar.tsx
interface PlayerAvatarProps {
  name: string
  photo?: string
  size?: number
}

const COLORS = [
  'hsl(142,70%,35%)', 'hsl(217,70%,45%)', 'hsl(271,70%,45%)',
  'hsl(27,70%,45%)',  'hsl(340,70%,45%)', 'hsl(180,60%,35%)',
]

function getColor(name: string): string {
  const idx = name.charCodeAt(0) % COLORS.length
  return COLORS[idx]
}

function getInitials(name: string): string {
  return name
    .split(' ')
    .map(w => w[0] ?? '')
    .join('')
    .toUpperCase()
    .slice(0, 2)
}

export default function PlayerAvatar({ name, photo, size = 32 }: PlayerAvatarProps) {
  if (photo) {
    return (
      <img
        src={photo}
        alt={name}
        className="rounded-full object-cover shrink-0"
        style={{ width: size, height: size }}
      />
    )
  }
  return (
    <div
      className="rounded-full flex items-center justify-center text-white font-bold shrink-0"
      style={{ width: size, height: size, fontSize: size * 0.38, background: getColor(name) }}
      aria-label={name}
    >
      {getInitials(name)}
    </div>
  )
}
```

- [ ] **Step 6: Update PlayerChip to support photo**

```tsx
// src/components/PlayerChip.tsx — add photo prop
import PlayerAvatar from './PlayerAvatar'

interface PlayerChipProps {
  name: string
  photo?: string    // NEW
  selected?: boolean
  onRemove?: () => void
  onClick?: () => void
}

export default function PlayerChip({ name, photo, selected, onRemove, onClick }: PlayerChipProps) {
  return (
    <span
      onClick={onClick}
      className={[
        'inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-sm font-medium',
        'border transition-colors select-none',
        onClick ? 'cursor-pointer' : '',
        selected
          ? 'bg-primary/20 border-primary text-primary'
          : 'bg-surface border-border text-text-primary',
      ].join(' ')}
    >
      {photo && (
        <PlayerAvatar name={name} photo={photo} size={20} />
      )}
      {name}
      {onRemove && (
        <button
          onClick={(e) => { e.stopPropagation(); onRemove() }}
          className="ml-1 text-muted hover:text-danger transition-colors leading-none"
          aria-label={`Remove ${name}`}
        >
          ×
        </button>
      )}
    </span>
  )
}
```

- [ ] **Step 7: Create PlayersPage**

```tsx
// src/pages/PlayersPage.tsx
import { useState, useRef } from 'react'
import { usePlayerStore } from '../store/playerStore'
import { useHistoryStore } from '../store/historyStore'
import { computePlayerStats } from '../utils/computePlayerStats'
import { compressPhoto } from '../utils/compressPhoto'
import { generateId } from '../utils/id'
import PlayerAvatar from '../components/PlayerAvatar'
import Button from '../components/Button'
import BottomSheet from '../components/BottomSheet'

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
                <div className="text-xs text-muted mt-0.5">
                  {stats.matchesPlayed > 0
                    ? `${stats.goals}G · ${stats.assists}A · ${stats.matchesPlayed}MP · ${stats.wins}W/${stats.draws}D/${stats.losses}L`
                    : 'No matches played yet'
                  }
                </div>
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
        onClose={() => setShowAddSheet(false)}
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
            <Button fullWidth variant="ghost" onClick={() => setShowAddSheet(false)}>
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
```

- [ ] **Step 8: Update SetupPage with quick-add from roster**

Add to SetupPage, inside the Players section (after the manual input row):

```tsx
// At top of SetupPage, add import:
import { usePlayerStore } from '../store/playerStore'
import PlayerAvatar from '../components/PlayerAvatar'

// Inside SetupPage component, add:
const { profiles } = usePlayerStore()

// After the existing player chip list (players.length > 0 section), add:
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
```

- [ ] **Step 9: Run full test suite**

Run: `npx vitest run`
Expected: all tests PASS

- [ ] **Step 10: Commit**

```bash
git add src/utils/computePlayerStats.ts src/utils/computePlayerStats.test.ts \
  src/components/PlayerAvatar.tsx src/components/PlayerChip.tsx \
  src/pages/PlayersPage.tsx src/pages/SetupPage.tsx \
  src/store/playerStore.ts
git commit -m "feat: player stats, roster management, PlayersPage, photo avatars (features 5 & 6)"
```

---

## Task 10: Wire up routing and bottom nav

**Files:**
- Modify: `src/App.tsx`
- Modify: `src/components/BottomNav.tsx`

- [ ] **Step 1: Add /players route in App.tsx**

```tsx
// src/App.tsx — add import and route
import PlayersPage from './pages/PlayersPage'

// Inside Routes:
<Route path="/players" element={<PlayersPage />} />
```

- [ ] **Step 2: Update BottomNav — add Players tab when no session active**

```tsx
// src/components/BottomNav.tsx — update the no-session nav (bottom return):

function PlayersIcon() {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} className="w-6 h-6">
      <circle cx="9" cy="7" r="4" />
      <path d="M3 21v-2a4 4 0 0 1 4-4h4a4 4 0 0 1 4 4v2" />
      <path d="M16 3.13a4 4 0 0 1 0 7.75" />
      <path d="M21 21v-2a4 4 0 0 0-3-3.87" />
    </svg>
  )
}

// In the no-session return, change from 2 tabs to 3:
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
        to="/players"
        className={({ isActive }) =>
          `flex flex-col items-center gap-0.5 text-xs font-medium ${isActive ? activeClass : inactiveClass}`
        }
      >
        <PlayersIcon />
        Players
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
```

- [ ] **Step 3: Run full test suite**

Run: `npx vitest run`
Expected: all tests PASS

- [ ] **Step 4: Smoke test in browser**

Run: `npm run dev`

Check all features:
1. Home shows session list. Sessions can be renamed by tapping the name, deleted with ×
2. Start New Session → Setup → can quick-add roster players
3. Active session: "Edit Teams" in SchedulePage opens TeamsPage; moving players then tapping Done shows prompt if completed matches exist
4. Completed MatchCard is tappable → opens timeline BottomSheet
5. "End Match" button in MatchPage shows confirm dialog before ending
6. ⋯ menu → End Session Early → Save as Incomplete / Delete prompts
7. Bottom nav shows Home / Players / History when no session; Schedule / Match / Standings when session active
8. Players page: add player with optional photo, stats appear after sessions are saved to history

- [ ] **Step 5: Commit**

```bash
git add src/App.tsx src/components/BottomNav.tsx
git commit -m "feat: /players route and Players tab in bottom nav (feature 5/6 routing)"
```

---

## Final

- [ ] **Run full build to confirm no TypeScript errors**

```bash
npm run build
```
Expected: Build succeeds with no errors.

- [ ] **Run full test suite one last time**

```bash
npx vitest run
```
Expected: all tests PASS.
