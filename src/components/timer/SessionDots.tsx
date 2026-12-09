import { copy } from '../../content/copy'

interface SessionDotsProps {
  /** Sessions in a cycle: the "long break after" setting. */
  total: number
  /** Can pass `total` when the setting is lowered mid-cycle. */
  done: number
  isBreak: boolean
}

export function SessionDots({ total, done, isBreak }: SessionDotsProps) {
  const sessionNumbers = Array.from({ length: total }, (_, index) => index + 1)
  const shownDone = Math.min(done, total)
  const accent = isBreak ? 'border-break' : 'border-focus'
  const fill = isBreak ? 'bg-break' : 'bg-focus'

  return (
    <div role="img" aria-label={copy.sessionDots(shownDone, total)} className="flex gap-1.5">
      {sessionNumbers.map((sessionNumber) => {
        const isFilled = sessionNumber <= shownDone
        return (
          <span
            key={sessionNumber}
            data-filled={isFilled}
            className={`block size-1.5 rounded-full border ${accent} ${isFilled ? fill : ''}`}
          />
        )
      })}
    </div>
  )
}
