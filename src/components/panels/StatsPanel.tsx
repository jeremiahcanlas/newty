import { useState } from 'react'
import { copy } from '../../content/copy'
import { useToday } from '../../hooks/useToday'
import { formatDuration, weekdayLong } from '../../stats/format'
import { getBestDay, getLastSevenDays, getStreak } from '../../stats/stats'
import type { ChartDay } from '../../stats/stats'
import { useSampleStore } from '../../store/sampleStore'
import { useStatsStore } from '../../store/statsStore'
import { FocusChart } from './FocusChart'
import { FocusTable } from './FocusTable'

// A "1 day in a row" streak reads oddly and says nothing yet.
const MIN_STREAK_SHOWN = 2

const TEXT_BUTTON_CLASSES =
  'self-start rounded text-xs font-light text-muted underline underline-offset-2 transition-colors hover:text-text focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus'

function summaryLine(streak: number, bestDay: ChartDay | undefined): string {
  const sentences: string[] = []
  if (streak >= MIN_STREAK_SHOWN) sentences.push(copy.stats.streak(streak))
  if (bestDay) sentences.push(copy.stats.bestDay(weekdayLong(bestDay.key), formatDuration(bestDay.minutes)))
  return sentences.join(' ')
}

export function StatsPanel() {
  const totals = useStatsStore((state) => state.totals)
  const sampleStatus = useSampleStore((state) => state.status)
  const clearSample = useSampleStore((state) => state.clearSample)
  const [showTable, setShowTable] = useState(false)
  const today = useToday()

  if (Object.keys(totals).length === 0) {
    return <p className="text-sm font-light text-muted">{copy.stats.empty}</p>
  }

  const days = getLastSevenDays(totals, today)
  const todayTotal = days.find((day) => day.isToday)
  const bestDay = getBestDay(days)
  const summary = summaryLine(getStreak(totals, today), bestDay)

  return (
    <div className="flex flex-col gap-6">
      {sampleStatus === 'showing' && (
        <div className="flex flex-wrap items-baseline gap-x-2 gap-y-1 text-xs font-light text-muted">
          <p>{copy.stats.sampleNote}</p>
          <button type="button" onClick={clearSample} className={TEXT_BUTTON_CLASSES}>
            {copy.stats.clearSample}
          </button>
        </div>
      )}

      <div className="flex flex-col gap-1.5">
        <p data-testid="stats-lead" className="text-sm font-light leading-relaxed text-text">
          {todayTotal && todayTotal.sessions > 0 ? (
            <>
              {copy.stats.todayLead.before} <em className="text-emphasis not-italic">{formatDuration(todayTotal.minutes)}</em>{' '}
              {copy.stats.todayLead.after(todayTotal.sessions)}
            </>
          ) : (
            copy.stats.noneToday
          )}
        </p>
        {summary && (
          <p data-testid="stats-sub" className="text-xs font-light text-muted">
            {summary}
          </p>
        )}
      </div>

      {showTable ? <FocusTable days={days} /> : <FocusChart days={days} bestKey={bestDay?.key} />}

      {/* Stays mounted while the view switches, so keyboard focus stays on it. */}
      <button type="button" onClick={() => setShowTable((current) => !current)} className={TEXT_BUTTON_CLASSES}>
        {showTable ? copy.stats.showChart : copy.stats.showTable}
      </button>
    </div>
  )
}
