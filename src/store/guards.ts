import type { DailyTotals } from '../stats/stats'
import type { Phase, TimerState, TimerStatus } from '../timer/types'
import type { SampleStatus } from './sampleStore'
import { CHIME_VOLUME_LIMITS, SETTING_LIMITS, THEME_PREFERENCES, TIMER_SETTING_KEYS } from './settingsDefaults'
import type { Settings } from './settingsDefaults'
import type { Task } from './tasksStore'

// Saved data is read back with JSON.parse, which trusts whatever is there. These guards
// check it before a store uses it, so hand-edited or old data falls back to defaults.

const PHASES: Phase[] = ['focus', 'shortBreak', 'longBreak']
const STATUSES: TimerStatus[] = ['ready', 'running', 'paused']
const SAMPLE_STATUSES: SampleStatus[] = ['none', 'showing', 'removed']
const DAY_KEY_PATTERN = /^\d{4}-\d{2}-\d{2}$/

export function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value)
}

function isNumberInRange(value: unknown, min: number, max: number): value is number {
  return typeof value === 'number' && Number.isFinite(value) && value >= min && value <= max
}

function isCount(value: unknown): value is number {
  return typeof value === 'number' && Number.isInteger(value) && value >= 0
}

function isOneOf<T extends string>(options: readonly T[], value: unknown): value is T {
  return options.some((option) => option === value)
}

function isStringOrNull(value: unknown): value is string | null {
  return value === null || typeof value === 'string'
}

export function isSettings(value: unknown): value is Settings {
  if (!isRecord(value)) return false
  const lengthsValid = TIMER_SETTING_KEYS.every((key) =>
    isNumberInRange(value[key], SETTING_LIMITS[key].min, SETTING_LIMITS[key].max),
  )
  return (
    lengthsValid &&
    typeof value.autoStartBreaks === 'boolean' &&
    typeof value.autoStartFocus === 'boolean' &&
    isNumberInRange(value.chimeVolume, CHIME_VOLUME_LIMITS.min, CHIME_VOLUME_LIMITS.max) &&
    typeof value.notificationsEnabled === 'boolean' &&
    isOneOf(THEME_PREFERENCES, value.theme) &&
    typeof value.showHints === 'boolean'
  )
}

export function isTimerState(value: unknown): value is TimerState {
  if (!isRecord(value)) return false
  return (
    isOneOf(PHASES, value.phase) &&
    isOneOf(STATUSES, value.status) &&
    isCount(value.durationMs) &&
    isCount(value.remainingMs) &&
    (value.endsAt === null || isCount(value.endsAt)) &&
    isCount(value.completedInCycle) &&
    isStringOrNull(value.sessionId)
  )
}

function isTask(value: unknown): value is Task {
  if (!isRecord(value)) return false
  return (
    typeof value.id === 'string' &&
    typeof value.title === 'string' &&
    typeof value.done === 'boolean' &&
    isCount(value.sessions) &&
    typeof value.createdAt === 'number' &&
    typeof value.sample === 'boolean'
  )
}

function isDailyTotals(value: unknown): value is DailyTotals {
  if (!isRecord(value)) return false
  return Object.entries(value).every(
    ([key, day]) => DAY_KEY_PATTERN.test(key) && isRecord(day) && isCount(day.minutes) && isCount(day.sessions),
  )
}

export function isSettingsSnapshot(value: unknown): value is { settings: Settings } {
  return isRecord(value) && isSettings(value.settings)
}

export function isTimerSnapshot(value: unknown): value is { timer: TimerState } {
  return isRecord(value) && isTimerState(value.timer)
}

export function isTasksSnapshot(value: unknown): value is { tasks: Task[]; currentTaskId: string | null } {
  return (
    isRecord(value) &&
    Array.isArray(value.tasks) &&
    value.tasks.every(isTask) &&
    isStringOrNull(value.currentTaskId)
  )
}

export function isStatsSnapshot(value: unknown): value is { totals: DailyTotals; lastRecordedSessionId: string | null } {
  return isRecord(value) && isDailyTotals(value.totals) && isStringOrNull(value.lastRecordedSessionId)
}

export function isSampleSnapshot(value: unknown): value is { status: SampleStatus } {
  return isRecord(value) && isOneOf(SAMPLE_STATUSES, value.status)
}
