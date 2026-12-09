import { useSampleStore } from './sampleStore'
import { useSettingsStore } from './settingsStore'
import { useStatsStore } from './statsStore'
import { STORAGE_KEYS } from './storageKeys'
import type { StorageKey } from './storageKeys'
import { useTasksStore } from './tasksStore'
import { useTimerStore } from './timerStore'

// The browser fires `storage` in every *other* tab when one tab saves, so reloading the
// matching store keeps two open newty tabs showing the same timer, tasks and stats.
const REHYDRATE: Record<StorageKey, () => void> = {
  [STORAGE_KEYS.settings]: () => void useSettingsStore.persist.rehydrate(),
  [STORAGE_KEYS.tasks]: () => void useTasksStore.persist.rehydrate(),
  [STORAGE_KEYS.stats]: () => void useStatsStore.persist.rehydrate(),
  [STORAGE_KEYS.timer]: () => void useTimerStore.persist.rehydrate(),
  [STORAGE_KEYS.sample]: () => void useSampleStore.persist.rehydrate(),
}

function isStorageKey(key: string | null): key is StorageKey {
  return key !== null && Object.hasOwn(REHYDRATE, key)
}

export function startTabSync(): () => void {
  const onStorage = (event: StorageEvent) => {
    if (isStorageKey(event.key)) REHYDRATE[event.key]()
  }
  window.addEventListener('storage', onStorage)
  return () => window.removeEventListener('storage', onStorage)
}
