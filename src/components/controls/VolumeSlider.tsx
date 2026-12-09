import { useId } from 'react'
import type { KeyboardEvent, SyntheticEvent } from 'react'
import { CHIME_VOLUME_LIMITS } from '../../store/settingsDefaults'
import { FOCUS_OUTLINE } from '../focusRing'

interface VolumeSliderProps {
  label: string
  value: number
  onChange(value: number): void
  /** Called once a drag or key press settles, with the level it settled on. */
  onRelease(value: number): void
}

const VOLUME_STEP = 0.05
// Only keys that move a range input. Tab's keyup also lands on the slider when
// focus arrives, and that shouldn't play a sound.
const VALUE_KEYS = new Set(['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown', 'Home', 'End', 'PageUp', 'PageDown'])

export function VolumeSlider({ label, value, onChange, onRelease }: VolumeSliderProps) {
  const sliderId = useId()

  function release(event: SyntheticEvent<HTMLInputElement>) {
    onRelease(Number(event.currentTarget.value))
  }

  function handleKeyUp(event: KeyboardEvent<HTMLInputElement>) {
    if (VALUE_KEYS.has(event.key)) release(event)
  }

  return (
    <div className="flex items-center justify-between gap-4 py-1.5">
      <label htmlFor={sliderId}>{label}</label>
      <input
        id={sliderId}
        type="range"
        min={CHIME_VOLUME_LIMITS.min}
        max={CHIME_VOLUME_LIMITS.max}
        step={VOLUME_STEP}
        value={value}
        onChange={(event) => onChange(Number(event.target.value))}
        onPointerUp={release}
        onKeyUp={handleKeyUp}
        className={`w-28 cursor-pointer accent-chart ${FOCUS_OUTLINE} focus-visible:outline-offset-4`}
      />
    </div>
  )
}
