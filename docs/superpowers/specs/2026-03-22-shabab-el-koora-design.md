# Shabab El Koora — Design Spec
**Date:** 2026-03-22
**Status:** Approved

---

## Overview

A mobile-first web app for managing weekly casual soccer matches with friends. One organizer runs the app on their phone during a session. The app handles player entry, team generation, match scheduling, live refereeing, standings, and session history.

---

## Tech Stack

| Concern | Choice |
|---|---|
| Framework | React 18 + Vite |
| Routing | React Router v6 |
| State | Zustand |
| Styling | Tailwind CSS |
| Date utils | date-fns |
| Language | TypeScript |
| Storage | localStorage (via persistence adapter) |

---

## Architecture

```
src/
  store/          # Zustand slices: session, match, history
  persistence/    # localStorage adapter (future: swap for API)
  components/     # Reusable UI primitives
  pages/          # One file per screen
  utils/          # Team balancer, round-robin scheduler, standings calculator
  types/          # TypeScript interfaces
```

**Data flow:** User action → Zustand action → state update → persistence adapter writes to localStorage → component re-renders.

**Backend-readiness:** The `persistence/` layer is the only thing that touches storage. Replacing it with API calls requires no changes to the store or components.

---

## Data Model

```ts
interface Player {
  id: string
  name: string
}

interface Team {
  id: string
  name: string
  playerIds: string[]
}

interface GoalEvent {
  id: string
  matchId: string
  teamId: string
  scorerId?: string
  assisterId?: string
  matchSecond: number  // seconds elapsed when goal was logged
}

interface Match {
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

interface Standing {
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

// Exactly one scheduling mode must be set — validated at setup time.
// Mode A: user specifies a fixed match count directly.
// Mode B: user specifies total play time + minutes per match;
//         matchCount is derived as Math.floor(totalMinutes / minutesPerMatch).
// If both are somehow present, matchCount takes precedence.
// If neither is present, the session is invalid and setup cannot proceed.
interface Session {
  id: string
  date: string             // ISO date
  teamCount: number
  schedulingMode: 'matchCount' | 'duration'
  matchCount: number       // always populated — derived from totalMinutes/minutesPerMatch if mode is 'duration'
  totalMinutes?: number    // only set when schedulingMode === 'duration'
  minutesPerMatch: number  // minutes per match; used to set durationMinutes on each Match at creation
  players: Player[]
  teams: Team[]
  matches: Match[]
  standings: Standing[]
}

interface HistoryEntry {
  id: string
  date: string
  playerCount: number
  teamCount: number
  snapshot: Session        // full session for detail view
}
```

---

## Screens & Navigation

```
/ (Home)
  → /session/setup          # Player entry + team count + match config
  → /session/teams          # Team display, reroll, manual adjustments
  → /session/schedule       # Match list (round-robin order)
  → /session/match/:id      # Referee mode
  → /session/standings      # Live standings table
  /history                  # Past sessions list
  /history/:id              # Session detail
```

### Setup Screen Detail (`/session/setup`)
Three-step form on one scrollable page:
1. **Players** — text input to add player names one at a time; list of added players shown as chips with a remove (×) button. Minimum 2 players required.
2. **Teams** — number selector (2–4). Defaults to 2.
3. **Match config** — toggle between two modes:
   - *Match count*: numeric input (1–50). Default: 10.
   - *Duration*: two numeric inputs — Total Minutes (e.g. 90) and Minutes per Match (e.g. 10). Derived match count shown as a read-only label.

Validation on submit: at least 2 players, team count 2–4, match count >= 1. Errors shown inline below the relevant input. "Start Session" button disabled until valid.

**Navigation:**
- **Active session:** Bottom nav with three tabs: Schedule, Match, Standings. The Match tab always links to `/session/match/:id` for the current active match. If no match is currently `active` (all pending or all completed), the Match tab is disabled and visually muted — tapping it does nothing. A top bar shows session progress (e.g. "Match 3 of 8").
- **No active session:** Home + History in the bottom nav.
- Back always restores previous scroll/state.

### Session End & History Save
A session is saved to history when the organizer taps **"End Session"** on the Schedule screen (visible only when all matches are completed, or at any time via a secondary "End Early" option in a top-right menu). On end: the active session is converted to a `HistoryEntry` with a full snapshot, written to history via the persistence adapter, and the active session is cleared. The app then navigates to `/history/:id` for the just-ended session.

---

## Key Logic

