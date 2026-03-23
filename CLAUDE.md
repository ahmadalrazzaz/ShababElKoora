# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Commands

```bash
npm run dev          # Start dev server (Vite)
npm run build        # TypeScript check + Vite build
npm test             # Run all tests (vitest)
npx vitest run src/utils/roundRobin.test.ts  # Run a single test file
npm run lint         # ESLint
```

## Tech Stack

React 19 + Vite + TypeScript, React Router v7, Zustand v5, Tailwind CSS v3, date-fns, vitest + @testing-library/react.

## Architecture

**Data flow:** User action → Zustand store action → state update → `localStorageAdapter` writes to localStorage → component re-renders.

**Persistence layer** (`src/persistence/`): All storage goes through the `PersistenceAdapter` interface (`adapter.ts`). The concrete implementation is `localStorage.ts`. Stores import only the interface — swap to an API adapter without touching stores or components.

**Stores** (`src/store/`):
- `sessionStore.ts` — manages the active session: players, teams, matches, timer state (`timerStatus`, `timerStartedAt`, `activeMatchId`). Timer state lives at store root (not per-session) since only one match runs at a time. `syncElapsed` intentionally skips `persist()` to avoid a localStorage write on every timer tick.
- `historyStore.ts` — manages past `HistoryEntry[]`, each holding a full session snapshot.
- `themeStore.ts` — dark/light toggle persisted to localStorage.

**Session lifecycle:** SetupPage → `createSession()` → TeamsPage (reroll/move/rename, then `confirmTeams()` generates matches) → SchedulePage → MatchPage (per match) → `endSession()` → HistoryEntry saved.

**Key utilities** (`src/utils/`):
- `teamBalancer.ts` — shuffle + round-robin distribute into N teams (±1 size guarantee)
- `roundRobin.ts` — circle algorithm generates match fixtures, cycling if matchCount > one full round
- `standingsCalculator.ts` — recalculated from scratch on every update; never uses cached totals

## Data Model

`Session` contains `teams: Team[]` (with `playerIds: string[]`) and `matches: Match[]`. Standings are recalculated from completed matches every time a goal is logged or a match ends. `GoalEvent.matchSecond` records elapsed seconds at the moment the goal was logged.

`HistoryEntry.snapshot` stores the full `Session` — this is what the detail view and any future stats features read from.

## Styling Conventions

Color tokens are CSS custom properties on `:root` (dark) and `.light` defined in `src/index.css`. Use Tailwind utility classes like `bg-surface`, `text-muted`, `border-border`, `text-primary`, `text-danger` — not raw hex values. Touch targets must be ≥44×44px (`min-h-[44px]`).

## Component Patterns

- `BottomSheet` — reusable slide-up modal; used for goal attribution, confirmations. Closes on backdrop click and Escape key.
- `PlayerChip` — inline chip with optional remove (×) button and optional selection highlight.
- `MatchCard` — schedule row showing teams, score, status badge.
- `BottomNav` — context-aware: shows Schedule/Match/Standings tabs when a session is active, Home/History otherwise. The Match tab is disabled (muted, no-op) when no match is currently active.
