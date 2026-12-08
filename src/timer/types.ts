export type Phase = 'focus' | 'shortBreak' | 'longBreak'

export type TimerStatus = 'ready' | 'running' | 'paused'

export interface TimerSettings {
  focusMinutes: number
  shortBreakMinutes: number
  longBreakMinutes: number
  /** A long break comes after this many completed focus sessions. */
  longBreakEvery: number
}

export interface TimerState {
  phase: Phase
  status: TimerStatus
  /** Full length of the current session. */
  durationMs: number
  /** Time left while ready or paused. While running, time left comes from `endsAt`. */
  remainingMs: number
  /** Epoch ms when a running session ends; null unless running. */
  endsAt: number | null
  /** Focus sessions completed since the last long break. */
  completedInCycle: number
  /** Set when a session starts and kept through pause/resume, so it is recorded once. */
  sessionId: string | null
}

/** Whether the next session starts on its own after one completes. */
export interface AutoStart {
  breaks: boolean
  focus: boolean
}
