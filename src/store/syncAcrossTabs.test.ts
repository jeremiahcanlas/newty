import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import { makeTask } from '../test/factories'
import { resetStores } from '../test/resetStores'
import { STORAGE_VERSION } from './persistOptions'
import { STORAGE_KEYS } from './storageKeys'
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
      tasks: [makeTask({ title: 'from other tab' })],
      currentTaskId: 't1',
    }
    localStorage.setItem(STORAGE_KEYS.tasks, JSON.stringify({ state: snapshot, version: STORAGE_VERSION }))
    window.dispatchEvent(new StorageEvent('storage', { key: STORAGE_KEYS.tasks }))

    expect(useTasksStore.getState().tasks[0].title).toBe('from other tab')
    expect(useTasksStore.getState().currentTaskId).toBe('t1')
  })

  it('ignores keys that are not newty', () => {
    useTasksStore.getState().addTask('mine')
    window.dispatchEvent(new StorageEvent('storage', { key: 'something-else' }))
    expect(useTasksStore.getState().tasks.map((task) => task.title)).toEqual(['mine'])
  })
})
