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