### Team Balancing
Shuffle players randomly, then distribute round-robin into N teams (player 1 → team 1, player 2 → team 2, etc.). Guarantees ±1 player size difference. Reroll re-shuffles and redistributes.

**Manual adjustment** (no drag-and-drop — too fiddly on mobile): tap a player chip to select it (highlighted), then tap the target team's area to move them. Tap elsewhere to deselect. Team names are editable via an inline text field (tap to edit, blur to save).

### Round-Robin Scheduling
Standard circle algorithm. With N teams generates N-1 rounds where every team plays every other team exactly once. If `matchCount` > one full round, cycles through rounds again. If fewer, truncates. For 2 teams, alternates home/away.

When matches are created from the schedule, each `Match.durationMinutes` is set by copying `Session.minutesPerMatch` at creation time. The match never reads from the session after that — so changing session config mid-session does not affect already-created matches.

### Match Timer
- Counts down from `durationMinutes`.
- Uses `Date.now()` diff on tick — stays accurate if the screen locks.
- Supports start, pause, resume.
- At 0:00: vibrate (if supported), show "+OT" badge, keep counting up in overtime.
- Match ends only when referee taps "End Match".

### Goal Logging
1. Tap team's goal (+) button → score increments immediately.
2. Bottom sheet slides up with that team's players.
3. Optionally select scorer, then optionally select assister.
4. Confirm or dismiss — attribution is optional, goal is always counted.
5. `GoalEvent` stamped with current `elapsedSeconds`.

### Goal Correction
Each team has a (-) button next to the (+). Tapping it:
- Decrements that team's score by 1 (minimum 0).
- Removes the most recent `GoalEvent` for that team from the match.
- No confirmation prompt — it's a quick correction, not a destructive action.
- If the score is already 0, the (-) button is disabled.

### Standings Calculation
Recalculated from scratch from all completed `Match` records and `GoalEvent` data on every update. No cached running totals.

**Points:** Win = 3, Draw = 1, Loss = 0.

**Display columns:** MP | W | D | L | GF | GA | GD | Pts

**Tiebreaker order (for sort stability):** Points → Goal Difference → Goals For → alphabetical by team name. This is deterministic and requires no user input.

---

## Visual Design System

**Modes:** Dark default, light mode toggle (persisted to localStorage).

### Color Tokens

| Token | Dark | Light |
|---|---|---|
| Background | `#0f0f0f` | `#f5f5f5` |
| Surface | `#1a1a1a` | `#ffffff` |
| Primary | `#22c55e` | `#22c55e` |
| Danger | `#ef4444` | `#ef4444` |
| Text primary | `#f5f5f5` | `#0f0f0f` |
| Text muted | `#6b7280` | `#6b7280` |
| Border | `#2a2a2a` | `#e5e7eb` |

### Typography
- Font: `Inter` (Google Fonts)
- Scale: 12 / 14 / 16 / 20 / 24 / 32px
- Body line-height: 1.5

### Spacing
4/8dp rhythm throughout.

### Referee Mode Layout
- Score: `text-7xl font-bold` — huge, thumb-friendly
- +/- buttons: minimum 72×72px touch targets
- Timer: `text-5xl` monospace, centered
- Overtime badge: green "+OT" next to timer
- Pause button: prominent, same row as timer

### Reusable Components
`Button`, `BottomSheet`, `PlayerChip`, `TeamCard`, `MatchCard`, `StandingsTable`, `TimerDisplay`, `ScoreControl`, `GoalLogItem`

---

## Accessibility & Performance

- All touch targets >= 44×44px (72×72 for score controls)
- WCAG AA contrast in both light and dark modes
- Semantic HTML + ARIA labels on interactive controls
- `font-display: swap` for Inter
- Lazy-load History and Session Detail routes
- No layout shift — reserve space for async content

---

## Persistence Strategy

```ts
// persistence/adapter.ts
export interface PersistenceAdapter {
  loadHistory(): HistoryEntry[]
  saveHistory(entries: HistoryEntry[]): void
  loadActiveSession(): Session | null
  saveActiveSession(session: Session | null): void
  loadTheme(): 'dark' | 'light'
  saveTheme(theme: 'dark' | 'light'): void
}

// persistence/localStorage.ts — current implementation
// persistence/api.ts — future implementation
```

The Zustand store imports only the `PersistenceAdapter` interface, never the concrete implementation.

---

## Out of Scope (v1)

- User accounts / authentication
- Multi-device real-time sync
- Push notifications
- Player statistics across sessions
- Photo uploads
