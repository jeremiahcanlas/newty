import { createJSONStorage } from 'zustand/middleware'
import type { PersistOptions } from 'zustand/middleware'
import { getSafeStorage } from './safeStorage'

/** Bump this, and add a migration below, when a saved shape changes. */
export const STORAGE_VERSION = 1

interface ValidatedPersistConfig<State, Snapshot> {
  name: string
  partialize: (state: State) => Snapshot
  isSnapshot: (value: unknown) => value is Snapshot
  /** What to keep when saved data is from a version this app doesn't know. */
  emptySnapshot: () => Snapshot
  /**
   * Runs on saved data before the guard: fills in fields added since it was saved, so
   * adding a field doesn't make the guard throw away everything saved before it.
   */
  fillMissing?: (persisted: unknown) => unknown
}

/**
 * Shared persist settings for every store: saves only data (not actions), and only uses
 * what it loads after the store's guard accepts it. Zustand's JSON storage doesn't
 * validate, so without the guard a hand-edited value could crash the app.
 */
export function validatedPersistOptions<State, Snapshot>(
  config: ValidatedPersistConfig<State, Snapshot>,
): PersistOptions<State, Snapshot> {
  return {
    name: config.name,
    storage: createJSONStorage<Snapshot>(getSafeStorage),
    version: STORAGE_VERSION,
    partialize: config.partialize,
    // No older versions exist yet, so any mismatch is unknown data: start from defaults.
    migrate: () => config.emptySnapshot(),
    merge: (persisted, current) => {
      const filled = config.fillMissing ? config.fillMissing(persisted) : persisted
      return config.isSnapshot(filled) ? { ...current, ...filled } : current
    },
  }
}
