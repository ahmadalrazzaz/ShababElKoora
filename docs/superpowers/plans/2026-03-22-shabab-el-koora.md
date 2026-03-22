# Shabab El Koora Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Build a mobile-first React web app for managing weekly casual soccer matches — player setup, team generation, round-robin scheduling, live referee mode with timer and goal logging, standings, and session history.

**Architecture:** React 18 + Vite + TypeScript SPA with Zustand for global state, React Router v6 for navigation, Tailwind CSS for styling. A `persistence/` adapter layer isolates localStorage from the store. All game logic lives in pure utility functions that are independently testable with Vitest. Timer state is stored in the session store; `Match.elapsedSeconds` is only written on pause/end (not every tick) — the MatchPage computes live display time from `Date.now()`.

**Tech Stack:** React 18, Vite 5, TypeScript, Zustand, React Router v6, Tailwind CSS v3, date-fns, Vitest

---

## File Map

```
src/
  types/index.ts                     # All TS interfaces
  persistence/
    adapter.ts                       # PersistenceAdapter interface
    localStorage.ts                  # localStorage implementation
  utils/
    id.ts                            # generateId()
    teamBalancer.ts                  # balanceTeams()
    teamBalancer.test.ts
    roundRobin.ts                    # generateMatches()
    roundRobin.test.ts
    standingsCalculator.ts           # calculateStandings()
    standingsCalculator.test.ts
  store/
    themeStore.ts
    historyStore.ts
    sessionStore.ts
  components/
    Button.tsx
    PlayerChip.tsx
    BottomSheet.tsx
    TeamCard.tsx
    MatchCard.tsx
    GoalLogItem.tsx
    StandingsTable.tsx
    TimerDisplay.tsx
    ScoreControl.tsx
    BottomNav.tsx
    TopBar.tsx
  pages/
    HomePage.tsx
    SetupPage.tsx
    TeamsPage.tsx
    SchedulePage.tsx
    MatchPage.tsx
    StandingsPage.tsx
    HistoryPage.tsx
    HistoryDetailPage.tsx
  App.tsx
  main.tsx
  index.css
  test-setup.ts
vite.config.ts
tailwind.config.js
tsconfig.json
index.html
```

---

## Task 1: Project Scaffold

**Files:**
- Create: `package.json`, `vite.config.ts`, `tailwind.config.js`, `tsconfig.json`, `index.html`, `src/main.tsx`, `src/App.tsx`, `src/index.css`, `src/test-setup.ts`

- [ ] **Step 1: Scaffold the project**

Run from `C:\Users\hamoo\Desktop\ClaudeCode\ShababElKoora`:
```bash
npm create vite@latest . -- --template react-ts
```
When prompted "Current directory is not empty", select **"Ignore files and continue"**.

- [ ] **Step 2: Install dependencies**

```bash
npm install
npm install zustand react-router-dom date-fns
npm install -D vitest @vitest/coverage-v8 @testing-library/react @testing-library/jest-dom jsdom
npm install -D tailwindcss postcss autoprefixer
npx tailwindcss init -p
```

- [ ] **Step 3: Configure Vite + Vitest**

Replace `vite.config.ts` with:
```ts
import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

export default defineConfig({
  plugins: [react()],
  test: {
    globals: true,
    environment: 'jsdom',
    setupFiles: './src/test-setup.ts',
  },
})
```

- [ ] **Step 4: Configure Tailwind**

Replace `tailwind.config.js` with:
```js
/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  darkMode: 'class',
  theme: {
    extend: {
      colors: {
        bg: 'var(--bg)',
        surface: 'var(--surface)',
        'text-primary': 'var(--text-primary)',
        border: 'var(--border)',
        primary: '#22c55e',
        danger: '#ef4444',
        muted: '#6b7280',
      },
      fontFamily: {
        sans: ['Inter', 'sans-serif'],
      },
    },
  },
  plugins: [],
}
```

- [ ] **Step 5: Write `src/index.css`**

```css
@import url('https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700&display=swap');
@tailwind base;
@tailwind components;
@tailwind utilities;

:root {
  --bg: #f5f5f5;
  --surface: #ffffff;
  --text-primary: #0f0f0f;
  --border: #e5e7eb;
}

.dark {
  --bg: #0f0f0f;
  --surface: #1a1a1a;
  --text-primary: #f5f5f5;
  --border: #2a2a2a;
}

* {
  -webkit-tap-highlight-color: transparent;
}

html, body, #root {
  height: 100%;
}
```

- [ ] **Step 6: Write `src/test-setup.ts`**

```ts
import '@testing-library/jest-dom'
```

- [ ] **Step 7: Update `tsconfig.json` — add vitest types**

In `compilerOptions`, add: `"types": ["vitest/globals"]`

- [ ] **Step 8: Write placeholder `src/App.tsx`**

```tsx
export default function App() {
  return <div className="bg-bg min-h-dvh text-text-primary">Shabab El Koora</div>
}
```

- [ ] **Step 9: Write `src/main.tsx`**

```tsx
import React from 'react'
import ReactDOM from 'react-dom/client'
import App from './App.tsx'
import './index.css'

ReactDOM.createRoot(document.getElementById('root')!).render(
  <React.StrictMode>
    <App />
  </React.StrictMode>,
)
```

- [ ] **Step 10: Verify dev server starts**

```bash
npm run dev
```
Expected: server starts at http://localhost:5173, page shows "Shabab El Koora"

- [ ] **Step 11: Verify tests run**

```bash
npm run test -- --run
```
Expected: "No test files found" (no failures)

- [ ] **Step 12: Commit**

```bash
git add -A
git commit -m "feat: scaffold Vite + React + TypeScript + Tailwind + Vitest"
```

---

## Task 2: Types and Persistence Layer

**Files:**
- Create: `src/types/index.ts`, `src/persistence/adapter.ts`, `src/persistence/localStorage.ts`

- [ ] **Step 1: Write `src/types/index.ts`**

```ts
export interface Player {
  id: string
  name: string
}

export interface Team {
  id: string
  name: string
  playerIds: string[]
}

export interface GoalEvent {
  id: string
  matchId: string
  teamId: string
  scorerId?: string
  assisterId?: string
  matchSecond: number
}

export interface Match {
  id: string
  sessionId: string
  homeTeamId: string
  awayTeamId: string
  homeScore: number
  awayScore: number
  status: 'pending' | 'active' | 'overtime' | 'completed'
  durationMinutes: number
  elapsedSeconds: number
  goals: GoalEvent[]
}

export interface Standing {
  teamId: string
  played: number
  wins: number
  draws: number
  losses: number
  goalsFor: number
  goalsAgainst: number
  goalDifference: number
  points: number
}

export interface Session {
  id: string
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

export interface HistoryEntry {
  id: string
  date: string
  playerCount: number
  teamCount: number
  snapshot: Session
}
```

- [ ] **Step 2: Write `src/persistence/adapter.ts`**

```ts
import type { Session, HistoryEntry } from '../types'

export interface PersistenceAdapter {
  loadHistory(): HistoryEntry[]
  saveHistory(entries: HistoryEntry[]): void
  loadActiveSession(): Session | null
  saveActiveSession(session: Session | null): void
  loadTheme(): 'dark' | 'light'
  saveTheme(theme: 'dark' | 'light'): void
}
```

- [ ] **Step 3: Write `src/persistence/localStorage.ts`**

```ts
import type { PersistenceAdapter } from './adapter'
import type { Session, HistoryEntry } from '../types'

const KEYS = {
  HISTORY: 'sek_history',
  SESSION: 'sek_session',
  THEME: 'sek_theme',
} as const

function safeGet<T>(key: string): T | null {
  try {
    const raw = localStorage.getItem(key)
    return raw ? (JSON.parse(raw) as T) : null
  } catch {
    return null
  }
}

function safeSave(key: string, value: unknown): void {
  try {
    localStorage.setItem(key, JSON.stringify(value))
  } catch {
    // Storage full or unavailable — fail silently
  }
}

export const localStorageAdapter: PersistenceAdapter = {
  loadHistory: () => safeGet<HistoryEntry[]>(KEYS.HISTORY) ?? [],
  saveHistory: (entries) => safeSave(KEYS.HISTORY, entries),
  loadActiveSession: () => safeGet<Session>(KEYS.SESSION),
  saveActiveSession: (session) => {
    if (session === null) {
      localStorage.removeItem(KEYS.SESSION)
    } else {
      safeSave(KEYS.SESSION, session)
    }
  },
  loadTheme: () => safeGet<'dark' | 'light'>(KEYS.THEME) ?? 'dark',
  saveTheme: (theme) => safeSave(KEYS.THEME, theme),
}
```

- [ ] **Step 4: Commit**

```bash
git add src/types/index.ts src/persistence/adapter.ts src/persistence/localStorage.ts
git commit -m "feat: add types and localStorage persistence adapter"
```

---

## Task 3: Utility — ID and Team Balancer

**Files:**
- Create: `src/utils/id.ts`, `src/utils/teamBalancer.ts`, `src/utils/teamBalancer.test.ts`

- [ ] **Step 1: Write `src/utils/id.ts`**

```ts
export function generateId(): string {
  return crypto.randomUUID()
}
```

- [ ] **Step 2: Write the failing test `src/utils/teamBalancer.test.ts`**

