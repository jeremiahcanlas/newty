import { create } from 'zustand'
import { persist } from 'zustand/middleware'
import { SAMPLE_TASKS, SAMPLE_WEEK } from '../content/sample'
import { addDays, toDayKey } from '../stats/stats'
import type { DailyTotals } from '../stats/stats'
import { isSampleSnapshot } from './guards'
import { validatedPersistOptions } from './persistOptions'
import { useStatsStore } from './statsStore'
import { STORAGE_KEYS } from './storageKeys'
import { useTasksStore } from './tasksStore'
import type { Task } from './tasksStore'

/** none: never shown. showing: sample data is in the stores. removed: cleared for good. */
export type SampleStatus = 'none' | 'showing' | 'removed'

interface SampleStore {
  status: SampleStatus
  seedIfFirstVisit(today: Date): void
  clearSample(): void
}

function isFirstVisit(): boolean {
  try {
    return Object.values(STORAGE_KEYS).every((key) => localStorage.getItem(key) === null)
  } catch {
    // Site data is blocked, so Chrome throws on any storage access. Nothing can
    // be saved either, so a sample would come back on every visit: leave it out.
    return false
  }
}

function createSampleTasks(now: number): { tasks: Task[]; currentId: string } {
  const tasks = SAMPLE_TASKS.map((seed, index) => ({
    id: crypto.randomUUID(),
    title: seed.title,
    done: seed.done,
    sessions: seed.sessions,
    createdAt: now + index,
    sample: true,
  }))
  const currentIndex = SAMPLE_TASKS.findIndex((seed) => seed.current)
  return { tasks, currentId: tasks[currentIndex]?.id ?? '' }
}

function createSampleTotals(today: Date): DailyTotals {
  const todayKey = toDayKey(today)
  return Object.fromEntries(
    SAMPLE_WEEK.map((day) => [addDays(todayKey, -day.daysAgo), { minutes: day.minutes, sessions: day.sessions }]),
  )
}

export const useSampleStore = create<SampleStore>()(
  persist(
    (set, get) => ({
      status: 'none',
      seedIfFirstVisit: (today) => {
        if (get().status !== 'none' || !isFirstVisit()) return
        const { tasks, currentId } = createSampleTasks(today.getTime())
        useTasksStore.getState().addSampleTasks(tasks, currentId)
        useStatsStore.getState().replaceTotals(createSampleTotals(today))
        set({ status: 'showing' })
      },
      clearSample: () => {
        useTasksStore.getState().removeSampleTasks()
        if (get().status === 'showing') useStatsStore.getState().replaceTotals({})
        set({ status: 'removed' })
      },
    }),
    validatedPersistOptions({
      name: STORAGE_KEYS.sample,
      partialize: ({ status }) => ({ status }),
      isSnapshot: isSampleSnapshot,
      emptySnapshot: () => ({ status: 'none' as const }),
    }),
  ),
)
