import { describe, expect, it } from 'vitest'
import { isSettings, isStatsSnapshot, isTasksSnapshot, isTimerState } from './guards'
import { DEFAULT_SETTINGS } from './settingsDefaults'

describe('isSettings', () => {
  it('accepts valid settings', () => {
    expect(isSettings(DEFAULT_SETTINGS)).toBe(true)
  })

  it.each([
    ['a wrong type', { ...DEFAULT_SETTINGS, focusMinutes: 'lots' }],
    ['an unknown theme', { ...DEFAULT_SETTINGS, theme: 'neon' }],
    ['a non-boolean hints switch', { ...DEFAULT_SETTINGS, showHints: 'yes' }],
    ['an out-of-range length', { ...DEFAULT_SETTINGS, focusMinutes: 500 }],
    ['a missing field', { focusMinutes: 25 }],
    ['null', null],
  ])('rejects %s', (_, value) => {
    expect(isSettings(value)).toBe(false)
  })
})

describe('isTimerState', () => {
  const valid = {
    phase: 'focus',
    status: 'running',
    durationMs: 1_500_000,
    remainingMs: 1_500_000,
    endsAt: 1_501_000,
    completedInCycle: 1,
    sessionId: 's1',
  }

  it('accepts a valid timer', () => {
    expect(isTimerState(valid)).toBe(true)
  })

  it('rejects an unknown phase or a wrong type', () => {
    expect(isTimerState({ ...valid, phase: 'nap' })).toBe(false)
    expect(isTimerState({ ...valid, endsAt: 'soon' })).toBe(false)
  })
})

describe('isTasksSnapshot', () => {
  const task = { id: 't1', title: 'write', done: false, sessions: 0, createdAt: 1, sample: false }

  it('accepts a valid list', () => {
    expect(isTasksSnapshot({ tasks: [task], currentTaskId: 't1' })).toBe(true)
  })

  it('rejects a task with a wrong field type', () => {
    expect(isTasksSnapshot({ tasks: [{ ...task, sessions: '2' }], currentTaskId: null })).toBe(false)
  })
})

describe('isStatsSnapshot', () => {
  it('accepts valid totals', () => {
    expect(isStatsSnapshot({ totals: { '2026-12-08': { minutes: 25, sessions: 1 } }, lastRecordedSessionId: null })).toBe(true)
  })

  it('rejects a malformed day', () => {
    expect(isStatsSnapshot({ totals: { '2026-12-08': { minutes: 'many' } }, lastRecordedSessionId: null })).toBe(false)
    expect(isStatsSnapshot({ totals: { yesterday: { minutes: 25, sessions: 1 } }, lastRecordedSessionId: null })).toBe(false)
  })
})
