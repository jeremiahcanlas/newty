import { create } from 'zustand'
import { persist } from 'zustand/middleware'
import {
  applySettings,
  completeTimer,
  createTimerState,
  pauseTimer,
  resetTimer,
  resumeTimer,
  skipTimer,
  startTimer,
} from '../timer/timerRules'
import type { AutoStart, TimerState } from '../timer/types'
import { isTimerSnapshot } from './guards'
import { validatedPersistOptions } from './persistOptions'
import { useSettingsStore } from './settingsStore'
import { STORAGE_KEYS } from './storageKeys'

interface TimerStore {
  timer: TimerState
  start(now: number): void
  pause(now: number): void
  resume(now: number): void
  reset(): void
  skip(): void
  complete(now: number, autoStart: AutoStart): void
  syncSettings(): void
}

function currentSettings() {
  return useSettingsStore.getState().settings
}

export const useTimerStore = create<TimerStore>()(
  persist(
    (set, get) => ({
      timer: createTimerState(currentSettings()),
      start: (now) => {
        if (get().timer.status !== 'ready') return
        set({ timer: startTimer(get().timer, now, crypto.randomUUID()) })
      },
      pause: (now) => set({ timer: pauseTimer(get().timer, now) }),
      resume: (now) => set({ timer: resumeTimer(get().timer, now) }),
      reset: () => set({ timer: resetTimer(get().timer, currentSettings()) }),
      skip: () => set({ timer: skipTimer(get().timer, currentSettings()) }),
      complete: (now, autoStart) =>
        set({ timer: completeTimer(get().timer, currentSettings(), now, autoStart, crypto.randomUUID()) }),
      syncSettings: () => set({ timer: applySettings(get().timer, currentSettings()) }),
    }),
    validatedPersistOptions({
      name: STORAGE_KEYS.timer,
      partialize: ({ timer }) => ({ timer }),
      isSnapshot: isTimerSnapshot,
      emptySnapshot: () => ({ timer: createTimerState(currentSettings()) }),
    }),
  ),
)

// A ready ring follows the settings as they change (dragging the ring, or the steppers).
useSettingsStore.subscribe((state, previous) => {
  if (state.settings !== previous.settings) useTimerStore.getState().syncSettings()
})