```ts
import { describe, it, expect } from 'vitest'
import { balanceTeams } from './teamBalancer'
import type { Player } from '../types'

const players10: Player[] = Array.from({ length: 10 }, (_, i) => ({
  id: `p${i}`,
  name: `Player ${i}`,
}))

describe('balanceTeams', () => {
  it('creates the correct number of teams', () => {
    expect(balanceTeams(players10, 2)).toHaveLength(2)
    expect(balanceTeams(players10, 4)).toHaveLength(4)
  })

  it('distributes all players across teams', () => {
    const teams = balanceTeams(players10, 3)
    const allIds = teams.flatMap(t => t.playerIds)
    expect(allIds).toHaveLength(10)
    players10.forEach(p => expect(allIds).toContain(p.id))
  })

  it('balances team sizes to within 1 player', () => {
    const teams = balanceTeams(players10, 3)
    const sizes = teams.map(t => t.playerIds.length)
    expect(Math.max(...sizes) - Math.min(...sizes)).toBeLessThanOrEqual(1)
  })

  it('uses default team names (Team 1, Team 2, ...)', () => {
    const teams = balanceTeams(players10, 2)
    expect(teams[0].name).toBe('Team 1')
    expect(teams[1].name).toBe('Team 2')
  })

  it('preserves provided team names on reroll', () => {
    const teams = balanceTeams(players10, 2, ['Reds', 'Blues'])
    expect(teams[0].name).toBe('Reds')
    expect(teams[1].name).toBe('Blues')
  })

  it('each team gets a unique id', () => {
    const teams = balanceTeams(players10, 2)
    expect(teams[0].id).not.toBe(teams[1].id)
  })
})
```

- [ ] **Step 3: Run test to confirm it fails**

```bash
npm run test -- --run src/utils/teamBalancer.test.ts
```
Expected: FAIL — "Cannot find module './teamBalancer'"

- [ ] **Step 4: Write `src/utils/teamBalancer.ts`**

```ts
import type { Player, Team } from '../types'
import { generateId } from './id'

function shuffle<T>(arr: T[]): T[] {
  const a = [...arr]
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1))
    ;[a[i], a[j]] = [a[j], a[i]]
  }
  return a
}

export function balanceTeams(
  players: Player[],
  teamCount: number,
  existingTeamNames?: string[]
): Team[] {
  const shuffled = shuffle(players)
  const teams: Team[] = Array.from({ length: teamCount }, (_, i) => ({
    id: generateId(),
    name: existingTeamNames?.[i] ?? `Team ${i + 1}`,
    playerIds: [],
  }))
  shuffled.forEach((player, idx) => {
    teams[idx % teamCount].playerIds.push(player.id)
  })
  return teams
}
```

- [ ] **Step 5: Run tests to confirm they pass**

```bash
npm run test -- --run src/utils/teamBalancer.test.ts
```
Expected: all 6 tests PASS

- [ ] **Step 6: Commit**

```bash
git add src/utils/id.ts src/utils/teamBalancer.ts src/utils/teamBalancer.test.ts
git commit -m "feat: add id generator and team balancer utility"
```

---

## Task 4: Utility — Round-Robin Scheduler

**Files:**
- Create: `src/utils/roundRobin.ts`, `src/utils/roundRobin.test.ts`

- [ ] **Step 1: Write the failing test `src/utils/roundRobin.test.ts`**

```ts
import { describe, it, expect } from 'vitest'
import { generateRoundRobinRounds, generateMatches } from './roundRobin'

describe('generateRoundRobinRounds', () => {
  it('produces N-1 rounds for N even teams', () => {
    expect(generateRoundRobinRounds(['A', 'B', 'C', 'D'])).toHaveLength(3)
  })

  it('each pair of teams appears exactly once in a full cycle (4 teams)', () => {
    const rounds = generateRoundRobinRounds(['A', 'B', 'C', 'D'])
    const pairs = rounds.flat().map(([a, b]) => [a, b].sort().join('-'))
    const expected = ['A-B', 'A-C', 'A-D', 'B-C', 'B-D', 'C-D']
    expect(pairs.sort()).toEqual(expected.sort())
  })

  it('handles 2 teams', () => {
    const rounds = generateRoundRobinRounds(['A', 'B'])
    expect(rounds).toHaveLength(1)
    expect(rounds[0]).toHaveLength(1)
    expect(rounds[0][0]).toEqual(['A', 'B'])
  })

  it('handles 3 teams (odd — uses BYE)', () => {
    const rounds = generateRoundRobinRounds(['A', 'B', 'C'])
    // 3 teams + 1 BYE = 4, so 3 rounds with 1 real match each
    expect(rounds).toHaveLength(3)
    rounds.flat().forEach(([a, b]) => {
      expect(a).not.toBe('__BYE__')
      expect(b).not.toBe('__BYE__')
    })
  })
})

describe('generateMatches', () => {
  it('generates exactly matchCount matches', () => {
    expect(generateMatches('s1', ['A', 'B', 'C', 'D'], 10, 10)).toHaveLength(10)
  })

  it('generates fewer than one full round if matchCount is low', () => {
    expect(generateMatches('s1', ['A', 'B', 'C', 'D'], 2, 10)).toHaveLength(2)
  })

  it('sets durationMinutes from minutesPerMatch', () => {
    generateMatches('s1', ['A', 'B'], 3, 15).forEach(m => {
      expect(m.durationMinutes).toBe(15)
    })
  })

  it('all matches start as pending with 0 scores and empty goals', () => {
    generateMatches('s1', ['A', 'B'], 3, 10).forEach(m => {
      expect(m.status).toBe('pending')
      expect(m.homeScore).toBe(0)
      expect(m.awayScore).toBe(0)
      expect(m.goals).toHaveLength(0)
    })
  })

  it('each match has a unique id', () => {
    const matches = generateMatches('s1', ['A', 'B'], 5, 10)
    const ids = matches.map(m => m.id)
    expect(new Set(ids).size).toBe(5)
  })
})
```

- [ ] **Step 2: Run test to confirm it fails**

```bash
npm run test -- --run src/utils/roundRobin.test.ts
```
Expected: FAIL

- [ ] **Step 3: Write `src/utils/roundRobin.ts`**

```ts
import type { Match } from '../types'
import { generateId } from './id'

export function generateRoundRobinRounds(teamIds: string[]): [string, string][][] {
  const teams = [...teamIds]
  if (teams.length % 2 !== 0) teams.push('__BYE__')
  const n = teams.length
  const rounds: [string, string][][] = []

  for (let round = 0; round < n - 1; round++) {
    const matches: [string, string][] = []
    for (let i = 0; i < n / 2; i++) {
      const home = teams[i]
      const away = teams[n - 1 - i]
      if (home !== '__BYE__' && away !== '__BYE__') {
        matches.push([home, away])
      }
    }
    rounds.push(matches)
    // Rotate: fix teams[0], rotate the rest clockwise
    const last = teams[n - 1]
    teams.splice(1, 0, last)
    teams.splice(n, 1)
  }

  return rounds
}

export function generateMatches(
  sessionId: string,
  teamIds: string[],
  matchCount: number,
  minutesPerMatch: number
): Match[] {
  const rounds = generateRoundRobinRounds(teamIds)
  const pairs: [string, string][] = []
  let roundIdx = 0

  while (pairs.length < matchCount) {
    const round = rounds[roundIdx % rounds.length]
    for (const pair of round) {
      if (pairs.length >= matchCount) break
      pairs.push(pair)
    }
    roundIdx++
  }

  return pairs.map(([homeTeamId, awayTeamId]) => ({
    id: generateId(),
    sessionId,
    homeTeamId,
    awayTeamId,
    homeScore: 0,
    awayScore: 0,
    status: 'pending' as const,
    durationMinutes: minutesPerMatch,
    elapsedSeconds: 0,
    goals: [],
  }))
}
```

- [ ] **Step 4: Run tests to confirm they pass**

```bash
npm run test -- --run src/utils/roundRobin.test.ts
```
Expected: all 9 tests PASS

- [ ] **Step 5: Commit**

```bash
git add src/utils/roundRobin.ts src/utils/roundRobin.test.ts
git commit -m "feat: add round-robin match scheduler utility"
```

---

## Task 5: Utility — Standings Calculator

**Files:**
- Create: `src/utils/standingsCalculator.ts`, `src/utils/standingsCalculator.test.ts`

- [ ] **Step 1: Write the failing test `src/utils/standingsCalculator.test.ts`**

