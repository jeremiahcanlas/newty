import { useEffect, useState } from 'react'
import { toDayKey } from '../stats/stats'

// Wake a second after midnight, so a timer that fires a hair early can't land on the old day.
const AFTER_MIDNIGHT_MS = 1000

function msUntilNextDay(from: Date): number {
  const nextMidnight = new Date(from.getFullYear(), from.getMonth(), from.getDate() + 1)
  return nextMidnight.getTime() - from.getTime() + AFTER_MIDNIGHT_MS
}

/**
 * Today's date, read once and refreshed when the day changes, so a panel left
 * open overnight moves on. Reading the clock here keeps render itself pure.
 */
export function useToday(): Date {
  const [today, setToday] = useState(() => new Date())

  useEffect(() => {
    const timeoutId = window.setTimeout(() => setToday(new Date()), msUntilNextDay(today))
    return () => window.clearTimeout(timeoutId)
  }, [today])

  // A computer asleep at midnight may not run the timeout until long after, so
  // look again whenever the tab comes back into view.
  useEffect(() => {
    function catchUp() {
      const now = new Date()
      setToday((current) => (toDayKey(current) === toDayKey(now) ? current : now))
    }
    document.addEventListener('visibilitychange', catchUp)
    return () => document.removeEventListener('visibilitychange', catchUp)
  }, [])

  return today
}
