import { copy } from '../../content/copy'

interface ControlsProps {
  primaryLabel: string
  /** Reset and skip only make sense once a session has started. */
  showSessionControls: boolean
  onPrimary(): void
  onReset(): void
  onSkip(): void
}

const FOCUS_RING = 'focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus'
const QUIET_BUTTON = `rounded px-2 py-2 text-xs font-light text-muted transition-colors hover:text-text ${FOCUS_RING}`

export function Controls({ primaryLabel, showSessionControls, onPrimary, onReset, onSkip }: ControlsProps) {
  return (
    // Three columns keep the primary button centered whether or not reset and skip show.
    <div className="grid grid-cols-[1fr_auto_1fr] items-center gap-4">
      <div className="justify-self-end">
        {showSessionControls && (
          <button type="button" className={QUIET_BUTTON} onClick={onReset}>
            {copy.controls.reset}
          </button>
        )}
      </div>
      <button
        type="button"
        className={`w-32 rounded border border-line py-3 text-sm font-light tracking-wider text-text transition-colors hover:border-muted ${FOCUS_RING}`}
        onClick={onPrimary}
      >
        {primaryLabel}
      </button>
      <div className="justify-self-start">
        {showSessionControls && (
          <button type="button" className={QUIET_BUTTON} onClick={onSkip}>
            {copy.controls.skip}
          </button>
        )}
      </div>
    </div>
  )
}
