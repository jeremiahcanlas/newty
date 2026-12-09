import type { StateStorage } from 'zustand/middleware'

function createMemoryStorage(): StateStorage {
  const items = new Map<string, string>()
  return {
    getItem: (name) => items.get(name) ?? null,
    setItem: (name, value) => void items.set(name, value),
    removeItem: (name) => void items.delete(name),
  }
}

/**
 * localStorage, or a stand-in that lasts until the tab closes. Chrome throws on reading
 * the property when site data is blocked, and zustand then leaves `store.persist` off
 * the store altogether, so every `rehydrate()` call would crash.
 */
export function getSafeStorage(): StateStorage {
  try {
    return window.localStorage
  } catch {
    return createMemoryStorage()
  }
}
