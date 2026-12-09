import { showSessionNotification } from '../notifications/notify'
import { useSampleStore } from '../store/sampleStore'
import { useSettingsStore } from '../store/settingsStore'
import { useStatsStore } from '../store/statsStore'
import { useTasksStore } from '../store/tasksStore'
import { useTimerStore } from '../store/timerStore'
import { isDue } from '../timer/timerRules'
import type { AutoStart } from '../timer/types'
import { MS_PER_MINUTE } from '../timer/units'

const NO_AUTO_START: AutoStart = { breaks: false, focus: false }

/**
 * Reads what other tabs saved. Two open tabs reach the end of a session at the same
 * moment, before either has received the other's `storage` event; without this, both
 * would count it. Rehydrating from localStorage is synchronous.
 */
function loadLatestSavedState() {
  void useTimerStore.persist.rehydrate()
  void useStatsStore.persist.rehydrate()
  void useTasksStore.persist.rehydrate()
  void useSampleStore.persist.rehydrate()
}

/**
 * Finishes the running session if its time is up, exactly once however many signals
 * arrive (chime, fallback timer, tab switch, another tab). `stale` means it ended while
 * the page was closed: it still counts, but nothing starts on its own and no notification shows.
 */
export function completeSessionIfDue(now: number, options: { stale: boolean }): boolean {
  loadLatestSavedState()
  const { timer } = useTimerStore.getState()
  if (!isDue(timer, now) || timer.endsAt === null) return false
  if (useStatsStore.getState().lastRecordedSessionId === timer.sessionId) return false

  const finished = timer.phase
  if (finished === 'focus' && timer.sessionId !== null) {
    if (useSampleStore.getState().status === 'showing') useSampleStore.getState().clearSample()
    // Dated by when it ended, so a session finishing at 23:59 counts for that day
    // even when it is processed after midnight.
    const minutes = Math.round(timer.durationMs / MS_PER_MINUTE)
    useStatsStore.getState().recordSession(timer.sessionId, new Date(timer.endsAt), minutes)
    useTasksStore.getState().addSessionToCurrent()
  }

  const { autoStartBreaks, autoStartFocus } = useSettingsStore.getState().settings
  const autoStart = options.stale ? NO_AUTO_START : { breaks: autoStartBreaks, focus: autoStartFocus }
  useTimerStore.getState().complete(now, autoStart)

  if (!options.stale) showSessionNotification(finished, useTimerStore.getState().timer.phase)
  return true
}
