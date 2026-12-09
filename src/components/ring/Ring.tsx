import { useRef } from 'react'
import type { KeyboardEvent, PointerEvent, ReactNode } from 'react'
import { copy } from '../../content/copy'
import { SETTING_LIMITS } from '../../store/settingsDefaults'
import type { Phase, TimerStatus } from '../../timer/types'
import { angleToMinutes, arcSweepDegrees, clampFocusMinutes, describeArc, dragMinutes, pointerAngle, pointerDistance, polarToCartesian } from './ringGeometry'
import { FOCUS_OUTLINE } from '../focusRing'

export type RingSize = 'large' | 'mini'

export interface RingProps {
  phase: Phase
  status: TimerStatus
  remainingMs: number
  durationMs: number
  focusMinutes: number
  /** Leave out for a display-only ring, such as the one in the mini bar. */
  onFocusMinutesChange?(minutes: number): void
  size: RingSize
  /** Shown in the middle of the ring. Keep it non-interactive: the ring itself can be a slider. */
  children?: ReactNode
}

// Geometry from the approved mockups (ring-break-v2.html, and panels.html for the mini ring).
const VIEWBOX_SIZE = 200
const CENTER = VIEWBOX_SIZE / 2

interface RingShape {
  radius: number
  strokeWidth: number
  showTicks: boolean
  showKnob: boolean
  sizeClass: string
}

const SHAPES: Record<RingSize, RingShape> = {
  large: { radius: 84, strokeWidth: 5, showTicks: true, showKnob: true, sizeClass: 'w-[min(78vw,22rem)]' },
  mini: { radius: 80, strokeWidth: 22, showTicks: false, showKnob: false, sizeClass: 'w-7' },
}

const TICK_RADIUS = 96
const KNOB_RADIUS = 8
// A drag starts on the ring, not on the clock inside it. This radius reaches well inside
// the line so a fingertip doesn't have to be exact. The class is the same circle as an
// inset: (100 - 68) / 200 = 16%.
const MIN_PRESS_RADIUS = 68
const PRESS_DEAD_ZONE_CLASS = 'inset-[16%]'
const PRIMARY_BUTTON = 0
// Dash patterns that land a mark on every minute (minor) and every five minutes (major)
// around a circle of radius 96; rotated so the first mark sits at 12 o'clock.
const MINOR_TICKS = { dasharray: '1 9.053', width: 5 }
const MAJOR_TICKS = { dasharray: '1.5 48.77', width: 8 }
const TICK_ROTATION = `rotate(-90 ${CENTER} ${CENTER})`

const PAGE_STEP_MINUTES = 5
const { min: MIN_FOCUS_MINUTES, max: MAX_FOCUS_MINUTES } = SETTING_LIMITS.focusMinutes

const KEY_STEPS: Partial<Record<string, (minutes: number) => number>> = {
  ArrowRight: (minutes) => minutes + 1,
  ArrowUp: (minutes) => minutes + 1,
  ArrowLeft: (minutes) => minutes - 1,
  ArrowDown: (minutes) => minutes - 1,
  PageUp: (minutes) => minutes + PAGE_STEP_MINUTES,
  PageDown: (minutes) => minutes - PAGE_STEP_MINUTES,
  Home: () => MIN_FOCUS_MINUTES,
  End: () => MAX_FOCUS_MINUTES,
}

function Ticks({ isBreak }: { isBreak: boolean }) {
  return (
    <g data-testid="ring-ticks" className={isBreak ? 'opacity-25' : undefined} fill="none">
      {[
        { ...MINOR_TICKS, colorClass: 'stroke-tick' },
        { ...MAJOR_TICKS, colorClass: 'stroke-tick-major' },
      ].map((ticks) => (
        <circle
          key={ticks.colorClass}
          className={ticks.colorClass}
          cx={CENTER}
          cy={CENTER}
          r={TICK_RADIUS}
          strokeWidth={ticks.width}
          strokeDasharray={ticks.dasharray}
          transform={TICK_ROTATION}
        />
      ))}
    </g>
  )
}

