import type { PersistOptions } from 'zustand/middleware'

/** Bump this, and add a migration below, when a saved shape changes. */
export const STORAGE_VERSION = 1

interface ValidatedPersistConfig<State, Snapshot> {
  name: string
  partialize: (state: State) => Snapshot
  isSnapshot: (value: unknown) => value is Snapshot
  /** What to keep when saved data is from a version this app doesn't know. */
  emptySnapshot: () => Snapshot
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
    version: STORAGE_VERSION,
    partialize: config.partialize,
    // No older versions exist yet, so any mismatch is unknown data: start from defaults.
    migrate: () => config.emptySnapshot(),
    merge: (persisted, current) => (config.isSnapshot(persisted) ? { ...current, ...persisted } : current),
  }
}