```ts
import { describe, it, expect } from 'vitest'
import { calculateStandings } from './standingsCalculator'
import type { Team, Match } from '../types'

const teams: Team[] = [
  { id: 'A', name: 'Alpha', playerIds: [] },
  { id: 'B', name: 'Beta', playerIds: [] },
  { id: 'C', name: 'Gamma', playerIds: [] },
]

function makeMatch(
  homeId: string,
  awayId: string,
  homeScore: number,
  awayScore: number,
  status: Match['status'] = 'completed'
): Match {
  return {
    id: `${homeId}${awayId}`,
    sessionId: 's1',
    homeTeamId: homeId,
    awayTeamId: awayId,
    homeScore,
    awayScore,
    status,
    durationMinutes: 10,
    elapsedSeconds: 600,
    goals: [],
  }
}

describe('calculateStandings', () => {
  it('returns an entry for every team', () => {
    const standings = calculateStandings(teams, [])
    expect(standings).toHaveLength(3)
  })

  it('awards 3 points and 1 win for the winning team', () => {
    const standings = calculateStandings(teams, [makeMatch('A', 'B', 2, 0)])
    const a = standings.find(s => s.teamId === 'A')!
    expect(a.points).toBe(3)
    expect(a.wins).toBe(1)
    expect(a.losses).toBe(0)
  })

  it('awards 0 points and 1 loss for the losing team', () => {
    const standings = calculateStandings(teams, [makeMatch('A', 'B', 2, 0)])
    const b = standings.find(s => s.teamId === 'B')!
    expect(b.points).toBe(0)
    expect(b.losses).toBe(1)
  })

  it('awards 1 point each for a draw', () => {
    const standings = calculateStandings(teams, [makeMatch('A', 'B', 1, 1)])
    const a = standings.find(s => s.teamId === 'A')!
    const b = standings.find(s => s.teamId === 'B')!
    expect(a.points).toBe(1)
    expect(a.draws).toBe(1)
    expect(b.points).toBe(1)
    expect(b.draws).toBe(1)
  })

  it('tracks goals for, against, and difference', () => {
    const standings = calculateStandings(teams, [makeMatch('A', 'B', 3, 1)])
    const a = standings.find(s => s.teamId === 'A')!
    expect(a.goalsFor).toBe(3)
    expect(a.goalsAgainst).toBe(1)
    expect(a.goalDifference).toBe(2)
  })

  it('ignores pending and active matches', () => {
    const standings = calculateStandings(teams, [
      makeMatch('A', 'B', 2, 0, 'pending'),
      makeMatch('A', 'C', 1, 1, 'active'),
    ])
    standings.forEach(s => expect(s.played).toBe(0))
  })

  it('sorts by points desc, then GD desc, then GF desc', () => {
    const matches = [
      makeMatch('A', 'B', 2, 0), // A 3pts, B 0pts
      makeMatch('A', 'C', 1, 1), // A 1pt, C 1pt
    ]
    const standings = calculateStandings(teams, matches)
    expect(standings[0].teamId).toBe('A') // 4pts
  })

  it('uses team name as final tiebreaker (alphabetical)', () => {
    // B and C each have 0 pts, 0 GD, 0 GF — sort alphabetically
    const standings = calculateStandings(teams, [makeMatch('A', 'B', 0, 0)])
    const bIdx = standings.findIndex(s => s.teamId === 'B')
    const cIdx = standings.findIndex(s => s.teamId === 'C')
    // 'Beta' < 'Gamma'
    expect(bIdx).toBeLessThan(cIdx)
  })
})
```

- [ ] **Step 2: Run test to confirm it fails**

```bash
npm run test -- --run src/utils/standingsCalculator.test.ts
```
Expected: FAIL

- [ ] **Step 3: Write `src/utils/standingsCalculator.ts`**

```ts
import type { Match, Standing, Team } from '../types'

export function calculateStandings(teams: Team[], matches: Match[]): Standing[] {
  const completed = matches.filter(m => m.status === 'completed')
  const teamNameMap = new Map(teams.map(t => [t.id, t.name]))

  const map = new Map<string, Standing>(
    teams.map(t => [
      t.id,
      {
        teamId: t.id,
        played: 0,
        wins: 0,
        draws: 0,
        losses: 0,
        goalsFor: 0,
        goalsAgainst: 0,
        goalDifference: 0,
        points: 0,
      },
    ])
  )

  for (const match of completed) {
    const home = map.get(match.homeTeamId)!
    const away = map.get(match.awayTeamId)!

    home.played++
    away.played++
    home.goalsFor += match.homeScore
    home.goalsAgainst += match.awayScore
    away.goalsFor += match.awayScore
    away.goalsAgainst += match.homeScore

    if (match.homeScore > match.awayScore) {
      home.wins++
      home.points += 3
      away.losses++
    } else if (match.homeScore < match.awayScore) {
      away.wins++
      away.points += 3
      home.losses++
    } else {
      home.draws++
      home.points++
      away.draws++
      away.points++
    }
  }

  return Array.from(map.values())
    .map(s => ({ ...s, goalDifference: s.goalsFor - s.goalsAgainst }))
    .sort((a, b) => {
      if (b.points !== a.points) return b.points - a.points
      if (b.goalDifference !== a.goalDifference) return b.goalDifference - a.goalDifference
      if (b.goalsFor !== a.goalsFor) return b.goalsFor - a.goalsFor
      return (teamNameMap.get(a.teamId) ?? '').localeCompare(teamNameMap.get(b.teamId) ?? '')
    })
}
```

- [ ] **Step 4: Run tests to confirm they pass**

```bash
npm run test -- --run src/utils/standingsCalculator.test.ts
```
Expected: all 8 tests PASS

- [ ] **Step 5: Run all tests**

```bash
npm run test -- --run
```
Expected: all tests PASS

- [ ] **Step 6: Commit**

```bash
git add src/utils/standingsCalculator.ts src/utils/standingsCalculator.test.ts
git commit -m "feat: add standings calculator utility"
```

---

## Task 6: Zustand Stores

**Files:**
- Create: `src/store/themeStore.ts`, `src/store/historyStore.ts`, `src/store/sessionStore.ts`

- [ ] **Step 1: Write `src/store/themeStore.ts`**

```ts
import { create } from 'zustand'
import { localStorageAdapter } from '../persistence/localStorage'

interface ThemeState {
  theme: 'dark' | 'light'
  toggleTheme: () => void
}

export const useThemeStore = create<ThemeState>((set) => ({
  theme: localStorageAdapter.loadTheme(),
  toggleTheme: () =>
    set((state) => {
      const next = state.theme === 'dark' ? 'light' : 'dark'
      localStorageAdapter.saveTheme(next)
      return { theme: next }
    }),
}))
```

- [ ] **Step 2: Write `src/store/historyStore.ts`**

```ts
import { create } from 'zustand'
import { localStorageAdapter } from '../persistence/localStorage'
import type { HistoryEntry } from '../types'

interface HistoryState {
  entries: HistoryEntry[]
  addEntry: (entry: HistoryEntry) => void
}

export const useHistoryStore = create<HistoryState>((set) => ({
  entries: localStorageAdapter.loadHistory(),
  addEntry: (entry) =>
    set((state) => {
      const next = [entry, ...state.entries]
      localStorageAdapter.saveHistory(next)
      return { entries: next }
    }),
}))
```

- [ ] **Step 3: Write `src/store/sessionStore.ts`**

