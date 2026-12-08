import { useId } from 'react'
import { copy } from '../../content/copy'

interface StepperProps {
  label: string
  value: number
  min: number
  max: number
  unit: string
  onChange(value: number): void
}

const STEP_BUTTON_CLASSES =
  'inline-flex size-7 items-center justify-center rounded border border-tick text-muted transition-colors hover:text-text aria-disabled:cursor-default aria-disabled:opacity-40 aria-disabled:hover:text-muted focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus'

/** A number with − and + buttons, one step at a time, held between min and max. */
export function Stepper({ label, value, min, max, unit, onChange }: StepperProps) {
  const labelId = useId()
  const isAtMin = value <= min
  const isAtMax = value >= max

  function step(delta: number) {
    const next = value + delta
    if (next < min || next > max) return
    onChange(next)
  }

  return (
    <div className="flex items-center justify-between gap-4 py-1.5">
      <span id={labelId}>{label}</span>
      <div role="group" aria-labelledby={labelId} className="flex items-center gap-2">
        {/* aria-disabled rather than disabled: a disabled button drops keyboard focus the moment it hits the limit. */}
        <button type="button" aria-label={copy.settings.decrease(label)} aria-disabled={isAtMin} onClick={() => step(-1)} className={STEP_BUTTON_CLASSES}>
          −
        </button>
        <output aria-live="polite" className="min-w-20 text-center tabular-nums">
          {value} {unit}
        </output>
        <button type="button" aria-label={copy.settings.increase(label)} aria-disabled={isAtMax} onClick={() => step(1)} className={STEP_BUTTON_CLASSES}>
          +
        </button>
      </div>
    </div>
  )
}
