import { describe, expect, it } from 'vitest'
import { addDays, getBestDay, getLastSevenDays, getStreak, recordFocusSession, toDayKey } from './stats'
import type { DailyTotals } from './stats'

const ONE = { minutes: 25, sessions: 1 }

function totalsFor(...keys: string[]): DailyTotals {
  return Object.fromEntries(keys.map((key) => [key, ONE]))
}

describe('day keys', () => {
  it('uses the local calendar date', () => {
    expect(toDayKey(new Date(2026, 11, 8, 23, 59))).toBe('2026-12-08')
    expect(toDayKey(new Date(2026, 0, 5, 0, 1))).toBe('2026-01-05')
  })

  it('adds calendar days across months, years and daylight saving', () => {
    expect(addDays('2026-12-31', 1)).toBe('2027-01-01')
    expect(addDays('2026-03-01', -1)).toBe('2026-02-28')
    expect(addDays('2026-03-09', -1)).toBe('2026-03-08')
    expect(addDays('2026-03-08', 1)).toBe('2026-03-09')
  })
})

describe('recordFocusSession', () => {
  it('adds minutes and a session to the day it ended', () => {
    const once = recordFocusSession({}, new Date(2026, 11, 8, 10), 25)
    expect(once).toEqual({ '2026-12-08': { minutes: 25, sessions: 1 } })
    expect(recordFocusSession(once, new Date(2026, 11, 8, 15), 25)).toEqual({
      '2026-12-08': { minutes: 50, sessions: 2 },
    })
  })

  it('does not change the totals it was given', () => {
    const before: DailyTotals = { '2026-12-08': { minutes: 25, sessions: 1 } }
    recordFocusSession(before, new Date(2026, 11, 8, 15), 25)
    expect(before).toEqual({ '2026-12-08': { minutes: 25, sessions: 1 } })
  })
})

describe('getStreak', () => {
  const today = new Date(2026, 11, 8, 9)

  it('counts consecutive days ending today', () => {
    expect(getStreak(totalsFor('2026-12-06', '2026-12-07', '2026-12-08'), today)).toBe(3)
  })

  it('counts from yesterday when today has no session yet', () => {
    expect(getStreak(totalsFor('2026-12-05', '2026-12-06', '2026-12-07'), today)).toBe(3)
  })

  it('stops at the first gap', () => {
    expect(getStreak(totalsFor('2026-12-05', '2026-12-07'), today)).toBe(1)
  })

  it('is 0 with no sessions', () => {
    expect(getStreak({}, today)).toBe(0)
  })

  it('ignores days recorded with zero sessions', () => {
    expect(getStreak({ '2026-12-08': { minutes: 0, sessions: 0 }, '2026-12-07': ONE }, today)).toBe(1)
  })

  it('counts across the daylight-saving change', () => {
    expect(getStreak(totalsFor('2026-03-07', '2026-03-08', '2026-03-09'), new Date(2026, 2, 9, 12))).toBe(3)
  })
})

describe('getLastSevenDays', () => {
  it('lists the last 7 days oldest first, filling missing days with zeros', () => {
    const days = getLastSevenDays({ '2026-12-04': { minutes: 125, sessions: 5 } }, new Date(2026, 11, 8, 9))
    expect(days.map((day) => day.key)).toEqual([
      '2026-12-02',
      '2026-12-03',
      '2026-12-04',
      '2026-12-05',
      '2026-12-06',
      '2026-12-07',
      '2026-12-08',
    ])
    expect(days.filter((day) => day.isToday).map((day) => day.key)).toEqual(['2026-12-08'])
    expect(days[2]).toEqual({ key: '2026-12-04', minutes: 125, sessions: 5, isToday: false })
    expect(days[0]).toEqual({ key: '2026-12-02', minutes: 0, sessions: 0, isToday: false })
  })

  it('spans the daylight-saving change without skipping or repeating a day', () => {
    const keys = getLastSevenDays({}, new Date(2026, 2, 10, 12)).map((day) => day.key)
    expect(keys).toEqual(['2026-03-04', '2026-03-05', '2026-03-06', '2026-03-07', '2026-03-08', '2026-03-09', '2026-03-10'])
  })
})

describe('getBestDay', () => {
  const day = (key: string, minutes: number) => ({ key, minutes, sessions: 1, isToday: false })

  it('returns the day with the most minutes', () => {
    expect(getBestDay([day('2026-12-03', 50), day('2026-12-04', 125), day('2026-12-05', 75)])?.key).toBe('2026-12-04')
  })

  it('prefers the most recent day on a tie', () => {
    expect(getBestDay([day('2026-12-07', 75), day('2026-12-08', 75)])?.key).toBe('2026-12-08')
  })

  it('returns undefined when every day is zero', () => {
    expect(getBestDay([day('2026-12-07', 0), day('2026-12-08', 0)])).toBeUndefined()
  })
})
