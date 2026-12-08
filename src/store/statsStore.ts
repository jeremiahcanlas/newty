import { create } from 'zustand'
import { persist } from 'zustand/middleware'
import { recordFocusSession } from '../stats/stats'
import type { DailyTotals } from '../stats/stats'
import { isStatsSnapshot } from './guards'
import { validatedPersistOptions } from './persistOptions'
import { STORAGE_KEYS } from './storageKeys'

interface StatsStore {
  totals: DailyTotals
  /** Guards against counting one session twice (two tabs, or several end-of-session signals). */
  lastRecordedSessionId: string | null
  /** Returns false when this session was already recorded. */
  recordSession(sessionId: string, endedAt: Date, minutes: number): boolean
  replaceTotals(totals: DailyTotals): void
  clearAll(): void
}

export const useStatsStore = create<StatsStore>()(
  persist(
    (set, get) => ({
      totals: {},
      lastRecordedSessionId: null,
      recordSession: (sessionId, endedAt, minutes) => {
        if (get().lastRecordedSessionId === sessionId) return false
        set((state) => ({
          totals: recordFocusSession(state.totals, endedAt, minutes),
          lastRecordedSessionId: sessionId,
        }))
        return true
      },
      replaceTotals: (totals) => set({ totals }),
      clearAll: () => set({ totals: {} }),
    }),
    validatedPersistOptions({
      name: STORAGE_KEYS.stats,
      partialize: ({ totals, lastRecordedSessionId }) => ({ totals, lastRecordedSessionId }),
      isSnapshot: isStatsSnapshot,
      emptySnapshot: () => ({ totals: {}, lastRecordedSessionId: null }),
    }),
  ),
)