```ts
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
  session: Session | null
  activeMatchId: string | null
  timerStatus: 'idle' | 'running' | 'paused'
  timerStartedAt: number | null

  createSession: (setup: SessionSetup) => void
  rerollTeams: () => void
  movePlayer: (playerId: string, toTeamId: string) => void
  renameTeam: (teamId: string, name: string) => void
  confirmTeams: () => void
  startMatch: (matchId: string) => void
  pauseTimer: () => void
  resumeTimer: () => void
  syncElapsed: (elapsedSeconds: number) => void
  setOvertime: (matchId: string) => void
  logGoal: (teamId: string, scorerId?: string, assisterId?: string, liveElapsed?: number) => void
  removeLastGoal: (teamId: string) => void
  endMatch: () => void
  endSession: () => HistoryEntry
}

function persist(session: Session | null) {
  localStorageAdapter.saveActiveSession(session)
}

export const useSessionStore = create<SessionState>((set, get) => ({
  session: localStorageAdapter.loadActiveSession(),
  activeMatchId: null,
  timerStatus: 'idle',
  timerStartedAt: null,

  createSession: (setup) => {
    const id = generateId()
    const teams = balanceTeams(setup.players, setup.teamCount)
    const session: Session = {
      id,
      date: format(new Date(), 'yyyy-MM-dd'),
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
    persist(session)
    set({ session, activeMatchId: null, timerStatus: 'idle', timerStartedAt: null })
  },

  rerollTeams: () => {
    const { session } = get()
    if (!session) return
    const existingNames = session.teams.map(t => t.name)
    const teams = balanceTeams(session.players, session.teamCount, existingNames)
    const next = { ...session, teams, matches: [] }
    persist(next)
    set({ session: next })
  },

  movePlayer: (playerId, toTeamId) => {
    const { session } = get()
    if (!session) return
    const teams = session.teams.map(team => ({
      ...team,
      playerIds: team.id === toTeamId
        ? [...team.playerIds.filter(id => id !== playerId), playerId]
        : team.playerIds.filter(id => id !== playerId),
    }))
    const next = { ...session, teams }
    persist(next)
    set({ session: next })
  },

  renameTeam: (teamId, name) => {
    const { session } = get()
    if (!session) return
    const teams = session.teams.map(t => t.id === teamId ? { ...t, name } : t)
    const next = { ...session, teams }
    persist(next)
    set({ session: next })
  },

  confirmTeams: () => {
    const { session } = get()
    if (!session) return
    const matches = generateMatches(
      session.id,
      session.teams.map(t => t.id),
      session.matchCount,
      session.minutesPerMatch
    )
    const standings = calculateStandings(session.teams, matches)
    const next = { ...session, matches, standings }
    persist(next)
    set({ session: next })
  },

  startMatch: (matchId) => {
    const { session } = get()
    if (!session) return
    const matches = session.matches.map(m =>
      m.id === matchId ? { ...m, status: 'active' as const } : m
    )
    const next = { ...session, matches }
    persist(next)
    set({
      session: next,
      activeMatchId: matchId,
      timerStatus: 'running',
      timerStartedAt: Date.now(),
    })
  },

  pauseTimer: () => {
    const { session, activeMatchId, timerStartedAt } = get()
    if (!session || !activeMatchId || !timerStartedAt) return
    const extra = Math.floor((Date.now() - timerStartedAt) / 1000)
    const matches = session.matches.map(m =>
      m.id === activeMatchId
        ? { ...m, elapsedSeconds: m.elapsedSeconds + extra }
        : m
    )
    const next = { ...session, matches }
    persist(next)
    set({ session: next, timerStatus: 'paused', timerStartedAt: null })
  },

  resumeTimer: () => {
    set({ timerStatus: 'running', timerStartedAt: Date.now() })
  },

  syncElapsed: (elapsedSeconds) => {
    const { session, activeMatchId } = get()
    if (!session || !activeMatchId) return
    const matches = session.matches.map(m =>
      m.id === activeMatchId ? { ...m, elapsedSeconds } : m
    )
    set({ session: { ...session, matches } })
  },

  setOvertime: (matchId) => {
    const { session } = get()
    if (!session) return
    const matches = session.matches.map(m =>
      m.id === matchId && m.status === 'active' ? { ...m, status: 'overtime' as const } : m
    )
    const next = { ...session, matches }
    persist(next)
    set({ session: next })
    // Vibrate if supported
    if ('vibrate' in navigator) navigator.vibrate([200, 100, 200])
  },

  logGoal: (teamId, scorerId, assisterId, liveElapsed?: number) => {
    const { session, activeMatchId, timerStartedAt } = get()
    if (!session || !activeMatchId) return
    const match = session.matches.find(m => m.id === activeMatchId)
    if (!match) return
    // Use live elapsed if provided (from MatchPage interval), otherwise fall back to stored value
    const currentSecond = liveElapsed ?? (
      timerStartedAt
        ? match.elapsedSeconds + Math.floor((Date.now() - timerStartedAt) / 1000)
        : match.elapsedSeconds
    )
    const goal: GoalEvent = {
      id: generateId(),
      matchId: activeMatchId,
      teamId,
      scorerId,
      assisterId,
      matchSecond: currentSecond,
    }
    const isHome = match.homeTeamId === teamId
    const matches = session.matches.map(m =>
      m.id === activeMatchId
        ? {
            ...m,
            homeScore: isHome ? m.homeScore + 1 : m.homeScore,
            awayScore: !isHome ? m.awayScore + 1 : m.awayScore,
            goals: [...m.goals, goal],
          }
        : m
    )
    const standings = calculateStandings(session.teams, matches)
    const next = { ...session, matches, standings }
    persist(next)
    set({ session: next })
  },

  removeLastGoal: (teamId) => {
    const { session, activeMatchId } = get()
    if (!session || !activeMatchId) return
    const match = session.matches.find(m => m.id === activeMatchId)
    if (!match) return
    const teamGoals = match.goals.filter(g => g.teamId === teamId)
    if (teamGoals.length === 0) return
    const lastGoalId = teamGoals[teamGoals.length - 1].id
    const isHome = match.homeTeamId === teamId
    const matches = session.matches.map(m =>
      m.id === activeMatchId
        ? {
            ...m,
            homeScore: isHome ? Math.max(0, m.homeScore - 1) : m.homeScore,
            awayScore: !isHome ? Math.max(0, m.awayScore - 1) : m.awayScore,
            goals: m.goals.filter(g => g.id !== lastGoalId),
          }
        : m
    )
    const standings = calculateStandings(session.teams, matches)
    const next = { ...session, matches, standings }
    persist(next)
    set({ session: next })
  },

  endMatch: () => {
    const { session, activeMatchId, timerStartedAt, timerStatus } = get()
    if (!session || !activeMatchId) return
    // Freeze elapsed if still running
    let extra = 0
    if (timerStatus === 'running' && timerStartedAt) {
      extra = Math.floor((Date.now() - timerStartedAt) / 1000)
    }
    const matches = session.matches.map(m =>
      m.id === activeMatchId
        ? {
            ...m,
            status: 'completed' as const,
            elapsedSeconds: m.elapsedSeconds + extra,
          }
        : m
    )
    const standings = calculateStandings(session.teams, matches)
    const next = { ...session, matches, standings }
    persist(next)
    set({ session: next, activeMatchId: null, timerStatus: 'idle', timerStartedAt: null })
  },

  endSession: () => {
    const { session } = get()
    if (!session) throw new Error('No active session')
    const entry: HistoryEntry = {
      id: generateId(),
      date: session.date,
      playerCount: session.players.length,
      teamCount: session.teamCount,
      snapshot: session,
    }
    localStorageAdapter.saveActiveSession(null)
    set({ session: null, activeMatchId: null, timerStatus: 'idle', timerStartedAt: null })
    return entry
  },
}))
```

- [ ] **Step 4: Commit**

```bash
git add src/store/themeStore.ts src/store/historyStore.ts src/store/sessionStore.ts
git commit -m "feat: add Zustand stores for theme, history, and session"
```

---

## Task 7: App Shell — Router, Theme, CSS

**Files:**
- Modify: `src/App.tsx`, `src/main.tsx`

- [ ] **Step 1: Update `src/App.tsx`**

```tsx
import { useEffect } from 'react'
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom'
import { useThemeStore } from './store/themeStore'
import HomePage from './pages/HomePage'
import SetupPage from './pages/SetupPage'
import TeamsPage from './pages/TeamsPage'
import SchedulePage from './pages/SchedulePage'
import MatchPage from './pages/MatchPage'
import StandingsPage from './pages/StandingsPage'
import HistoryPage from './pages/HistoryPage'
import HistoryDetailPage from './pages/HistoryDetailPage'

export default function App() {
  const { theme } = useThemeStore()

  useEffect(() => {
    document.documentElement.classList.toggle('dark', theme === 'dark')
  }, [theme])

  return (
    <BrowserRouter>
      <div className="bg-bg min-h-dvh text-text-primary font-sans">
        <Routes>
          <Route path="/" element={<HomePage />} />
          <Route path="/session/setup" element={<SetupPage />} />
          <Route path="/session/teams" element={<TeamsPage />} />
          <Route path="/session/schedule" element={<SchedulePage />} />
          <Route path="/session/match/:matchId" element={<MatchPage />} />
          <Route path="/session/standings" element={<StandingsPage />} />
          <Route path="/history" element={<HistoryPage />} />
          <Route path="/history/:id" element={<HistoryDetailPage />} />
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </div>
    </BrowserRouter>
  )
}
```

- [ ] **Step 2: Create stub page files so App.tsx compiles**

Create each page file with a minimal placeholder:
```tsx
// src/pages/HomePage.tsx
export default function HomePage() { return <div>Home</div> }
// Repeat for SetupPage, TeamsPage, SchedulePage, MatchPage, StandingsPage,
// HistoryPage, HistoryDetailPage (one line each, unique export name)
```

- [ ] **Step 3: Verify app compiles and routes work**

```bash
npm run dev
```
Navigate to each route — each should render the stub page with no errors.

- [ ] **Step 4: Commit**

```bash
git add src/App.tsx src/pages/
git commit -m "feat: add router, theme integration, and page stubs"
```

---

## Task 8: Base UI Components

**Files:**
- Create: `src/components/Button.tsx`, `src/components/PlayerChip.tsx`, `src/components/BottomSheet.tsx`

- [ ] **Step 1: Write `src/components/Button.tsx`**

```tsx
import { ButtonHTMLAttributes } from 'react'

interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: 'primary' | 'secondary' | 'danger' | 'ghost'
  size?: 'sm' | 'md' | 'lg'
  fullWidth?: boolean
}

const variantClasses = {
  primary: 'bg-primary text-white active:opacity-80',
  secondary: 'bg-surface border border-border text-text-primary active:opacity-70',
  danger: 'bg-danger text-white active:opacity-80',
  ghost: 'text-text-primary active:bg-surface',
}

const sizeClasses = {
  sm: 'px-3 py-1.5 text-sm rounded-lg min-h-[36px]',
  md: 'px-4 py-2.5 text-base rounded-xl min-h-[44px]',
  lg: 'px-6 py-3 text-lg rounded-xl min-h-[52px]',
}

export default function Button({
  variant = 'primary',
  size = 'md',
  fullWidth = false,
  className = '',
  disabled,
  children,
  ...props
}: ButtonProps) {
  return (
    <button
      className={[
        'font-semibold transition-opacity select-none cursor-pointer',
        'disabled:opacity-40 disabled:cursor-not-allowed',
        variantClasses[variant],
        sizeClasses[size],
        fullWidth ? 'w-full' : '',
        className,
      ].join(' ')}
      disabled={disabled}
      {...props}
    >
      {children}
    </button>
  )
}
```

- [ ] **Step 2: Write `src/components/PlayerChip.tsx`**

```tsx
interface PlayerChipProps {
  name: string
  selected?: boolean
  onRemove?: () => void
  onClick?: () => void
}

export default function PlayerChip({ name, selected, onRemove, onClick }: PlayerChipProps) {
  return (
    <span
      onClick={onClick}
      className={[
        'inline-flex items-center gap-1 px-3 py-1.5 rounded-full text-sm font-medium',
        'border transition-colors select-none',
        onClick ? 'cursor-pointer' : '',
        selected
          ? 'bg-primary/20 border-primary text-primary'
          : 'bg-surface border-border text-text-primary',
      ].join(' ')}
    >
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

- [ ] **Step 3: Write `src/components/BottomSheet.tsx`**

```tsx
import { useEffect } from 'react'

interface BottomSheetProps {
  open: boolean
  onClose: () => void
  title?: string
  children: React.ReactNode
}

