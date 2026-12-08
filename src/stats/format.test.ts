import { describe, expect, it } from 'vitest'
import { formatClock, formatDuration, weekdayLong, weekdayNarrow } from './format'

describe('formatDuration', () => {
  it.each([
    [75, '1 h 15 m'],
    [125, '2 h 5 m'],
    [45, '45 m'],
    [120, '2 h'],
    [0, '0 m'],
  ])('%i minutes reads %s', (minutes, expected) => {
    expect(formatDuration(minutes)).toBe(expected)
  })
})

describe('formatClock', () => {
  it.each([
    [1_500_000, '25:00'],
    [1_122_000, '18:42'],
    [200_000, '3:20'],
    [1_121_001, '18:42'],
    [999, '0:01'],
    [0, '0:00'],
  ])('%i ms reads %s', (ms, expected) => {
    expect(formatClock(ms)).toBe(expected)
  })
})

describe('weekday names', () => {
  it('names the weekday of a day key', () => {
    expect(weekdayLong('2026-12-04')).toBe('Friday')
    expect(weekdayNarrow('2026-12-02')).toBe('W')
  })
})
