import { describe, expect, it } from 'vitest'
import {
  applySettings,
  completeTimer,
  createTimerState,
  getRemainingMs,
  isDue,
  pauseTimer,
  resetTimer,
  resumeTimer,
  skipTimer,
  startTimer,
} from './timerRules'
import type { Phase, TimerState } from './types'

const SETTINGS = { focusMinutes: 25, shortBreakMinutes: 5, longBreakMinutes: 15, longBreakEvery: 4 }
const NO_AUTO = { breaks: false, focus: false }

function runningFocus(): TimerState {
  return startTimer(createTimerState(SETTINGS), 1_000, 's1')
}

describe('timer rules', () => {
  it('creates a ready focus session', () => {
    expect(createTimerState(SETTINGS)).toEqual({
      phase: 'focus',
      status: 'ready',
      durationMs: 1_500_000,
      remainingMs: 1_500_000,
      endsAt: null,
      completedInCycle: 0,
      sessionId: null,
    })
  })

  it('start sets endsAt from now', () => {
    const state = runningFocus()
    expect(state.status).toBe('running')
    expect(state.endsAt).toBe(1_501_000)
    expect(state.sessionId).toBe('s1')
  })

  it('remaining time comes from endsAt', () => {
    const state = runningFocus()
    expect(getRemainingMs(state, 61_000)).toBe(1_440_000)
    expect(getRemainingMs(state, 9_999_999)).toBe(0)
  })

  it('never shows more time than the session had when it started', () => {
    // A display clock that hasn't ticked since before the start (or a clock set back)
    // would otherwise read a few seconds over the full length.
    expect(getRemainingMs(runningFocus(), 0)).toBe(1_500_000)
  })

  it('pause and resume keep the remaining time', () => {
    const paused = pauseTimer(runningFocus(), 601_000)
    expect(paused).toMatchObject({ status: 'paused', remainingMs: 900_000, endsAt: null, sessionId: 's1' })

    const resumed = resumeTimer(paused, 700_000)
    expect(resumed).toMatchObject({ status: 'running', endsAt: 1_600_000, sessionId: 's1' })
  })

  it('isDue only when running past endsAt', () => {
    const ready = createTimerState(SETTINGS)
    const running = runningFocus()
    const paused = pauseTimer(running, 2_000)

    expect(isDue(ready, 9_999_999)).toBe(false)
    expect(isDue(paused, 9_999_999)).toBe(false)
    expect(isDue(running, 1_500_999)).toBe(false)
    expect(isDue(running, 1_501_000)).toBe(true)
  })

  it('completing focus goes to a short break', () => {
    const next = completeTimer(runningFocus(), SETTINGS, 1_501_000, NO_AUTO, 'n1')
    expect(next).toEqual({
      phase: 'shortBreak',
      status: 'ready',
      durationMs: 300_000,
      remainingMs: 300_000,
      endsAt: null,
      completedInCycle: 1,
      sessionId: null,
    })
  })

  it('auto-start breaks starts the break running', () => {
    const next = completeTimer(runningFocus(), SETTINGS, 5_000, { breaks: true, focus: false }, 'n1')
    expect(next).toMatchObject({ phase: 'shortBreak', status: 'running', endsAt: 305_000, sessionId: 'n1' })
  })

  it('auto-start focus starts the next focus running after a break', () => {
    const onBreak = completeTimer(runningFocus(), SETTINGS, 5_000, NO_AUTO, 'n1')
    const breakRunning = startTimer(onBreak, 6_000, 'b1')
    const next = completeTimer(breakRunning, SETTINGS, 306_000, { breaks: false, focus: true }, 'f2')
    expect(next).toMatchObject({ phase: 'focus', status: 'running', endsAt: 1_806_000, sessionId: 'f2' })
  })

  it('takes a long break after every 4th focus session', () => {
    let state = createTimerState(SETTINGS)
    const breaks: Phase[] = []
    for (let session = 0; session < 8; session += 1) {
      state = completeTimer(startTimer(state, 0, `f${session}`), SETTINGS, 0, NO_AUTO, 'x')
      breaks.push(state.phase)
      state = completeTimer(startTimer(state, 0, `b${session}`), SETTINGS, 0, NO_AUTO, 'x')
    }
    expect(breaks).toEqual([
      'shortBreak',
      'shortBreak',
      'shortBreak',
      'longBreak',
      'shortBreak',
      'shortBreak',
      'shortBreak',
      'longBreak',
    ])
  })

  it('finishing a long break resets the cycle, a short break does not', () => {
    const longBreak: TimerState = {
      ...createTimerState(SETTINGS),
      phase: 'longBreak',
      status: 'running',
      endsAt: 0,
      completedInCycle: 4,
      sessionId: 'l1',
    }
    expect(completeTimer(longBreak, SETTINGS, 0, NO_AUTO, 'x')).toMatchObject({ phase: 'focus', completedInCycle: 0 })

    const shortBreak: TimerState = { ...longBreak, phase: 'shortBreak', completedInCycle: 2 }
    expect(completeTimer(shortBreak, SETTINGS, 0, NO_AUTO, 'x')).toMatchObject({ phase: 'focus', completedInCycle: 2 })
  })

  it('reset returns to full length, ready', () => {
    const paused = pauseTimer(runningFocus(), 601_000)
    const reset = resetTimer(paused, { ...SETTINGS, focusMinutes: 40 })
    expect(reset).toMatchObject({
      phase: 'focus',
      status: 'ready',
      durationMs: 2_400_000,
      remainingMs: 2_400_000,
      endsAt: null,
      sessionId: null,
    })
  })

  it('skip does not count the session', () => {
    const focusAtCycleOne: TimerState = { ...runningFocus(), completedInCycle: 1 }
    expect(skipTimer(focusAtCycleOne, SETTINGS)).toMatchObject({
      phase: 'shortBreak',
      status: 'ready',
      remainingMs: 300_000,
      completedInCycle: 1,
      sessionId: null,
      endsAt: null,
    })

    const longBreak: TimerState = { ...createTimerState(SETTINGS), phase: 'longBreak', completedInCycle: 4 }
    expect(skipTimer(longBreak, SETTINGS)).toMatchObject({ phase: 'focus', completedInCycle: 0, remainingMs: 1_500_000 })
  })

  it('settings apply now when ready, later when running', () => {
    const ready = applySettings(createTimerState(SETTINGS), { ...SETTINGS, focusMinutes: 40 })
    expect(ready).toMatchObject({ durationMs: 2_400_000, remainingMs: 2_400_000 })

    const running = runningFocus()
    expect(applySettings(running, { ...SETTINGS, focusMinutes: 40 })).toEqual(running)

    const pastCycle: TimerState = { ...createTimerState(SETTINGS), completedInCycle: 3 }
    // Kept, so raising the setting again brings the progress back; the dots cap what they show.
    expect(applySettings(pastCycle, { ...SETTINGS, longBreakEvery: 2 }).completedInCycle).toBe(3)
  })
})
