import { unlockAudio } from '../../audio/chime'
import { copy } from '../../content/copy'
import { useNow } from '../../hooks/useNow'
import { formatClock } from '../../stats/format'
import { useTimerStore } from '../../store/timerStore'
import { getRemainingMs } from '../../timer/timerRules'
import type { Phase, TimerStatus } from '../../timer/types'

const timerActions = () => useTimerStore.getState()

const PRIMARY_ACTIONS: Record<TimerStatus, () => void> = {
  ready: () => timerActions().start(Date.now()),
  running: () => timerActions().pause(Date.now()),
  paused: () => timerActions().resume(Date.now()),
}

function primaryLabel(status: TimerStatus, phase: Phase): string {
  if (status === 'running') return copy.primary.pause
  if (status === 'paused') return copy.primary.resume
  return phase === 'focus' ? copy.primary.startFocus : copy.primary.startBreak
}

/** The live countdown and the start/pause/resume button, shared by the big timer and the mini bar. */
export function useTimerControls() {
  const timer = useTimerStore((state) => state.timer)
  const now = useNow(timer.status === 'running')
  const remainingMs = getRemainingMs(timer, now)

  function runPrimaryAction() {
    // Every start goes through a click or key press, the moment browsers allow audio to begin.
    unlockAudio()
    PRIMARY_ACTIONS[timer.status]()
  }

  return {
    timer,
    remainingMs,
    clock: formatClock(remainingMs),
    primaryLabel: primaryLabel(timer.status, timer.phase),
    runPrimaryAction,
    reset: () => timerActions().reset(),
    skip: () => timerActions().skip(),
  }
}
