import { copy } from '../../content/copy'
import { formatDuration, weekdayLong, weekdayNarrow } from '../../stats/format'
import type { ChartDay } from '../../stats/stats'

export type TooltipAlignment = 'start' | 'center' | 'end'

interface FocusBarProps {
  day: ChartDay
  /** Bar height as a share of the chart's height, 0–100. */
  heightPercent: number
  showValue: boolean
  isActive: boolean
  tooltipAlignment: TooltipAlignment
  onShowDetails(): void
  onHideDetails(): void
}

const TOOLTIP_ALIGNMENT_CLASSES: Record<TooltipAlignment, string> = {
  start: 'left-0',
  center: 'left-1/2 -translate-x-1/2',
  end: 'right-0',
}

/** One day's column: the bar (a button, so it can be focused and tapped), its tooltip and its day label. */
export function FocusBar({ day, heightPercent, showValue, isActive, tooltipAlignment, onShowDetails, onHideDetails }: FocusBarProps) {
  const weekday = weekdayLong(day.key)

  return (
    <li className="flex flex-1 flex-col items-center gap-1.5">
      <div className="relative h-35 w-full">
        {/* The whole column is the hit area, not just the thin bar. */}
        <button
          type="button"
          aria-label={copy.stats.barLabel(weekday, day.minutes, day.sessions)}
          onMouseEnter={onShowDetails}
          onMouseLeave={onHideDetails}
          onFocus={onShowDetails}
          onBlur={onHideDetails}
          onClick={onShowDetails}
          className="flex h-full w-full cursor-default flex-col items-center justify-end rounded-sm focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus"
        >
          {showValue && (
            <span data-testid="bar-value" className="mb-1 text-2xs text-text tabular-nums">
              {day.minutes}
            </span>
          )}
          {day.minutes > 0 ? (
            <span className="w-4.5 rounded-t bg-chart" style={{ height: `${heightPercent}%` }} />
          ) : (
            <span className="h-0.5 w-4.5 rounded-full bg-line" />
          )}
        </button>

        {isActive && (
          // Hidden from screen readers: the button's label already says the same thing.
          <div
            data-testid="chart-tooltip"
            aria-hidden="true"
            className={`pointer-events-none absolute z-10 whitespace-nowrap rounded-md border border-line bg-panel px-2.5 py-1.5 text-xs font-light ${TOOLTIP_ALIGNMENT_CLASSES[tooltipAlignment]}`}
            style={{ bottom: `calc(${heightPercent}% + var(--spacing) * 6)` }}
          >
            <p className="text-text">{weekday}</p>
            <p className="text-muted">{copy.stats.barDetail(formatDuration(day.minutes), day.sessions)}</p>
          </div>
        )}
      </div>

      <span aria-hidden="true" className={`text-2xs ${day.isToday ? 'text-text' : 'text-muted'}`}>
        {day.isToday ? copy.stats.today : weekdayNarrow(day.key)}
      </span>
    </li>
  )
}
