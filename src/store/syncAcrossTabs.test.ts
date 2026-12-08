import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import { resetStores } from '../test/resetStores'
import { startTabSync } from './syncAcrossTabs'
import { useTasksStore } from './tasksStore'

let stopTabSync: () => void = () => {}

beforeEach(() => {
  resetStores()
  stopTabSync = startTabSync()
})

afterEach(() => stopTabSync())

describe('tab sync', () => {
  it('loads changes another tab saved', () => {
    const snapshot = {
      tasks: [{ id: 't1', title: 'from other tab', done: false, sessions: 0, createdAt: 1, sample: false }],
      currentTaskId: 't1',
    }
    localStorage.setItem('newty:tasks', JSON.stringify({ state: snapshot, version: 1 }))
    window.dispatchEvent(new StorageEvent('storage', { key: 'newty:tasks' }))

    expect(useTasksStore.getState().tasks[0].title).toBe('from other tab')
    expect(useTasksStore.getState().currentTaskId).toBe('t1')
  })

  it('ignores keys that are not newty', () => {
    useTasksStore.getState().addTask('mine')
    window.dispatchEvent(new StorageEvent('storage', { key: 'something-else' }))
    expect(useTasksStore.getState().tasks.map((task) => task.title)).toEqual(['mine'])
  })
})