export default function BottomSheet({ open, onClose, title, children }: BottomSheetProps) {
  useEffect(() => {
    if (!open) return
    const handler = (e: KeyboardEvent) => { if (e.key === 'Escape') onClose() }
    document.addEventListener('keydown', handler)
    return () => document.removeEventListener('keydown', handler)
  }, [open, onClose])

  if (!open) return null

  return (
    <div className="fixed inset-0 z-50 flex items-end" role="dialog" aria-modal="true">
      {/* Backdrop */}
      <div
        className="absolute inset-0 bg-black/50"
        onClick={onClose}
        aria-hidden="true"
      />
      {/* Sheet */}
      <div className="relative w-full bg-surface rounded-t-2xl p-4 pb-8 max-h-[80dvh] overflow-y-auto transition-transform duration-200">
        <div className="w-10 h-1 bg-border rounded-full mx-auto mb-4" />
        {title && (
          <h2 className="text-lg font-semibold mb-4 text-center">{title}</h2>
        )}
        {children}
      </div>
    </div>
  )
}
```

The sheet uses a CSS transition for the slide-up animation. The `className` on the sheet `<div>` uses `transition-transform duration-200` — no extra plugin required.

- [ ] **Step 4: Commit**

```bash
git add src/components/Button.tsx src/components/PlayerChip.tsx src/components/BottomSheet.tsx
git commit -m "feat: add Button, PlayerChip, and BottomSheet components"
```

---

## Task 9: Navigation Components

**Files:**
- Create: `src/components/BottomNav.tsx`, `src/components/TopBar.tsx`

- [ ] **Step 1: Write `src/components/BottomNav.tsx`**

```tsx
import { NavLink, useNavigate } from 'react-router-dom'
import { useSessionStore } from '../store/sessionStore'

// Simple SVG icons inline to avoid any icon library dependency
function ScheduleIcon() {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} className="w-6 h-6">
      <rect x="3" y="4" width="18" height="18" rx="2" />
      <line x1="16" y1="2" x2="16" y2="6" />
      <line x1="8" y1="2" x2="8" y2="6" />
      <line x1="3" y1="10" x2="21" y2="10" />
    </svg>
  )
}

function MatchIcon() {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} className="w-6 h-6">
      <circle cx="12" cy="12" r="10" />
      <path d="M12 2a15.3 15.3 0 0 1 4 10 15.3 15.3 0 0 1-4 10 15.3 15.3 0 0 1-4-10 15.3 15.3 0 0 1 4-10z" />
      <line x1="2" y1="12" x2="22" y2="12" />
    </svg>
  )
}

function StandingsIcon() {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} className="w-6 h-6">
      <line x1="18" y1="20" x2="18" y2="10" />
      <line x1="12" y1="20" x2="12" y2="4" />
      <line x1="6" y1="20" x2="6" y2="14" />
    </svg>
  )
}

function HomeIcon() {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} className="w-6 h-6">
      <path d="M3 9l9-7 9 7v11a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z" />
      <polyline points="9 22 9 12 15 12 15 22" />
    </svg>
  )
}

function HistoryIcon() {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} className="w-6 h-6">
      <polyline points="12 8 12 12 14 14" />
      <path d="M3.05 11a9 9 0 1 1 .5 4m-.5 5v-5h5" />
    </svg>
  )
}

const activeClass = 'text-primary'
const inactiveClass = 'text-muted'

export default function BottomNav() {
  const { session, activeMatchId } = useSessionStore()
  const navigate = useNavigate()

  if (session) {
    // Prefer activeMatchId from store; fall back to the first active match in session
    // (handles app reload mid-match where activeMatchId is reset to null)
    const currentMatch =
      session.matches.find(m => m.id === activeMatchId) ??
      session.matches.find(m => m.status === 'active' || m.status === 'overtime')
    const matchDisabled = !currentMatch

    return (
      <nav className="fixed bottom-0 left-0 right-0 bg-surface border-t border-border z-40">
        <div className="flex justify-around items-center h-16 max-w-lg mx-auto">
          <NavLink
            to="/session/schedule"
            className={({ isActive }) =>
              `flex flex-col items-center gap-0.5 text-xs font-medium ${isActive ? activeClass : inactiveClass}`
            }
          >
            <ScheduleIcon />
            Schedule
          </NavLink>

          <button
            onClick={() => currentMatch && navigate(`/session/match/${currentMatch.id}`)}
            disabled={matchDisabled}
            className={`flex flex-col items-center gap-0.5 text-xs font-medium ${matchDisabled ? 'text-muted/40' : inactiveClass}`}
            aria-label="Current match"
          >
            <MatchIcon />
            Match
          </button>

          <NavLink
            to="/session/standings"
            className={({ isActive }) =>
              `flex flex-col items-center gap-0.5 text-xs font-medium ${isActive ? activeClass : inactiveClass}`
            }
          >
            <StandingsIcon />
            Standings
          </NavLink>
        </div>
      </nav>
    )
  }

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
}
```

- [ ] **Step 2: Write `src/components/TopBar.tsx`**

```tsx
import { useThemeStore } from '../store/themeStore'
import { useSessionStore } from '../store/sessionStore'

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

export default function TopBar({ title }: TopBarProps) {
  const { theme, toggleTheme } = useThemeStore()
  const { session } = useSessionStore()

  const completed = session?.matches.filter(m => m.status === 'completed').length ?? 0
  const total = session?.matches.length ?? 0
  const progress = total > 0 ? (completed / total) * 100 : 0

  return (
    <header className="sticky top-0 bg-surface border-b border-border z-40">
      <div className="flex items-center justify-between px-4 h-14 max-w-lg mx-auto">
        <h1 className="text-base font-semibold truncate">
          {title ?? (session ? `Match ${completed + 1} of ${total}` : 'Shabab El Koora')}
        </h1>
        <button
          onClick={toggleTheme}
          className="p-2 rounded-lg text-muted hover:text-text-primary transition-colors"
          aria-label={`Switch to ${theme === 'dark' ? 'light' : 'dark'} mode`}
        >
          {theme === 'dark' ? <SunIcon /> : <MoonIcon />}
        </button>
      </div>
      {session && total > 0 && (
        <div className="h-1 bg-border">
          <div
            className="h-1 bg-primary transition-all duration-500"
            style={{ width: `${progress}%` }}
          />
        </div>
      )}
    </header>
  )
}
```

- [ ] **Step 3: Update `src/App.tsx` to use layout with TopBar + BottomNav**

Wrap the Routes output in a layout:
```tsx
// Inside the return, replace the div wrapper:
<div className="bg-bg min-h-dvh text-text-primary font-sans">
  <TopBar />
  <main className="pb-20 pt-2 max-w-lg mx-auto px-4">
    <Routes>
      {/* ... routes ... */}
    </Routes>
  </main>
  <BottomNav />
</div>
```
Import `TopBar` and `BottomNav` at the top of `App.tsx`.

- [ ] **Step 4: Commit**

```bash
git add src/components/BottomNav.tsx src/components/TopBar.tsx src/App.tsx
git commit -m "feat: add BottomNav and TopBar navigation components"
```

---

## Task 10: Content Components

**Files:**
- Create: `src/components/TeamCard.tsx`, `src/components/MatchCard.tsx`, `src/components/GoalLogItem.tsx`, `src/components/StandingsTable.tsx`

- [ ] **Step 1: Write `src/components/TeamCard.tsx`**

```tsx
import type { Team, Player } from '../types'
import PlayerChip from './PlayerChip'

interface TeamCardProps {
  team: Team
  players: Player[]
  selectedPlayerId?: string | null
  onPlayerClick?: (playerId: string) => void
  onTeamClick?: () => void
  isDropTarget?: boolean
  onRename?: (name: string) => void
}

export default function TeamCard({
  team,
  players,
  selectedPlayerId,
  onPlayerClick,
  onTeamClick,
  isDropTarget,
  onRename,
}: TeamCardProps) {
  const teamPlayers = players.filter(p => team.playerIds.includes(p.id))

  return (
    <div
      onClick={onTeamClick}
      className={[
        'rounded-2xl border p-4 transition-colors',
        isDropTarget
          ? 'border-primary bg-primary/10'
          : 'border-border bg-surface',
        onTeamClick ? 'cursor-pointer' : '',
      ].join(' ')}
    >
      {onRename ? (
        <input
          className="font-semibold text-base bg-transparent border-b border-transparent focus:border-primary outline-none w-full mb-3"
          defaultValue={team.name}
          onBlur={(e) => onRename(e.target.value.trim() || team.name)}
          aria-label="Team name"
        />
      ) : (
        <h3 className="font-semibold text-base mb-3">{team.name}</h3>
      )}
      <div className="flex flex-wrap gap-2">
        {teamPlayers.map(player => (
          <PlayerChip
            key={player.id}
            name={player.name}
            selected={selectedPlayerId === player.id}
            onClick={onPlayerClick ? () => onPlayerClick(player.id) : undefined}
          />
        ))}
      </div>
    </div>
  )
}
```

- [ ] **Step 2: Write `src/components/MatchCard.tsx`**

```tsx
import type { Match, Team } from '../types'

interface MatchCardProps {
  match: Match
  teams: Team[]
  matchNumber: number
  onPlay?: () => void
}

const statusLabel: Record<Match['status'], string> = {
  pending: 'Upcoming',
  active: 'Live',
  overtime: 'Overtime',
  completed: 'Final',
}

const statusColor: Record<Match['status'], string> = {
  pending: 'text-muted',
  active: 'text-primary',
  overtime: 'text-yellow-500',
  completed: 'text-muted',
}

