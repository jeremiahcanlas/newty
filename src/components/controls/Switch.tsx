import { useId } from 'react'

interface SwitchProps {
  label: string
  checked: boolean
  disabled?: boolean
  /** A short note under the row, read out as the switch's description. */
  hint?: string
  onChange(checked: boolean): void
}

/** An on/off setting. A real <label> points at the button, so clicking the text flips it too. */
export function Switch({ label, checked, disabled = false, hint, onChange }: SwitchProps) {
  const switchId = useId()
  const hintId = useId()

  return (
    <div className="py-1.5">
      <div className="flex items-center justify-between gap-4">
        <label htmlFor={switchId} className={disabled ? 'text-muted' : 'cursor-pointer'}>
          {label}
        </label>
        <button
          id={switchId}
          type="button"
          role="switch"
          aria-checked={checked}
          aria-describedby={hint ? hintId : undefined}
          disabled={disabled}
          onClick={() => onChange(!checked)}
          className="group relative h-4 w-7 shrink-0 rounded-full bg-tick transition-colors aria-checked:bg-chart disabled:opacity-40 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus motion-reduce:transition-none"
        >
          <span className="absolute top-0.5 left-0.5 size-3 rounded-full bg-muted transition-transform group-aria-checked:translate-x-3 group-aria-checked:bg-bg motion-reduce:transition-none" />
        </button>
      </div>
      {hint && (
        <p id={hintId} className="mt-1 text-xs text-muted">
          {hint}
        </p>
      )}
    </div>
  )
}
