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
