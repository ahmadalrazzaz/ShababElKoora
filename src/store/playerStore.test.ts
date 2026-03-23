import { beforeEach, describe, expect, it } from 'vitest'
import { usePlayerStore } from './playerStore'

beforeEach(() => {
  usePlayerStore.setState({ profiles: [] })
  localStorage.clear()
})

describe('addProfile', () => {
  it('adds a player profile', () => {
    usePlayerStore.getState().addProfile({ id: 'p1', name: 'Ahmed' })
    expect(usePlayerStore.getState().profiles).toHaveLength(1)
    expect(usePlayerStore.getState().profiles[0].name).toBe('Ahmed')
  })
})

describe('updateProfile', () => {
  it('updates name and photo', () => {
    usePlayerStore.getState().addProfile({ id: 'p1', name: 'Ahmed' })
    usePlayerStore.getState().updateProfile('p1', { name: 'Ahmed Z', photo: 'data:image/jpeg;base64,xx' })
    const p = usePlayerStore.getState().profiles[0]
    expect(p.name).toBe('Ahmed Z')
    expect(p.photo).toBe('data:image/jpeg;base64,xx')
  })
})

describe('deleteProfile', () => {
  it('removes the profile', () => {
    usePlayerStore.getState().addProfile({ id: 'p1', name: 'Ahmed' })
    usePlayerStore.getState().deleteProfile('p1')
    expect(usePlayerStore.getState().profiles).toHaveLength(0)
  })
})

describe('updateProfile isolation', () => {
  it('only updates the targeted profile when multiple profiles exist', () => {
    usePlayerStore.getState().addProfile({ id: 'p1', name: 'Ahmed' })
    usePlayerStore.getState().addProfile({ id: 'p2', name: 'Omar' })
    usePlayerStore.getState().updateProfile('p1', { name: 'Ahmed Z' })
    const profiles = usePlayerStore.getState().profiles
    expect(profiles.find(p => p.id === 'p1')?.name).toBe('Ahmed Z')
    expect(profiles.find(p => p.id === 'p2')?.name).toBe('Omar') // unchanged
  })

  it('is a no-op for a non-existent id', () => {
    usePlayerStore.getState().addProfile({ id: 'p1', name: 'Ahmed' })
    usePlayerStore.getState().updateProfile('p99', { name: 'Ghost' })
    expect(usePlayerStore.getState().profiles).toHaveLength(1)
    expect(usePlayerStore.getState().profiles[0].name).toBe('Ahmed')
  })
})