export default function MatchCard({ match, teams, matchNumber, onPlay }: MatchCardProps) {
  const home = teams.find(t => t.id === match.homeTeamId)
  const away = teams.find(t => t.id === match.awayTeamId)

  return (
    <div className="bg-surface border border-border rounded-2xl p-4 flex items-center gap-3">
      <span className="text-muted text-sm w-8 shrink-0">#{matchNumber}</span>
      <div className="flex-1 flex items-center justify-between gap-2">
        <span className="font-medium text-sm flex-1 truncate">{home?.name}</span>
        <div className="text-center shrink-0">
          {match.status === 'completed' || match.status === 'active' || match.status === 'overtime' ? (
            <span className="font-bold text-lg tabular-nums">
              {match.homeScore} – {match.awayScore}
            </span>
          ) : (
            <span className="text-muted text-sm">vs</span>
          )}
          <div className={`text-xs ${statusColor[match.status]}`}>
            {statusLabel[match.status]}
          </div>
        </div>
        <span className="font-medium text-sm flex-1 text-right truncate">{away?.name}</span>
      </div>
      {onPlay && match.status === 'pending' && (
        <button
          onClick={onPlay}
          className="shrink-0 bg-primary text-white text-sm font-semibold px-3 py-1.5 rounded-lg min-h-[36px]"
        >
          Play
        </button>
      )}
      {match.status === 'active' && onPlay && (
        <button
          onClick={onPlay}
          className="shrink-0 bg-yellow-500 text-white text-sm font-semibold px-3 py-1.5 rounded-lg min-h-[36px]"
        >
          Resume
        </button>
      )}
    </div>
  )
}
```

- [ ] **Step 3: Write `src/components/GoalLogItem.tsx`**

```tsx
import type { GoalEvent, Player } from '../types'

interface GoalLogItemProps {
  goal: GoalEvent
  players: Player[]
  teamName: string
}

function formatTime(seconds: number): string {
  const m = Math.floor(seconds / 60)
  const s = seconds % 60
  return `${m}:${String(s).padStart(2, '0')}`
}

export default function GoalLogItem({ goal, players, teamName }: GoalLogItemProps) {
  const scorer = players.find(p => p.id === goal.scorerId)
  const assister = players.find(p => p.id === goal.assisterId)

  return (
    <div className="flex items-start gap-3 py-2">
      <span className="text-primary font-bold text-sm tabular-nums w-10 shrink-0">
        {formatTime(goal.matchSecond)}'
      </span>
      <div className="flex-1">
        <span className="font-medium text-sm">
          {scorer ? scorer.name : 'Unknown'}{' '}
          <span className="text-muted font-normal">({teamName})</span>
        </span>
        {assister && (
          <div className="text-xs text-muted">Assist: {assister.name}</div>
        )}
      </div>
    </div>
  )
}
```

- [ ] **Step 4: Write `src/components/StandingsTable.tsx`**

```tsx
import type { Standing, Team } from '../types'

interface StandingsTableProps {
  standings: Standing[]
  teams: Team[]
}

