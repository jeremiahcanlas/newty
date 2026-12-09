import { parseDayKey } from './stats'
import type { DayKey } from './stats'

const MINUTES_PER_HOUR = 60
const MS_PER_SECOND = 1000
const SECONDS_PER_MINUTE = 60
const LOCALE = 'en-US'

/** 75 → '1 h 15 m', 120 → '2 h', 45 → '45 m'. */
export function formatDuration(minutes: number): string {
  const hours = Math.floor(minutes / MINUTES_PER_HOUR)
  const rest = minutes % MINUTES_PER_HOUR
  if (hours === 0) return `${rest} m`
  return rest === 0 ? `${hours} h` : `${hours} h ${rest} m`
}

/** Countdown text such as '18:42'. Rounds up so a fresh 25-minute session reads 25:00 and the last second reads 0:01. */
export function formatClock(ms: number): string {
  const totalSeconds = Math.ceil(ms / MS_PER_SECOND)
  const minutes = Math.floor(totalSeconds / SECONDS_PER_MINUTE)
  const seconds = totalSeconds % SECONDS_PER_MINUTE
  return `${minutes}:${String(seconds).padStart(2, '0')}`
}

export function weekdayLong(key: DayKey): string {
  return parseDayKey(key).toLocaleDateString(LOCALE, { weekday: 'long' })
}

export function weekdayNarrow(key: DayKey): string {
  return parseDayKey(key).toLocaleDateString(LOCALE, { weekday: 'narrow' })
}
