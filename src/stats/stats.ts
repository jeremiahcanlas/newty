/** A local calendar date, 'YYYY-MM-DD'. */
export type DayKey = string

export interface DayTotal {
  minutes: number
  sessions: number
}

export type DailyTotals = Record<DayKey, DayTotal>

export interface ChartDay extends DayTotal {
  key: DayKey
  isToday: boolean
}

const CHART_DAYS = 7
const EMPTY_DAY: DayTotal = { minutes: 0, sessions: 0 }

function pad(value: number): string {
  return String(value).padStart(2, '0')
}

export function toDayKey(date: Date): DayKey {
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`
}

export function parseDayKey(key: DayKey): Date {
  const [year, month, day] = key.split('-').map(Number)
  return new Date(year, month - 1, day)
}

/** Calendar arithmetic through the Date constructor, so daylight-saving days still count as one day. */
export function addDays(key: DayKey, days: number): DayKey {
  const date = parseDayKey(key)
  return toDayKey(new Date(date.getFullYear(), date.getMonth(), date.getDate() + days))
}

export function recordFocusSession(totals: DailyTotals, endedAt: Date, minutes: number): DailyTotals {
  const key = toDayKey(endedAt)
  const day = totals[key] ?? EMPTY_DAY
  return { ...totals, [key]: { minutes: day.minutes + minutes, sessions: day.sessions + 1 } }
}

function hasSession(totals: DailyTotals, key: DayKey): boolean {
  return (totals[key]?.sessions ?? 0) > 0
}

/** Consecutive days with a finished focus session, counting back from today, or from yesterday if today has none yet. */
export function getStreak(totals: DailyTotals, today: Date): number {
  const todayKey = toDayKey(today)
  let key = hasSession(totals, todayKey) ? todayKey : addDays(todayKey, -1)
  let streak = 0
  while (hasSession(totals, key)) {
    streak += 1
    key = addDays(key, -1)
  }
  return streak
}

export function getLastSevenDays(totals: DailyTotals, today: Date): ChartDay[] {
  const todayKey = toDayKey(today)
  return Array.from({ length: CHART_DAYS }, (_, index) => {
    const key = addDays(todayKey, index - (CHART_DAYS - 1))
    return { key, ...(totals[key] ?? EMPTY_DAY), isToday: key === todayKey }
  })
}

/** The day with the most focus minutes (the latest one on a tie), or undefined when nothing was recorded. */
export function getBestDay(days: ChartDay[]): ChartDay | undefined {
  return days.reduce<ChartDay | undefined>((best, day) => {
    if (day.minutes === 0) return best
    return !best || day.minutes >= best.minutes ? day : best
  }, undefined)
}
