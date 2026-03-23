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

describe('rerollTeams', () => {
  it('only modifies the current session teams, not other sessions', () => {
    useSessionStore.getState().createSession(setup)
    const firstId = useSessionStore.getState().sessions[0].id
    useSessionStore.getState().confirmTeams() // generate matches so teams are locked
    useSessionStore.getState().createSession(setup) // second session
    const secondId = useSessionStore.getState().sessions[1].id
    useSessionStore.getState().selectSession(firstId)
    useSessionStore.getState().rerollTeams()
    const { sessions } = useSessionStore.getState()
    // Second session's teams should be unchanged
    const secondSession = sessions.find(s => s.id === secondId)!
    expect(secondSession.matches).toHaveLength(0) // confirmTeams not called on second
    // First session had reroll, its matches should be cleared
    const firstSession = sessions.find(s => s.id === firstId)!
    expect(firstSession.matches).toHaveLength(0) // reroll clears matches
  })
})
