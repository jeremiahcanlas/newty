import { useId, useState } from 'react'
import { copy } from '../../content/copy'
import type { ChartDay, DayKey } from '../../stats/stats'
import { FocusBar } from './FocusBar'
import type { TooltipAlignment } from './FocusBar'
import { focusChartScale } from './focusChartScale'

interface FocusChartProps {
  days: ChartDay[]
  bestKey: DayKey | undefined
}

const FULL_HEIGHT_PERCENT = 100

// The first and last tooltips line up with the chart's edge instead of centring
// on their bar, so they don't spill out of the panel.
function tooltipAlignmentFor(index: number, count: number): TooltipAlignment {
  if (index === 0) return 'start'
  if (index === count - 1) return 'end'
  return 'center'
}

export function FocusChart({ days, bestKey }: FocusChartProps) {
  const titleId = useId()
  const [activeKey, setActiveKey] = useState<DayKey | null>(null)
  const bestMinutes = days.find((day) => day.key === bestKey)?.minutes ?? 0
  const { maxMinutes, gridlines } = focusChartScale(bestMinutes)

  const heightPercent = (minutes: number) => (minutes / maxMinutes) * FULL_HEIGHT_PERCENT

  // Leaving one bar only hides its own tooltip, so it can't close one opened by focus on another bar.
  function hideDetails(key: DayKey) {
    setActiveKey((current) => (current === key ? null : current))
  }

  return (
    <div>
      <p id={titleId} className="text-xs font-light text-muted">
        {copy.stats.chartTitle}
      </p>

      {/* The top margin leaves room for the value label over a full-height bar. */}
      <div className="relative mt-5">
        <div aria-hidden="true" className="pointer-events-none absolute inset-x-0 top-0 h-35">
          <div className="absolute inset-x-0 bottom-0 border-t border-track" />
          {gridlines.map((minutes) => (
            <div
              key={minutes}
              className="absolute inset-x-0 bottom-[calc(var(--gridline-percent)*1%)] border-t border-track"
              style={{ '--gridline-percent': heightPercent(minutes) }}
            >
              <span className="absolute right-0 bottom-0.5 text-2xs text-muted tabular-nums">{minutes}</span>
            </div>
          ))}
        </div>

        {/* Right padding keeps the bars clear of the gridline labels. */}
        <ul aria-labelledby={titleId} className="relative flex gap-0.5 pr-7 pl-0.5">
          {days.map((day, index) => (
            <FocusBar
              key={day.key}
              day={day}
              heightPercent={heightPercent(day.minutes)}
              showValue={day.minutes > 0 && (day.isToday || day.key === bestKey)}
              isActive={activeKey === day.key}
              tooltipAlignment={tooltipAlignmentFor(index, days.length)}
              onShowDetails={() => setActiveKey(day.key)}
              onHideDetails={() => hideDetails(day.key)}
            />
          ))}
        </ul>
      </div>
    </div>
  )
}
