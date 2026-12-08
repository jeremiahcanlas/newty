import { copy } from '../../content/copy'

// Past this many, the row would crowd the title, so the rest show as "+n".
const MAX_VISIBLE_DOTS = 8

interface TaskSessionDotsProps {
  count: number
  colorClass: string
}

/** One small dot per focus session spent on a task. */
export function TaskSessionDots({ count, colorClass }: TaskSessionDotsProps) {
  if (count === 0) return null
  const sessionNumbers = Array.from({ length: Math.min(count, MAX_VISIBLE_DOTS) }, (_, index) => index + 1)
  const hiddenCount = count - sessionNumbers.length

  return (
    <span role="img" aria-label={copy.tasks.sessions(count)} className="flex shrink-0 items-center gap-0.75">
      {sessionNumbers.map((sessionNumber) => (
        <span key={sessionNumber} className={`block size-1 rounded-full ${colorClass}`} />
      ))}
      {hiddenCount > 0 && <span className="ml-0.5 text-xs text-muted">+{hiddenCount}</span>}
    </span>
  )
}
