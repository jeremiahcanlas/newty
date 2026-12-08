import { useEffect } from 'react'
import { audioChimeScheduler } from '../audio/chime'
import type { ChimeScheduler } from '../audio/chime'
import { useSettingsStore } from '../store/settingsStore'
import { useTimerStore } from '../store/timerStore'
import { completeSessionIfDue } from './completeSession'

// Covers the cases where the audio clock can't end the session: audio never unlocked,
// or suspended by the OS. A little after the end time, so the chime normally wins.
const FALLBACK_GRACE_MS = 250

const NOTHING_TO_STOP = () => {}

function completeIfDueNow() {
  completeSessionIfDue(Date.now(), { stale: false })
}

/** Arms every end-of-session signal for the running session; returns a function that disarms them. */
function watchRunningSession(scheduler: ChimeScheduler): () => void {
  const { timer } = useTimerStore.getState()
  if (timer.status !== 'running' || timer.endsAt === null) return NOTHING_TO_STOP

  const kind = timer.phase === 'focus' ? 'focusEnd' : 'breakEnd'
  const volume = useSettingsStore.getState().settings.chimeVolume
  const chime = scheduler.schedule(kind, timer.endsAt, volume, completeIfDueNow)
  const fallback = window.setTimeout(completeIfDueNow, timer.endsAt - Date.now() + FALLBACK_GRACE_MS)
  // A laptop waking from sleep may run nothing until the tab is looked at again.
  document.addEventListener('visibilitychange', completeIfDueNow)

  return () => {
    chime.cancel()
    window.clearTimeout(fallback)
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
    // The chime is built with its volume baked in, so a new volume needs a new chime.
    const unsubscribeSettings = useSettingsStore.subscribe((state, previous) => {
      if (state.settings.chimeVolume !== previous.settings.chimeVolume) rewatch()
    })

    return () => {
      unsubscribeTimer()
      unsubscribeSettings()
      stopWatching()
    }
  }, [scheduler])
}
