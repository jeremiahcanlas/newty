import { useEffect } from 'react'
import { audioChimeScheduler } from '../audio/chime'
import type { ChimeScheduler } from '../audio/chime'
import { useSettingsStore } from '../store/settingsStore'
import { useTimerStore } from '../store/timerStore'
import { isDue } from '../timer/timerRules'
import { completeSessionIfDue } from './completeSession'

// Covers the cases where the audio clock can't end the session: audio never unlocked,
// or suspended by the OS. A little after the end time, so the chime normally wins.
const FALLBACK_GRACE_MS = 250
// The safety net for signals that arrive early, while Date.now() is still short of
// endsAt (a wall clock that stepped back after waking, a timer that slept): each
// of them fires once, so without this the timer could sit at 0:00 for good.
const RECHECK_INTERVAL_MS = 1000
// The audio clock stops while the computer sleeps or the OS suspends audio, leaving the
// chime late by that long. It also trails the wall clock by 100-200 ms in normal use,
// which must not count, so only a lag of seconds does.
const MAX_CHIME_LAG_MS = 3000

const NOTHING_TO_STOP = () => {}
const NOTHING_ON_DUE = () => {}

function completeIfDueNow() {
  completeSessionIfDue(Date.now(), { stale: false })
}

// Checks the in-memory timer first: completeSessionIfDue reloads every store from
// storage, which is too much work to do every second.
function completeIfClockSaysDue() {
  if (isDue(useTimerStore.getState().timer, Date.now())) completeIfDueNow()
}

/** Arms every end-of-session signal for the running session; returns a function that disarms them. */
function watchRunningSession(scheduler: ChimeScheduler): () => void {
  const { timer } = useTimerStore.getState()
  if (timer.status !== 'running' || timer.endsAt === null) return NOTHING_TO_STOP

  const { endsAt } = timer
  const kind = timer.phase === 'focus' ? 'focusEnd' : 'breakEnd'
  const volume = useSettingsStore.getState().settings.chimeVolume
  const scheduleChime = () => scheduler.schedule(kind, endsAt, volume, completeIfDueNow)
  let chime = scheduleChime()
  const fallback = window.setTimeout(completeIfDueNow, endsAt - Date.now() + FALLBACK_GRACE_MS)
  const recheck = window.setInterval(() => {
    const msLeft = endsAt - Date.now()
    if (msLeft > 0 && chime.msUntilStart() - msLeft > MAX_CHIME_LAG_MS) {
      chime.cancel()
      chime = scheduleChime()
    }
    completeIfClockSaysDue()
  }, RECHECK_INTERVAL_MS)
  // A laptop waking from sleep may run nothing until the tab is looked at again.
  document.addEventListener('visibilitychange', completeIfDueNow)

  return () => {
    // Pause, reset and skip silence the chime; a session that reached its end keeps it,
    // whichever signal ended it. The audio clock runs a little behind Date.now(), so in
    // a visible tab the recheck usually ends the session just before the chime starts.
    if (Date.now() < endsAt) {
      chime.cancel()
    } else if (chime.msUntilStart() > MAX_CHIME_LAG_MS) {
      // It would ring long after the session ended (during the break, say): ring now instead.
      chime.cancel()
      scheduler.schedule(kind, Date.now(), volume, NOTHING_ON_DUE)
    }
    window.clearTimeout(fallback)
    window.clearInterval(recheck)
    document.removeEventListener('visibilitychange', completeIfDueNow)
  }
}

/** Mount once, in App. Keeps the chime and the session's end in step with the timer store. */
export function useSessionEngine(scheduler: ChimeScheduler = audioChimeScheduler): void {
  useEffect(() => {
    completeSessionIfDue(Date.now(), { stale: true })

    let stopWatching = watchRunningSession(scheduler)
    const rewatch = () => {
      stopWatching()
      stopWatching = watchRunningSession(scheduler)
    }

    // endsAt changes on every start, pause, resume, reset, skip and completion,
    // including those made in another tab and loaded through tab sync.
    const unsubscribeTimer = useTimerStore.subscribe((state, previous) => {
      if (state.timer.endsAt !== previous.timer.endsAt) rewatch()
    })
    // Without audio the chime can't be scheduled; once a click or key press unlocks it, try again.
    const unsubscribeAudio = scheduler.onReady(rewatch)
    // The chime is built with its volume baked in, so a new volume needs a new chime.
    const unsubscribeSettings = useSettingsStore.subscribe((state, previous) => {
      if (state.settings.chimeVolume !== previous.settings.chimeVolume) rewatch()
    })

    return () => {
      unsubscribeTimer()
      unsubscribeAudio()
      unsubscribeSettings()
      stopWatching()
    }
  }, [scheduler])
}
