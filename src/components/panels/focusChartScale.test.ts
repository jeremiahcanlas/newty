import { describe, expect, it } from 'vitest'
import { focusChartScale } from './focusChartScale'

describe('focusChartScale', () => {
  it('rounds up to the next hour above the best day', () => {
    expect(focusChartScale(125)).toEqual({ maxMinutes: 180, gridlines: [60, 120, 180] })
  })

  it('keeps an exact hour as the top', () => {
    expect(focusChartScale(120)).toEqual({ maxMinutes: 120, gridlines: [60, 120] })
  })

  it('shows one hour when nothing was recorded', () => {
    expect(focusChartScale(0)).toEqual({ maxMinutes: 60, gridlines: [60] })
  })

  it('spaces gridlines out on long days so there are at most four', () => {
    expect(focusChartScale(600)).toEqual({ maxMinutes: 720, gridlines: [180, 360, 540, 720] })
  })
})
