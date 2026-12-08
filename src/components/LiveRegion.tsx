import { useEffect, useState } from 'react'
import { copy } from '../content/copy'
import { useTimerStore } from '../store/timerStore'

/**
 * Tells screen reader users when a phase starts or comes up next. It listens to the store
 * instead of rendering from the timer, so it speaks on changes only, never every second.
 */
export function LiveRegion() {
  const [message, setMessage] = useState('')

  useEffect(
    () =>
      useTimerStore.subscribe(({ timer }, { timer: previous }) => {
        const phaseChanged = timer.phase !== previous.phase
        const started = timer.status === 'running' && previous.status === 'ready'
        if (!phaseChanged && !started) return
        setMessage(
          timer.status === 'running' ? copy.announcements.started(timer.phase) : copy.announcements.next(timer.phase),
        )
      }),
    [],
  )

  return (
    <p role="status" className="sr-only">
      {message}
    </p>
  )
}
