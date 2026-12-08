import type { AutoStart, Phase, TimerSettings, TimerState } from './types'

const MS_PER_MINUTE = 60_000

const PHASE_MINUTES: Record<Phase, keyof TimerSettings> = {
  focus: 'focusMinutes',
  shortBreak: 'shortBreakMinutes',
  longBreak: 'longBreakMinutes',
}

export function phaseDurationMs(phase: Phase, settings: TimerSettings): number {
  return settings[PHASE_MINUTES[phase]] * MS_PER_MINUTE
}

/** A fresh, not-yet-started session of the given phase. */
function enterPhase(phase: Phase, settings: TimerSettings, completedInCycle: number): TimerState {
  const durationMs = phaseDurationMs(phase, settings)
  return {
    phase,
    status: 'ready',
    durationMs,
    remainingMs: durationMs,
    endsAt: null,
    completedInCycle,
    sessionId: null,
  }
}

export function createTimerState(settings: TimerSettings): TimerState {
  return enterPhase('focus', settings, 0)
}

/** While running, remainingMs holds the time left at the last start or resume, so it caps the result. */
export function getRemainingMs(state: TimerState, now: number): number {
  if (state.status !== 'running' || state.endsAt === null) return state.remainingMs
  return Math.min(state.remainingMs, Math.max(0, state.endsAt - now))
}

export function isDue(state: TimerState, now: number): boolean {
  return state.status === 'running' && state.endsAt !== null && now >= state.endsAt
}

export function startTimer(state: TimerState, now: number, sessionId: string): TimerState {
  return { ...state, status: 'running', endsAt: now + state.remainingMs, sessionId }
}

export function pauseTimer(state: TimerState, now: number): TimerState {
  if (state.status !== 'running') return state
  return { ...state, status: 'paused', remainingMs: getRemainingMs(state, now), endsAt: null }
}

export function resumeTimer(state: TimerState, now: number): TimerState {
  if (state.status !== 'paused') return state
  return { ...state, status: 'running', endsAt: now + state.remainingMs }
}

export function resetTimer(state: TimerState, settings: TimerSettings): TimerState {
  return enterPhase(state.phase, settings, state.completedInCycle)
}

function breakAfterFocus(completedInCycle: number, settings: TimerSettings): Phase {
  return completedInCycle >= settings.longBreakEvery ? 'longBreak' : 'shortBreak'
}

/** Moves on without counting the current session. Leaving a long break still starts a new cycle. */
export function skipTimer(state: TimerState, settings: TimerSettings): TimerState {
  if (state.phase === 'focus') {
    return enterPhase(breakAfterFocus(state.completedInCycle, settings), settings, state.completedInCycle)
  }
  const cycle = state.phase === 'longBreak' ? 0 : state.completedInCycle
  return enterPhase('focus', settings, cycle)
}

export function completeTimer(
  state: TimerState,
  settings: TimerSettings,
  now: number,
  autoStart: AutoStart,
  nextSessionId: string,
): TimerState {
  if (state.phase === 'focus') {
    const completed = state.completedInCycle + 1
    const next = enterPhase(breakAfterFocus(completed, settings), settings, completed)
    return autoStart.breaks ? startTimer(next, now, nextSessionId) : next
  }

  const cycle = state.phase === 'longBreak' ? 0 : state.completedInCycle
  const next = enterPhase('focus', settings, cycle)
  return autoStart.focus ? startTimer(next, now, nextSessionId) : next
}

/** New lengths show at once on a ready timer; a running or paused session keeps its length. */
export function applySettings(state: TimerState, settings: TimerSettings): TimerState {
  const completedInCycle = Math.min(state.completedInCycle, settings.longBreakEvery)
  if (state.status !== 'ready') {
    return completedInCycle === state.completedInCycle ? state : { ...state, completedInCycle }
  }
  return enterPhase(state.phase, settings, completedInCycle)
}