export default function StandingsTable({ standings, teams }: StandingsTableProps) {
  const teamMap = new Map(teams.map(t => [t.id, t.name]))

  return (
    <div className="overflow-x-auto rounded-2xl border border-border bg-surface">
      <table className="w-full text-sm" role="table" aria-label="Standings">
        <thead>
          <tr className="border-b border-border text-muted text-xs">
            <th className="text-left px-4 py-3 font-medium">Team</th>
            <th className="text-center px-2 py-3 font-medium w-8">MP</th>
            <th className="text-center px-2 py-3 font-medium w-8">W</th>
            <th className="text-center px-2 py-3 font-medium w-8">D</th>
            <th className="text-center px-2 py-3 font-medium w-8">L</th>
            <th className="text-center px-2 py-3 font-medium w-10">GF</th>
            <th className="text-center px-2 py-3 font-medium w-10">GA</th>
            <th className="text-center px-2 py-3 font-medium w-10">GD</th>
            <th className="text-center px-2 py-3 font-medium w-10 text-primary">Pts</th>
          </tr>
        </thead>
        <tbody>
          {standings.map((s, idx) => (
            <tr
              key={s.teamId}
              className={idx < standings.length - 1 ? 'border-b border-border' : ''}
            >
              <td className="px-4 py-3 font-medium truncate max-w-[120px]">
                {teamMap.get(s.teamId) ?? s.teamId}
              </td>
              <td className="text-center px-2 py-3 tabular-nums">{s.played}</td>
              <td className="text-center px-2 py-3 tabular-nums">{s.wins}</td>
              <td className="text-center px-2 py-3 tabular-nums">{s.draws}</td>
              <td className="text-center px-2 py-3 tabular-nums">{s.losses}</td>
              <td className="text-center px-2 py-3 tabular-nums">{s.goalsFor}</td>
              <td className="text-center px-2 py-3 tabular-nums">{s.goalsAgainst}</td>
              <td className="text-center px-2 py-3 tabular-nums">
                {s.goalDifference > 0 ? `+${s.goalDifference}` : s.goalDifference}
              </td>
              <td className="text-center px-2 py-3 tabular-nums font-bold text-primary">{s.points}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}
```

- [ ] **Step 5: Commit**

```bash
git add src/components/TeamCard.tsx src/components/MatchCard.tsx src/components/GoalLogItem.tsx src/components/StandingsTable.tsx
git commit -m "feat: add TeamCard, MatchCard, GoalLogItem, StandingsTable components"
```

---

## Task 11: Referee Components

**Files:**
- Create: `src/components/TimerDisplay.tsx`, `src/components/ScoreControl.tsx`

- [ ] **Step 1: Write `src/components/TimerDisplay.tsx`**

```tsx
interface TimerDisplayProps {
  totalSeconds: number      // live elapsed seconds (computed by MatchPage)
  durationSeconds: number   // match duration in seconds
  status: 'idle' | 'running' | 'paused'
}

function formatCountdown(remaining: number): string {
  const clamped = Math.max(0, remaining)
  const m = Math.floor(clamped / 60)
  const s = clamped % 60
  return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`
}

function formatOvertime(excess: number): string {
  const m = Math.floor(excess / 60)
  const s = excess % 60
  return `+${m}:${String(s).padStart(2, '0')}`
}

export default function TimerDisplay({ totalSeconds, durationSeconds, status }: TimerDisplayProps) {
  const isOvertime = totalSeconds >= durationSeconds
  const remaining = durationSeconds - totalSeconds
  const overtime = totalSeconds - durationSeconds

  return (
    <div className="flex flex-col items-center gap-1">
      <div className="flex items-center gap-3">
        <span
          className={[
            'text-5xl font-mono font-bold tabular-nums tracking-tight',
            isOvertime ? 'text-yellow-500' : 'text-text-primary',
            status === 'paused' ? 'opacity-60' : '',
          ].join(' ')}
          aria-live="off"
          aria-label={`Timer: ${isOvertime ? formatOvertime(overtime) : formatCountdown(remaining)}`}
        >
          {isOvertime ? formatCountdown(0) : formatCountdown(remaining)}
        </span>
        {isOvertime && (
          <span className="text-yellow-500 font-bold text-lg bg-yellow-500/10 px-2 py-0.5 rounded-lg">
            {formatOvertime(overtime)}
          </span>
        )}
      </div>
      {status === 'paused' && (
        <span className="text-xs text-muted uppercase tracking-wider">Paused</span>
      )}
    </div>
  )
}
```

- [ ] **Step 2: Write `src/components/ScoreControl.tsx`**

```tsx
interface ScoreControlProps {
  teamName: string
  score: number
  onIncrement: () => void
  onDecrement: () => void
  align: 'left' | 'right'
}

export default function ScoreControl({
  teamName,
  score,
  onIncrement,
  onDecrement,
  align,
}: ScoreControlProps) {
  return (
    <div className={`flex flex-col items-center gap-3 flex-1 ${align === 'right' ? '' : ''}`}>
      <span className="text-sm font-medium text-muted text-center truncate w-full text-center px-1">
        {teamName}
      </span>
      <span
        className="text-7xl font-bold tabular-nums leading-none"
        aria-live="polite"
        aria-label={`${teamName} score: ${score}`}
      >
        {score}
      </span>
      <div className="flex gap-3">
        <button
          onClick={onDecrement}
          disabled={score === 0}
          className="w-[72px] h-[72px] rounded-2xl bg-surface border border-border text-2xl font-bold
                     disabled:opacity-30 disabled:cursor-not-allowed active:scale-95 transition-transform
                     flex items-center justify-center"
          aria-label={`${teamName} goal minus`}
        >
          −
        </button>
        <button
          onClick={onIncrement}
          className="w-[72px] h-[72px] rounded-2xl bg-primary text-white text-2xl font-bold
                     active:scale-95 transition-transform flex items-center justify-center"
          aria-label={`${teamName} goal plus`}
        >
          +
        </button>
      </div>
    </div>
  )
}
```

- [ ] **Step 3: Commit**

```bash
git add src/components/TimerDisplay.tsx src/components/ScoreControl.tsx
git commit -m "feat: add TimerDisplay and ScoreControl referee components"
```

---

## Task 12: Home Page

**Files:**
- Modify: `src/pages/HomePage.tsx`

- [ ] **Step 1: Write `src/pages/HomePage.tsx`**

```tsx
import { useNavigate } from 'react-router-dom'
import { useSessionStore } from '../store/sessionStore'
import Button from '../components/Button'
import MatchCard from '../components/MatchCard'

export default function HomePage() {
  const navigate = useNavigate()
  const { session, activeMatchId } = useSessionStore()

  const completedCount = session?.matches.filter(m => m.status === 'completed').length ?? 0
  const totalCount = session?.matches.length ?? 0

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

      {/* Active session card */}
      {session && (
        <div className="bg-surface border border-primary/40 rounded-2xl p-4 flex flex-col gap-3">
          <div className="flex items-center justify-between">
            <h2 className="font-semibold">Session in Progress</h2>
            <span className="text-xs text-muted">{session.date}</span>
          </div>
          <div className="text-sm text-muted">
            {session.players.length} players · {session.teamCount} teams ·{' '}
            {completedCount}/{totalCount} matches done
          </div>
          <div className="flex gap-2">
            <Button
              fullWidth
              onClick={() => navigate('/session/schedule')}
            >
              Continue Session
            </Button>
            {activeMatchId && (
              <Button
                variant="secondary"
                onClick={() => navigate(`/session/match/${activeMatchId}`)}
              >
                Live Match
              </Button>
            )}
          </div>
        </div>
      )}

      {/* Start new session */}
      <Button
        fullWidth
        size="lg"
        variant={session ? 'secondary' : 'primary'}
        onClick={() => navigate('/session/setup')}
      >
        {session ? 'Start New Session' : 'Start Session'}
      </Button>

      <Button
        fullWidth
        variant="ghost"
        onClick={() => navigate('/history')}
      >
        View History
      </Button>
    </div>
  )
}
```

- [ ] **Step 2: Verify in browser — navigate to `/`, see the home page**

- [ ] **Step 3: Commit**

```bash
git add src/pages/HomePage.tsx
git commit -m "feat: implement Home page"
```

---

## Task 13: Setup Page

**Files:**
- Modify: `src/pages/SetupPage.tsx`

- [ ] **Step 1: Write `src/pages/SetupPage.tsx`**

```tsx
import { useState, useRef } from 'react'
import { useNavigate } from 'react-router-dom'
import { useSessionStore } from '../store/sessionStore'
import { generateId } from '../utils/id'
import Button from '../components/Button'
import PlayerChip from '../components/PlayerChip'
import type { Player } from '../types'

export default function SetupPage() {
  const navigate = useNavigate()
  const { createSession } = useSessionStore()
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
```

- [ ] **Step 2: Test the form manually**
- Add 3+ players → works, chips appear with remove ×
- Toggle scheduling modes → form updates
- Tap "Generate Teams" → navigates to `/session/teams`

- [ ] **Step 3: Commit**

```bash
git add src/pages/SetupPage.tsx
git commit -m "feat: implement Setup page with player entry and match config"
```

---

## Task 14: Teams Page

**Files:**
- Modify: `src/pages/TeamsPage.tsx`

- [ ] **Step 1: Write `src/pages/TeamsPage.tsx`**

```tsx
import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { useSessionStore } from '../store/sessionStore'
import Button from '../components/Button'
import TeamCard from '../components/TeamCard'

export default function TeamsPage() {
  const navigate = useNavigate()
  const { session, rerollTeams, movePlayer, renameTeam, confirmTeams } = useSessionStore()
  const [selectedPlayerId, setSelectedPlayerId] = useState<string | null>(null)

  if (!session) {
    navigate('/')
    return null
  }

  function handlePlayerClick(playerId: string) {
    setSelectedPlayerId(prev => prev === playerId ? null : playerId)
  }

  function handleTeamClick(teamId: string) {
    if (!selectedPlayerId) return
    // Don't move to same team
    const currentTeam = session!.teams.find(t => t.playerIds.includes(selectedPlayerId))
    if (currentTeam?.id === teamId) {
      setSelectedPlayerId(null)
      return
    }
    movePlayer(selectedPlayerId, teamId)
    setSelectedPlayerId(null)
  }

  function handleReroll() {
    setSelectedPlayerId(null)
    rerollTeams()
  }

  function handleConfirm() {
    confirmTeams()
    navigate('/session/schedule')
  }

  return (
    <div className="py-4 flex flex-col gap-4">
      <div className="flex items-center justify-between">
        <h2 className="text-xl font-bold">Teams</h2>
        <Button variant="secondary" size="sm" onClick={handleReroll}>
          Reroll
        </Button>
      </div>

      {selectedPlayerId && (
        <div className="bg-primary/10 border border-primary rounded-xl px-4 py-2.5 text-sm text-primary font-medium">
          Tap a team to move{' '}
          <strong>
            {session.players.find(p => p.id === selectedPlayerId)?.name}
          </strong>{' '}
          · Tap elsewhere to cancel
        </div>
      )}

      <div
        className="flex flex-col gap-3"
        onClick={(e) => {
          // Click on empty space = deselect
          if (e.target === e.currentTarget) setSelectedPlayerId(null)
        }}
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

      <Button fullWidth size="lg" onClick={handleConfirm}>
        Lock Teams & View Schedule
      </Button>
    </div>
  )
}
```

- [ ] **Step 2: Test manually**
- Tap a player chip → highlighted
- Tap another team → player moves
- Tap team name → inline edit appears
- Reroll → teams shuffle, names preserved
- "Lock Teams" → navigates to `/session/schedule`

- [ ] **Step 3: Commit**

```bash
git add src/pages/TeamsPage.tsx
git commit -m "feat: implement Teams page with reroll and manual adjustment"
```

---

## Task 15: Schedule Page

**Files:**
- Modify: `src/pages/SchedulePage.tsx`

- [ ] **Step 1: Write `src/pages/SchedulePage.tsx`**

```tsx
import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { useSessionStore } from '../store/sessionStore'
import { useHistoryStore } from '../store/historyStore'
import Button from '../components/Button'
import MatchCard from '../components/MatchCard'

export default function SchedulePage() {
  const navigate = useNavigate()
  const { session, startMatch, endSession } = useSessionStore()
  const { addEntry } = useHistoryStore()
  const [showEndMenu, setShowEndMenu] = useState(false)

  if (!session) {
    navigate('/')
    return null
  }

  const allCompleted = session.matches.every(m => m.status === 'completed')

  function handlePlay(matchId: string) {
    startMatch(matchId)
    navigate(`/session/match/${matchId}`)
  }

  function handleEndSession() {
    const entry = endSession()
    addEntry(entry)
    navigate(`/history/${entry.id}`)
  }

  return (
    <div className="py-4 flex flex-col gap-4">
      <div className="flex items-center justify-between">
        <h2 className="text-xl font-bold">Schedule</h2>
        <button
          onClick={() => setShowEndMenu(m => !m)}
          className="text-muted p-2 rounded-lg"
          aria-label="Session menu"
        >
          ···
        </button>
      </div>

      {showEndMenu && (
        <div className="bg-surface border border-border rounded-xl overflow-hidden">
          <button
            onClick={() => { setShowEndMenu(false); handleEndSession() }}
            className="w-full text-left px-4 py-3 text-danger font-medium hover:bg-danger/5 transition-colors"
          >
            End Session Early
          </button>
        </div>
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
        <Button fullWidth size="lg" onClick={handleEndSession}>
          End Session & Save
        </Button>
      )}
    </div>
  )
}
```

- [ ] **Step 2: Test manually**
- Matches list renders with correct order
- Tapping "Play" starts match and navigates to MatchPage
- "End Session" saves to history and navigates to history detail

- [ ] **Step 3: Commit**

```bash
git add src/pages/SchedulePage.tsx
git commit -m "feat: implement Schedule page"
```

---

## Task 16: Match Page (Referee Mode)

**Files:**
- Modify: `src/pages/MatchPage.tsx`

- [ ] **Step 1: Write `src/pages/MatchPage.tsx`**

```tsx
import { useState, useEffect, useRef } from 'react'
import { useParams, useNavigate } from 'react-router-dom'
import { useSessionStore } from '../store/sessionStore'
import TimerDisplay from '../components/TimerDisplay'
import ScoreControl from '../components/ScoreControl'
import BottomSheet from '../components/BottomSheet'
import GoalLogItem from '../components/GoalLogItem'
import Button from '../components/Button'
import PlayerChip from '../components/PlayerChip'

export default function MatchPage() {
  const { matchId } = useParams<{ matchId: string }>()
  const navigate = useNavigate()
  const {
    session,
    timerStatus,
    timerStartedAt,
    pauseTimer,
    resumeTimer,
    logGoal,
    removeLastGoal,
    endMatch,
    setOvertime,
  } = useSessionStore()

  const match = session?.matches.find(m => m.id === matchId)
  const [liveElapsed, setLiveElapsed] = useState(match?.elapsedSeconds ?? 0)
  const [goalSheet, setGoalSheet] = useState<{ teamId: string } | null>(null)
  const [scorerId, setScorerId] = useState<string | undefined>()
  const [assisterId, setAssisterId] = useState<string | undefined>()
  const overtimeFiredRef = useRef(false)

  useEffect(() => {
    if (!match) return
    overtimeFiredRef.current = match.status === 'overtime' || match.status === 'completed'
  }, [matchId]) // Only reset on matchId change

  useEffect(() => {
    if (!match || timerStatus !== 'running' || !timerStartedAt) {
      setLiveElapsed(match?.elapsedSeconds ?? 0)
      return
    }

    const tick = () => {
      const elapsed = (match.elapsedSeconds) + Math.floor((Date.now() - timerStartedAt) / 1000)
      setLiveElapsed(elapsed)

      // Trigger overtime if just crossed the threshold
      const durationSeconds = match.durationMinutes * 60
      if (elapsed >= durationSeconds && !overtimeFiredRef.current) {
        overtimeFiredRef.current = true
        setOvertime(match.id)
      }
    }

    tick() // Immediate tick
    const interval = setInterval(tick, 500)
    return () => clearInterval(interval)
  }, [timerStatus, timerStartedAt, match?.elapsedSeconds, match?.durationMinutes])

  if (!session || !match) {
    navigate('/session/schedule')
    return null
  }

  const homeTeam = session.teams.find(t => t.id === match.homeTeamId)!
  const awayTeam = session.teams.find(t => t.id === match.awayTeamId)!
  const durationSeconds = match.durationMinutes * 60
  const isRunning = timerStatus === 'running'
  const isPaused = timerStatus === 'paused'
  const isIdle = timerStatus === 'idle'

  const goalTeam = goalSheet
    ? session.teams.find(t => t.id === goalSheet.teamId)
    : null
  const goalTeamPlayers = goalTeam
    ? session.players.filter(p => goalTeam.playerIds.includes(p.id))
    : []

  function handleGoalPress(teamId: string) {
    setScorerId(undefined)
    setAssisterId(undefined)
    setGoalSheet({ teamId })
  }

  function handleConfirmGoal() {
    if (!goalSheet) return
    logGoal(goalSheet.teamId, scorerId, assisterId, liveElapsed)
    setGoalSheet(null)
    setScorerId(undefined)
    setAssisterId(undefined)
  }

  function handleEndMatch() {
    endMatch()
    navigate('/session/schedule')
  }

  return (
    <div className="py-4 flex flex-col gap-6">
      {/* Teams header */}
      <div className="text-center text-sm text-muted font-medium">
        {homeTeam.name} vs {awayTeam.name}
      </div>

      {/* Score controls */}
      <div className="flex items-start gap-4">
        <ScoreControl
          teamName={homeTeam.name}
          score={match.homeScore}
          onIncrement={() => handleGoalPress(homeTeam.id)}
          onDecrement={() => removeLastGoal(homeTeam.id)}
          align="left"
        />
        <div className="flex flex-col items-center pt-10 shrink-0">
          <span className="text-2xl font-bold text-muted">–</span>
        </div>
        <ScoreControl
          teamName={awayTeam.name}
          score={match.awayScore}
          onIncrement={() => handleGoalPress(awayTeam.id)}
          onDecrement={() => removeLastGoal(awayTeam.id)}
          align="right"
        />
      </div>

      {/* Timer */}
      <div className="flex flex-col items-center gap-4">
        <TimerDisplay
          totalSeconds={liveElapsed}
          durationSeconds={durationSeconds}
          status={timerStatus}
        />
        <div className="flex gap-3">
          {isIdle && (
            <Button onClick={resumeTimer} size="lg">Start</Button>
          )}
          {isRunning && (
            <Button onClick={pauseTimer} variant="secondary" size="lg">Pause</Button>
          )}
          {isPaused && (
            <Button onClick={resumeTimer} size="lg">Resume</Button>
          )}
          <Button
            onClick={handleEndMatch}
            variant="danger"
            size="lg"
          >
            End Match
          </Button>
        </div>
      </div>

      {/* Goal log */}
      {match.goals.length > 0 && (
        <div className="bg-surface border border-border rounded-2xl px-4 divide-y divide-border">
          {[...match.goals].reverse().map(goal => {
            const team = session.teams.find(t => t.id === goal.teamId)
            return (
              <GoalLogItem
                key={goal.id}
                goal={goal}
                players={session.players}
                teamName={team?.name ?? ''}
              />
            )
          })}
        </div>
      )}

      {/* Goal attribution sheet */}
      <BottomSheet
        open={!!goalSheet}
        onClose={() => setGoalSheet(null)}
        title="Who scored?"
      >
        <div className="flex flex-col gap-4">
          <div>
            <p className="text-sm text-muted mb-2">Scorer (optional)</p>
            <div className="flex flex-wrap gap-2">
              {goalTeamPlayers.map(p => (
                <PlayerChip
                  key={p.id}
                  name={p.name}
                  selected={scorerId === p.id}
                  onClick={() => setScorerId(prev => prev === p.id ? undefined : p.id)}
                />
              ))}
            </div>
          </div>
          {scorerId && (
            <div>
              <p className="text-sm text-muted mb-2">Assist (optional)</p>
              <div className="flex flex-wrap gap-2">
                {goalTeamPlayers
                  .filter(p => p.id !== scorerId)
                  .map(p => (
                    <PlayerChip
                      key={p.id}
                      name={p.name}
                      selected={assisterId === p.id}
                      onClick={() => setAssisterId(prev => prev === p.id ? undefined : p.id)}
                    />
                  ))}
              </div>
            </div>
          )}
          <div className="flex gap-2 pt-2">
            <Button fullWidth variant="secondary" onClick={() => setGoalSheet(null)}>
              Skip
            </Button>
            <Button fullWidth onClick={handleConfirmGoal}>
              Confirm
            </Button>
          </div>
        </div>
      </BottomSheet>
    </div>
  )
}
```

- [ ] **Step 2: Test the referee flow manually**
- Start match → timer counts down
- Tap (+) → score increments, bottom sheet opens for scorer/assister
- Select scorer, tap Confirm → goal logged with attribution
- Tap Skip → goal logged without attribution
- Tap (−) when score > 0 → last goal removed
- Tap Pause → timer freezes; Resume → continues from where it left off
- Timer hits 0:00 → "+OT" appears, timer keeps going up
- End Match → navigates to schedule, match shows "Final"

- [ ] **Step 3: Commit**

```bash
git add src/pages/MatchPage.tsx
git commit -m "feat: implement Match page (referee mode) with timer and goal logging"
```

---

## Task 17: Standings Page

**Files:**
- Modify: `src/pages/StandingsPage.tsx`

- [ ] **Step 1: Write `src/pages/StandingsPage.tsx`**

```tsx
import { useNavigate } from 'react-router-dom'
import { useSessionStore } from '../store/sessionStore'
import StandingsTable from '../components/StandingsTable'

export default function StandingsPage() {
  const navigate = useNavigate()
  const { session } = useSessionStore()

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
```

- [ ] **Step 2: Test manually** — navigate to `/session/standings` after completing a match, verify table updates

- [ ] **Step 3: Commit**

```bash
git add src/pages/StandingsPage.tsx
git commit -m "feat: implement Standings page"
```

---

## Task 18: History Pages

**Files:**
- Modify: `src/pages/HistoryPage.tsx`, `src/pages/HistoryDetailPage.tsx`

- [ ] **Step 1: Write `src/pages/HistoryPage.tsx`**

```tsx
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
```

- [ ] **Step 2: Write `src/pages/HistoryDetailPage.tsx`**

```tsx
import { useParams, useNavigate } from 'react-router-dom'
import { useHistoryStore } from '../store/historyStore'
import { format, parseISO } from 'date-fns'
import StandingsTable from '../components/StandingsTable'
import MatchCard from '../components/MatchCard'

export default function HistoryDetailPage() {
  const { id } = useParams<{ id: string }>()
  const navigate = useNavigate()
  const { entries } = useHistoryStore()
  const entry = entries.find(e => e.id === id)

  if (!entry) {
    navigate('/history')
    return null
  }

  const { snapshot } = entry

  return (
    <div className="py-4 flex flex-col gap-6">
      {/* Header */}
      <div>
        <h2 className="text-xl font-bold">
          {format(parseISO(entry.date), 'MMMM d, yyyy')}
        </h2>
        <p className="text-muted text-sm mt-1">
          {entry.playerCount} players · {entry.teamCount} teams ·{' '}
          {snapshot.matches.length} matches
        </p>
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
```

- [ ] **Step 3: Test manually** — end a session, navigate to history, view details

- [ ] **Step 4: Run all tests one final time**

```bash
npm run test -- --run
```
Expected: all tests PASS

- [ ] **Step 5: Verify the full user flow end-to-end**
1. Open `/` — see Home
2. Tap "Start Session" → Setup page
3. Add 6 players, pick 2 teams, 5 matches, 10 min each → Generate Teams
4. Reroll teams, rename a team, move a player → Lock Teams
5. Schedule shows 5 matches → tap Play on match 1
6. Start timer → count down → score some goals with attribution
7. Pause → Resume → End Match
8. Back to schedule → match shows Final
9. Repeat for all matches → "End Session & Save" appears → tap it
10. History detail shows teams, matches, final standings

- [ ] **Step 6: Final commit**

```bash
git add src/pages/HistoryPage.tsx src/pages/HistoryDetailPage.tsx src/pages/StandingsPage.tsx
git commit -m "feat: implement History, History Detail, and Standings pages — app complete"
```

---

## Summary

| Task | Deliverable |
|------|-------------|
| 1 | Project scaffold |
| 2 | Types + persistence layer |
| 3 | Team balancer (TDD) |
| 4 | Round-robin scheduler (TDD) |
| 5 | Standings calculator (TDD) |
| 6 | Zustand stores (theme, history, session) |
| 7 | App shell (router, theme, CSS) |
| 8 | Base UI components |
| 9 | Navigation components |
| 10 | Content components |
| 11 | Referee components |
| 12 | Home page |
| 13 | Setup page |
| 14 | Teams page |
| 15 | Schedule page |
| 16 | Match page (referee mode) |
| 17 | Standings page |
| 18 | History pages + final E2E verification |
