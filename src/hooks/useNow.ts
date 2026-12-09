import { useEffect, useState } from 'react'

// Four ticks a second keeps the digits from visibly lagging behind the real second
// boundary, without the cost of redrawing on every animation frame.
const TICK_MS = 250

/** The current time, refreshed while `active`. The timer itself never depends on these ticks. */
export function useNow(active: boolean): number {
  const [now, setNow] = useState(() => Date.now())

  useEffect(() => {
    if (!active) return undefined
    const refresh = () => setNow(Date.now())
    const interval = window.setInterval(refresh, TICK_MS)
    // Background tabs throttle intervals; catch up the moment the tab is visible again.
    document.addEventListener('visibilitychange', refresh)
    return () => {
      window.clearInterval(interval)
      document.removeEventListener('visibilitychange', refresh)
    }
  }, [active])

  return now
}
