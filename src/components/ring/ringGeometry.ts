import { SETTING_LIMITS } from '../../store/settingsDefaults'
import type { Phase } from '../../timer/types'
import { MS_PER_MINUTE } from '../../timer/units'

// Angles are in degrees with 0° at 12 o'clock, increasing clockwise, like a clock face.

/** Focus is drawn on a 60-minute dial, so the arc reads like minutes on a clock. */
export const FOCUS_SCALE_MINUTES = 60
const FULL_TURN = 360
const HALF_TURN = 180
const DEGREES_PER_MINUTE = FULL_TURN / FOCUS_SCALE_MINUTES
/** A drag that crosses 12 o'clock from within this many minutes of either end stops at that end. */
const WRAP_ZONE_MINUTES = 15
const SVG_DECIMALS = 1_000

const { min: MIN_FOCUS_MINUTES, max: MAX_FOCUS_MINUTES } = SETTING_LIMITS.focusMinutes

interface Point {
  x: number
  y: number
}

export function clampFocusMinutes(minutes: number): number {
  return Math.min(MAX_FOCUS_MINUTES, Math.max(MIN_FOCUS_MINUTES, minutes))
}

export function polarToCartesian(cx: number, cy: number, r: number, angleDeg: number): Point {
  const radians = ((angleDeg - 90) * Math.PI) / HALF_TURN
  return { x: cx + r * Math.cos(radians), y: cy + r * Math.sin(radians) }
}

/** Rounds away floating-point noise so paths read "100 16", not "100.00000000000001 16". */
function svgPoint({ x, y }: Point): string {
  return `${Math.round(x * SVG_DECIMALS) / SVG_DECIMALS} ${Math.round(y * SVG_DECIMALS) / SVG_DECIMALS}`
}

export function describeArc(cx: number, cy: number, r: number, startDeg: number, endDeg: number): string {
  const start = polarToCartesian(cx, cy, r, startDeg)
  if (endDeg - startDeg >= FULL_TURN) {
    // An SVG arc whose start and end are the same point draws nothing, so a full
    // circle is drawn as two half arcs.
    const opposite = polarToCartesian(cx, cy, r, startDeg + HALF_TURN)
    return `M ${svgPoint(start)} A ${r} ${r} 0 1 1 ${svgPoint(opposite)} A ${r} ${r} 0 1 1 ${svgPoint(start)}`
  }
  const end = polarToCartesian(cx, cy, r, endDeg)
  const largeArc = endDeg - startDeg > HALF_TURN ? 1 : 0
  return `M ${svgPoint(start)} A ${r} ${r} 0 ${largeArc} 1 ${svgPoint(end)}`
}

/** Snaps an angle to whole minutes; 12 o'clock means a full hour. */
export function angleToMinutes(angleDeg: number): number {
  const minutes = Math.round(angleDeg / DEGREES_PER_MINUTE)
  return minutes === 0 ? MAX_FOCUS_MINUTES : clampFocusMinutes(minutes)
}

/** Stops a drag at the ends instead of jumping between 60 and 1 across 12 o'clock. */
export function dragMinutes(previousMinutes: number, pointerMinutes: number): number {
  const wasNearEnd = previousMinutes > MAX_FOCUS_MINUTES - WRAP_ZONE_MINUTES
  const wasNearStart = previousMinutes <= WRAP_ZONE_MINUTES
  if (wasNearEnd && pointerMinutes <= WRAP_ZONE_MINUTES) return MAX_FOCUS_MINUTES
  if (wasNearStart && pointerMinutes > MAX_FOCUS_MINUTES - WRAP_ZONE_MINUTES) return MIN_FOCUS_MINUTES
  return pointerMinutes
}

/** How far a point is from the dial's centre: 0 at the centre, 1 at the edge of the box. */
export function pointerDistance(
  clientX: number,
  clientY: number,
  rect: Pick<DOMRect, 'left' | 'top' | 'width' | 'height'>,
): number {
  const dx = clientX - (rect.left + rect.width / 2)
  const dy = clientY - (rect.top + rect.height / 2)
  return Math.hypot(dx, dy) / (rect.width / 2)
}

export function pointerAngle(
  clientX: number,
  clientY: number,
  rect: Pick<DOMRect, 'left' | 'top' | 'width' | 'height'>,
): number {
  const dx = clientX - (rect.left + rect.width / 2)
  const dy = clientY - (rect.top + rect.height / 2)
  // atan2(dx, -dy) measures from straight up, clockwise, matching the dial.
  const degrees = (Math.atan2(dx, -dy) * HALF_TURN) / Math.PI
  return (degrees + FULL_TURN) % FULL_TURN
}

/** Focus fills the 60-minute dial; a break starts as a full ring and drains, whatever its length. */
export function arcSweepDegrees(input: { phase: Phase; remainingMs: number; durationMs: number }): number {
  const scaleMs = input.phase === 'focus' ? FOCUS_SCALE_MINUTES * MS_PER_MINUTE : input.durationMs
  if (scaleMs <= 0) return 0
  return Math.min(FULL_TURN, Math.max(0, (input.remainingMs / scaleMs) * FULL_TURN))
}
