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
    if ('vibrate' in navigator) navigator.vibrate([200, 100, 200])
  },

  logGoal: (teamId, scorerId, assisterId, liveElapsed?: number) => {
    const { session, activeMatchId, timerStartedAt } = get()
    if (!session || !activeMatchId) return
    const match = session.matches.find(m => m.id === activeMatchId)
    if (!match) return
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
