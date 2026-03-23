import { create } from 'zustand'
import { localStorageAdapter } from '../persistence/localStorage'
import type { Session, Player, GoalEvent, HistoryEntry } from '../types'
import { generateId } from '../utils/id'
import { balanceTeams } from '../utils/teamBalancer'
import { generateMatches } from '../utils/roundRobin'
import { calculateStandings } from '../utils/standingsCalculator'
import { format } from 'date-fns'
import { syncUpsertSession, syncDeleteSession } from '../sync/syncService'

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
  restoreSession: (session: Session) => void
  endSession: (status: 'completed' | 'incomplete') => HistoryEntry
  hydrate: (sessions: Session[]) => void
  applyRemoteSession: (session: Session) => void
  applyRemoteSessionDelete: (id: string) => void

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
// selector equality problem. Components use: useSessionStore(getCurrentSession)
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

function syncCurrent(sessions: Session[], currentSessionId: string | null) {
  if (!currentSessionId) return
  const s = sessions.find(s => s.id === currentSessionId)
  if (s) syncUpsertSession(s)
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
    const baseName = format(new Date(), 'MMM d')
    const existing = get().sessions.filter(
      s => s.name === baseName || s.name.startsWith(baseName + ' #')
    )
    const name = existing.length === 0 ? baseName : `${baseName} #${existing.length + 1}`
    const teams = balanceTeams(setup.players, setup.teamCount)
    const session: Session = {
      id,
      name,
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
    syncUpsertSession(session)
    set({ sessions, currentSessionId: id, activeMatchId: null, timerStatus: 'idle', timerStartedAt: null })
  },

  selectSession: (sessionId) => {
    const session = get().sessions.find(s => s.id === sessionId)
    const activeMatch = session?.matches.find(m => m.status === 'active' || m.status === 'overtime')
    if (activeMatch) {
      set({
        currentSessionId: sessionId,
        activeMatchId: activeMatch.id,
        timerStatus: activeMatch.timerStartedAt ? 'running' : 'paused',
        timerStartedAt: activeMatch.timerStartedAt ?? null,
      })
    } else {
      set({ currentSessionId: sessionId, activeMatchId: null, timerStatus: 'idle', timerStartedAt: null })
    }
  },

  renameSession: (sessionId, name) => {
    const sessions = get().sessions.map(s => s.id === sessionId ? { ...s, name } : s)
    persistSessions(sessions)
    const renamed = sessions.find(s => s.id === sessionId)
    if (renamed) syncUpsertSession(renamed)
    set({ sessions })
  },

  restoreSession: (session) => {
    const sessions = [...get().sessions, session]
    persistSessions(sessions)
    syncUpsertSession(session)
    set({ sessions })
  },

  deleteSession: (sessionId) => {
    const { sessions: allSessions, currentSessionId: currId, activeMatchId } = get()
    const sessions = allSessions.filter(s => s.id !== sessionId)
    const currentSessionId = currId === sessionId ? null : currId
    const deletedSession = allSessions.find(s => s.id === sessionId)
    const deletedOwnsMatch = activeMatchId != null &&
      (deletedSession?.matches.some(m => m.id === activeMatchId) ?? false)
    persistSessions(sessions)
    syncDeleteSession(sessionId)
    if (currId === sessionId || deletedOwnsMatch) {
      set({ sessions, currentSessionId, activeMatchId: null, timerStatus: 'idle', timerStartedAt: null })
    } else {
      set({ sessions, currentSessionId })
    }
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
    if (currentSessionId) syncDeleteSession(currentSessionId)
    set({ sessions: nextSessions, currentSessionId: null, activeMatchId: null, timerStatus: 'idle', timerStartedAt: null })
    // IMPORTANT: callers MUST call historyStore.addEntry(entry) after this to persist history.
    // The session store does not depend on historyStore to avoid circular dependencies.
    return entry
  },

  rerollTeams: () => {
    const { sessions: currentSessions, currentSessionId } = get()
    const session = getCurrentSession({ sessions: currentSessions, currentSessionId })
    if (!session) return
    const existingNames = session.teams.map(t => t.name)
    const teams = balanceTeams(session.players, session.teamCount, existingNames)
    const sessions = updateCurrent(currentSessions, currentSessionId, s => ({ ...s, teams, matches: [] }))
    persistSessions(sessions)
    syncCurrent(sessions, currentSessionId)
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
    syncCurrent(sessions, get().currentSessionId)
    set({ sessions })
  },

  renameTeam: (teamId, name) => {
    const session = getCurrentSession(get())
    if (!session) return
    const teams = session.teams.map(t => t.id === teamId ? { ...t, name } : t)
    const sessions = updateCurrent(get().sessions, get().currentSessionId, s => ({ ...s, teams }))
    persistSessions(sessions)
    syncCurrent(sessions, get().currentSessionId)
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
    syncCurrent(sessions, get().currentSessionId)
    set({ sessions })
  },

  startMatch: (matchId) => {
    const session = getCurrentSession(get())
    if (!session) return
    const sessions = updateCurrent(get().sessions, get().currentSessionId, s => ({
      ...s,
      matches: s.matches.map(m => m.id === matchId ? { ...m, status: 'active' as const, timerStartedAt: null } : m),
    }))
    persistSessions(sessions)
    syncCurrent(sessions, get().currentSessionId)
    set({ sessions, activeMatchId: matchId, timerStatus: 'paused', timerStartedAt: null })
  },

  pauseTimer: () => {
    const { activeMatchId, timerStartedAt } = get()
    const session = getCurrentSession(get())
    if (!session || !activeMatchId || !timerStartedAt) return
    const extra = Math.floor((Date.now() - timerStartedAt) / 1000)
    const sessions = updateCurrent(get().sessions, get().currentSessionId, s => ({
      ...s,
      matches: s.matches.map(m =>
        m.id === activeMatchId ? { ...m, elapsedSeconds: m.elapsedSeconds + extra, timerStartedAt: null } : m
      ),
    }))
    persistSessions(sessions)
    syncCurrent(sessions, get().currentSessionId)
    set({ sessions, timerStatus: 'paused', timerStartedAt: null })
  },

  resumeTimer: () => {
    const { activeMatchId, currentSessionId } = get()
    if (!activeMatchId || !currentSessionId) return
    const now = Date.now()
    const sessions = updateCurrent(get().sessions, currentSessionId, s => ({
      ...s,
      matches: s.matches.map(m => m.id === activeMatchId ? { ...m, timerStartedAt: now } : m),
    }))
    persistSessions(sessions)
    syncCurrent(sessions, currentSessionId)
    set({ sessions, timerStatus: 'running', timerStartedAt: now })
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
    syncCurrent(sessions, get().currentSessionId)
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
    syncCurrent(sessions, get().currentSessionId)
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
    syncCurrent(sessions, get().currentSessionId)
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
          ? { ...m, status: 'completed' as const, elapsedSeconds: m.elapsedSeconds + extra, timerStartedAt: null }
          : m
      )
      return { ...s, matches, standings: calculateStandings(s.teams, matches) }
    })
    persistSessions(sessions)
    syncCurrent(sessions, get().currentSessionId)
    set({ sessions, activeMatchId: null, timerStatus: 'idle', timerStartedAt: null })
  },

  hydrate: (sessions) => {
    localStorageAdapter.saveSessions(sessions)
    set({ sessions, currentSessionId: null, activeMatchId: null, timerStatus: 'idle', timerStartedAt: null })
  },

  applyRemoteSession: (session) => {
    const { sessions, currentSessionId, activeMatchId } = get()
    const next = sessions.some(s => s.id === session.id)
      ? sessions.map(s => s.id === session.id ? session : s)
      : [...sessions, session]
    localStorageAdapter.saveSessions(next)

    // If we're currently inside this session, sync timer state too
    if (currentSessionId === session.id && activeMatchId) {
      const activeMatch = session.matches.find(m => m.id === activeMatchId)
      if (!activeMatch || activeMatch.status === 'completed') {
        // Match ended remotely
        set({ sessions: next, activeMatchId: null, timerStatus: 'idle', timerStartedAt: null })
      } else {
        // Timer state may have changed (pause/resume by other device)
        set({
          sessions: next,
          timerStatus: activeMatch.timerStartedAt ? 'running' : 'paused',
          timerStartedAt: activeMatch.timerStartedAt ?? null,
        })
      }
    } else {
      set({ sessions: next })
    }
  },

  applyRemoteSessionDelete: (id) => {
    const { sessions, currentSessionId } = get()
    const next = sessions.filter(s => s.id !== id)
    localStorageAdapter.saveSessions(next)
    if (currentSessionId === id) {
      set({ sessions: next, currentSessionId: null, activeMatchId: null, timerStatus: 'idle', timerStartedAt: null })
    } else {
      set({ sessions: next })
    }
  },
}))
