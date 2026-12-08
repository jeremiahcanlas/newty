import { copy } from '../../content/copy'
import { weekdayLong } from '../../stats/format'
import type { ChartDay } from '../../stats/stats'

interface FocusTableProps {
  days: ChartDay[]
}

const { tableHeaders } = copy.stats

/** The chart's numbers as a table, for screen readers and anyone who prefers exact values. */
export function FocusTable({ days }: FocusTableProps) {
  return (
    <table className="w-full text-xs font-light">
      <caption className="mb-2.5 text-left text-muted">{copy.stats.chartTitle}</caption>
      <thead>
        <tr className="text-muted">
          <th scope="col" className="py-1.5 text-left font-light">
            {tableHeaders.day}
          </th>
          <th scope="col" className="py-1.5 text-right font-light">
            {tableHeaders.minutes}
          </th>
          <th scope="col" className="py-1.5 text-right font-light">
            {tableHeaders.sessions}
          </th>
        </tr>
      </thead>
      <tbody className="text-text">
        {days.map((day) => (
          <tr key={day.key} className="border-t border-track">
            <th scope="row" className="py-1.5 text-left font-light">
              {weekdayLong(day.key)}
            </th>
            <td className="py-1.5 text-right tabular-nums">{day.minutes}</td>
            <td className="py-1.5 text-right tabular-nums">{day.sessions}</td>
          </tr>
        ))}
      </tbody>
    </table>
  )
}
