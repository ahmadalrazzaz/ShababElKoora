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