export function Ring({
  phase,
  status,
  remainingMs,
  durationMs,
  focusMinutes,
  onFocusMinutesChange,
  size,
  children,
}: RingProps) {
  // The last value a drag produced; props can lag a render behind a fast pointer.
  const draggedMinutes = useRef<number | null>(null)

  const shape = SHAPES[size]
  const isBreak = phase !== 'focus'
  const isAdjustable = onFocusMinutesChange !== undefined && size === 'large' && phase === 'focus' && status === 'ready'
  const sweep = arcSweepDegrees({ phase, remainingMs, durationMs })
  const knob = polarToCartesian(CENTER, CENTER, shape.radius, sweep)

  function changeTo(minutes: number) {
    draggedMinutes.current = minutes
    if (minutes !== focusMinutes) onFocusMinutesChange?.(minutes)
  }

  function handlePointerDown(event: PointerEvent<HTMLDivElement>) {
    if (!isAdjustable || event.button !== PRIMARY_BUTTON) return
    const rect = event.currentTarget.getBoundingClientRect()
    if (pointerDistance(event.clientX, event.clientY, rect) < MIN_PRESS_RADIUS / CENTER) return
    event.currentTarget.setPointerCapture(event.pointerId)
    changeTo(angleToMinutes(pointerAngle(event.clientX, event.clientY, rect)))
  }

  function handlePointerMove(event: PointerEvent<HTMLDivElement>) {
    if (!isAdjustable || draggedMinutes.current === null) return
    const rect = event.currentTarget.getBoundingClientRect()
    const pointerMinutes = angleToMinutes(pointerAngle(event.clientX, event.clientY, rect))
    changeTo(dragMinutes(draggedMinutes.current, pointerMinutes))
  }

  function endDrag() {
    draggedMinutes.current = null
  }

  function handleKeyDown(event: KeyboardEvent<HTMLDivElement>) {
    const step = KEY_STEPS[event.key]
    if (!isAdjustable || !step) return
    event.preventDefault()
    onFocusMinutesChange?.(clampFocusMinutes(step(focusMinutes)))
  }

  const sliderProps = isAdjustable
    ? {
        role: 'slider',
        tabIndex: 0,
        'aria-label': copy.ring.label,
        'aria-valuemin': MIN_FOCUS_MINUTES,
        'aria-valuemax': MAX_FOCUS_MINUTES,
        'aria-valuenow': focusMinutes,
        'aria-valuetext': copy.ring.valueText(focusMinutes),
        onKeyDown: handleKeyDown,
        onPointerDown: handlePointerDown,
        onPointerMove: handlePointerMove,
        onPointerUp: endDrag,
        onPointerCancel: endDrag,
        onLostPointerCapture: endDrag,
      }
    : {}

  return (
    <div
      {...sliderProps}
      className={[
        'relative aspect-square shrink-0 select-none rounded-full',
        shape.sizeClass,
        // Only claim touch gestures while the ring is draggable, so the page still scrolls otherwise.
        isAdjustable ? 'cursor-grab touch-none active:cursor-grabbing' : '',
        `${FOCUS_OUTLINE} focus-visible:outline-offset-8`,
      ].join(' ')}
    >
      <svg viewBox={`0 0 ${VIEWBOX_SIZE} ${VIEWBOX_SIZE}`} className="absolute inset-0 overflow-visible" aria-hidden="true">
        {shape.showTicks && <Ticks isBreak={isBreak} />}
        <circle
          className="stroke-track"
          cx={CENTER}
          cy={CENTER}
          r={shape.radius}
          fill="none"
          strokeWidth={shape.strokeWidth}
        />
        {/* `color` drives both the arc and its steady glow, which is drawn with currentColor. */}
        <g data-testid="ring-arc" className={`arc-glow ${isBreak ? 'text-break' : 'text-focus'}`}>
          <path
            className="stroke-current"
            d={describeArc(CENTER, CENTER, shape.radius, 0, sweep)}
            fill="none"
            strokeWidth={shape.strokeWidth}
            strokeLinecap="round"
          />
          {shape.showKnob && <circle className="fill-current" cx={knob.x} cy={knob.y} r={KNOB_RADIUS} />}
        </g>
      </svg>
      <div className="absolute inset-0 flex flex-col items-center justify-center">{children}</div>
      {/* Only changes the cursor: no grab hand where a press does nothing. */}
      {isAdjustable && <div aria-hidden="true" className={`absolute cursor-default rounded-full ${PRESS_DEAD_ZONE_CLASS}`} />}
    </div>
  )
}
