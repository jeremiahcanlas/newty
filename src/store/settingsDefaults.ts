import type { TimerSettings } from '../timer/types'

export const THEME_PREFERENCES = ['system', 'light', 'dark'] as const
export type ThemePreference = (typeof THEME_PREFERENCES)[number]

export interface Settings extends TimerSettings {
  autoStartBreaks: boolean
  autoStartFocus: boolean
  /** 0 (silent) to 1. */
  chimeVolume: number
  notificationsEnabled: boolean
  theme: ThemePreference
  /** Tips such as "drag the ring to change". Off means off for good. */
  showHints: boolean
}

export const DEFAULT_SETTINGS: Settings = {
  focusMinutes: 25,
  shortBreakMinutes: 5,
  longBreakMinutes: 15,
  longBreakEvery: 4,
  autoStartBreaks: true,
  autoStartFocus: false,
  chimeVolume: 0.6,
  notificationsEnabled: false,
  theme: 'system',
  showHints: true,
}

export const TIMER_SETTING_KEYS: Array<keyof TimerSettings> = [
  'focusMinutes',
  'shortBreakMinutes',
  'longBreakMinutes',
  'longBreakEvery',
]

/** Focus can't exceed 60 minutes because the ring's face is one hour. */
export const SETTING_LIMITS: Record<keyof TimerSettings, { min: number; max: number }> = {
  focusMinutes: { min: 1, max: 60 },
  shortBreakMinutes: { min: 1, max: 30 },
  longBreakMinutes: { min: 1, max: 60 },
  longBreakEvery: { min: 2, max: 8 },
}

export const CHIME_VOLUME_LIMITS = { min: 0, max: 1 }
