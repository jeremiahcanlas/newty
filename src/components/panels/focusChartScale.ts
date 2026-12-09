const MINUTES_PER_HOUR = 60
// More lines than this crowd a 140px-tall chart, so long days space them further apart.
const MAX_GRIDLINES = 4

export interface FocusChartScale {
  /** The value at the top of the chart. */
  maxMinutes: number
  /** Where the horizontal lines go, lowest first; the last one is the top. */
  gridlines: number[]
}

/** Whole-hour gridlines, at most four, with the top one at or just above the best day. */
export function focusChartScale(bestMinutes: number): FocusChartScale {
  const hoursNeeded = Math.max(1, Math.ceil(bestMinutes / MINUTES_PER_HOUR))
  const step = MINUTES_PER_HOUR * Math.ceil(hoursNeeded / MAX_GRIDLINES)
  const lineCount = Math.max(1, Math.ceil(bestMinutes / step))
  const gridlines = Array.from({ length: lineCount }, (_, index) => step * (index + 1))
  return { maxMinutes: step * lineCount, gridlines }
}
