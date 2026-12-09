import { describe, expect, it } from 'vitest'
import { angleToMinutes, arcSweepDegrees, describeArc, dragMinutes, pointerAngle, polarToCartesian } from './ringGeometry'

describe('polarToCartesian', () => {
  it('puts 0° at 12 o’clock and goes clockwise', () => {
    const top = polarToCartesian(100, 100, 84, 0)
    expect(top.x).toBeCloseTo(100)
    expect(top.y).toBeCloseTo(16)
    const right = polarToCartesian(100, 100, 84, 90)
    expect(right.x).toBeCloseTo(184)
    expect(right.y).toBeCloseTo(100)
  })
})

describe('describeArc', () => {
  it('starts at the top and uses the small-arc flag under 180°', () => {
    const path = describeArc(100, 100, 84, 0, 150)
    expect(path.startsWith('M 100 16')).toBe(true)
    expect(path).toContain('A 84 84 0 0 1 ')
  })

  it('uses the large-arc flag past 180°', () => {
    expect(describeArc(100, 100, 84, 0, 240)).toContain('A 84 84 0 1 1 ')
  })

  it('draws a full circle as two arcs', () => {
    const path = describeArc(100, 100, 84, 0, 360)
    expect(path).not.toContain('NaN')
    expect(path.match(/A /g)).toHaveLength(2)
  })
})

describe('angleToMinutes', () => {
  it.each([
    [150, 25],
    [0, 60],
    [3, 1],
    [359, 60],
  ])('maps %d° to %d minutes', (angle, minutes) => {
    expect(angleToMinutes(angle)).toBe(minutes)
  })
})

describe('dragMinutes', () => {
  it('follows the pointer within the dial', () => {
    expect(dragMinutes(30, 31)).toBe(31)
  })

  it('stops at 60 instead of jumping to the start when dragged past the top', () => {
    expect(dragMinutes(58, 2)).toBe(60)
  })

  it('stops at 1 instead of jumping to the end when dragged back past the top', () => {
    expect(dragMinutes(2, 58)).toBe(1)
  })
})

describe('pointerAngle', () => {
  const rect = { left: 0, top: 0, width: 200, height: 200 }

  it.each([
    [100, 0, 0],
    [200, 100, 90],
    [100, 200, 180],
    [0, 100, 270],
  ])('reads (%d, %d) as %d°', (x, y, angle) => {
    expect(pointerAngle(x, y, rect)).toBeCloseTo(angle)
  })
})

describe('arcSweepDegrees', () => {
  it('measures focus against the 60-minute dial', () => {
    expect(arcSweepDegrees({ phase: 'focus', remainingMs: 1_122_000, durationMs: 1_500_000 })).toBeCloseTo(112.2)
  })

  it('measures a break against its own length, starting full', () => {
    expect(arcSweepDegrees({ phase: 'shortBreak', remainingMs: 200_000, durationMs: 300_000 })).toBeCloseTo(240)
    expect(arcSweepDegrees({ phase: 'longBreak', remainingMs: 900_000, durationMs: 900_000 })).toBe(360)
  })
})
