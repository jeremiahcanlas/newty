import { create } from 'zustand'
import { persist } from 'zustand/middleware'
import { isRecord, isSettingsSnapshot } from './guards'
import { validatedPersistOptions } from './persistOptions'
import { CHIME_VOLUME_LIMITS, DEFAULT_SETTINGS, SETTING_LIMITS, TIMER_SETTING_KEYS } from './settingsDefaults'
import type { Settings } from './settingsDefaults'
import { STORAGE_KEYS } from './storageKeys'

interface SettingsStore {
  settings: Settings
  updateSettings(patch: Partial<Settings>): void
}

/** Settings added later (like showHints) take their default in data saved before them. */
function fillMissingSettings(persisted: unknown): unknown {
  if (!isRecord(persisted) || !isRecord(persisted.settings)) return persisted
  return { ...persisted, settings: { ...DEFAULT_SETTINGS, ...persisted.settings } }
}

function clamp(value: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, value))
}

function clampSettings(settings: Settings): Settings {
  const clamped = { ...settings }
  for (const key of TIMER_SETTING_KEYS) {
    clamped[key] = clamp(Math.round(settings[key]), SETTING_LIMITS[key].min, SETTING_LIMITS[key].max)
  }
  clamped.chimeVolume = clamp(settings.chimeVolume, CHIME_VOLUME_LIMITS.min, CHIME_VOLUME_LIMITS.max)
  return clamped
}

export const useSettingsStore = create<SettingsStore>()(
  persist(
    (set) => ({
      settings: DEFAULT_SETTINGS,
      updateSettings: (patch) => set((state) => ({ settings: clampSettings({ ...state.settings, ...patch }) })),
    }),
    validatedPersistOptions({
      name: STORAGE_KEYS.settings,
      partialize: ({ settings }) => ({ settings }),
      isSnapshot: isSettingsSnapshot,
      emptySnapshot: () => ({ settings: DEFAULT_SETTINGS }),
      fillMissing: fillMissingSettings,
    }),
  ),
)
