/** One localStorage key per store. Changing one orphans what visitors already saved. */
export const STORAGE_KEYS = {
  settings: 'newty:settings',
  tasks: 'newty:tasks',
  stats: 'newty:stats',
  timer: 'newty:timer',
  sample: 'newty:sample',
} as const

export type StorageKey = (typeof STORAGE_KEYS)[keyof typeof STORAGE_KEYS]
