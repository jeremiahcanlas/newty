import { beforeEach, describe, expect, it } from 'vitest'
import { resetStores } from '../test/resetStores'
import { useStatsStore } from './statsStore'

beforeEach(resetStores)

describe('stats store', () => {
  it('records a session once, even if asked twice', () => {
    const { recordSession } = useStatsStore.getState()
    expect(recordSession('s1', new Date(2026, 11, 8, 10), 25)).toBe(true)
    expect(recordSession('s1', new Date(2026, 11, 8, 10), 25)).toBe(false)
    expect(useStatsStore.getState().totals).toEqual({ '2026-12-08': { minutes: 25, sessions: 1 } })
  })

  it('records different sessions', () => {
    const { recordSession } = useStatsStore.getState()
    recordSession('s1', new Date(2026, 11, 8, 10), 25)
    recordSession('s2', new Date(2026, 11, 8, 11), 25)
    expect(useStatsStore.getState().totals).toEqual({ '2026-12-08': { minutes: 50, sessions: 2 } })
  })
})
