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
