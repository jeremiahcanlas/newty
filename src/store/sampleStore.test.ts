import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { resetStores } from '../test/resetStores'
import { useSampleStore } from './sampleStore'
import { useStatsStore } from './statsStore'
import { useTasksStore } from './tasksStore'

const TODAY = new Date(2026, 11, 8, 9)

beforeEach(resetStores)

afterEach(() => {
  vi.restoreAllMocks()
})

function currentTask() {
  const { tasks, currentTaskId } = useTasksStore.getState()
  return tasks.find((task) => task.id === currentTaskId)
}

describe('sample week', () => {
  it('seeds sample tasks and a week of stats on a first visit', () => {
    useSampleStore.getState().seedIfFirstVisit(TODAY)

    expect(useSampleStore.getState().status).toBe('showing')
    expect(useTasksStore.getState().tasks).toHaveLength(4)
    expect(useTasksStore.getState().tasks.every((task) => task.sample)).toBe(true)
    expect(currentTask()).toMatchObject({ title: 'write the case study', sessions: 2 })
    expect(useStatsStore.getState().totals).toEqual({
      '2026-12-02': { minutes: 100, sessions: 4 },
      '2026-12-03': { minutes: 50, sessions: 2 },
      '2026-12-04': { minutes: 125, sessions: 5 },
      '2026-12-06': { minutes: 25, sessions: 1 },
      '2026-12-07': { minutes: 75, sessions: 3 },
      '2026-12-08': { minutes: 75, sessions: 3 },
    })
  })

  it('clearing keeps real tasks and empties the sample stats', () => {
    useSampleStore.getState().seedIfFirstVisit(TODAY)
    useTasksStore.getState().addTask('my real task')
    useSampleStore.getState().clearSample()

    expect(useTasksStore.getState().tasks.map((task) => task.title)).toEqual(['my real task'])
    expect(useStatsStore.getState().totals).toEqual({})
    expect(useSampleStore.getState().status).toBe('removed')
  })

  it('never comes back once removed, even after a reload', () => {
    useSampleStore.getState().seedIfFirstVisit(TODAY)
    useSampleStore.getState().clearSample()

    // Simulate a reload where every other saved key is gone but the sample flag remains.
    const sampleFlag = localStorage.getItem('newty:sample')
    resetStores()
    localStorage.setItem('newty:sample', sampleFlag ?? '')
    useSampleStore.persist.rehydrate()
    useSampleStore.getState().seedIfFirstVisit(TODAY)

    expect(useSampleStore.getState().status).toBe('removed')
    expect(useTasksStore.getState().tasks).toEqual([])
  })

  it('does not seed when the visitor already has saved data', () => {
    localStorage.setItem('newty:settings', JSON.stringify({ state: {}, version: 1 }))
    useSampleStore.getState().seedIfFirstVisit(TODAY)

    expect(useSampleStore.getState().status).toBe('none')
    expect(useTasksStore.getState().tasks).toEqual([])
  })

  it('stays out of the way when the browser blocks site data', () => {
    vi.spyOn(Storage.prototype, 'getItem').mockImplementation(() => {
      throw new DOMException('The operation is insecure.', 'SecurityError')
    })
    expect(() => useSampleStore.getState().seedIfFirstVisit(TODAY)).not.toThrow()
    expect(useSampleStore.getState().status).toBe('none')
  })
})
