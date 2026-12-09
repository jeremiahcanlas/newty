import { act, fireEvent, render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { copy } from '../../content/copy'
import { useSampleStore } from '../../store/sampleStore'
import { useStatsStore } from '../../store/statsStore'
import { resetStores } from '../../test/resetStores'
import { StatsPanel } from './StatsPanel'

// The sample week, as it lands when today is Tuesday 2026-12-08.
const SAMPLE_TOTALS = {
  '2026-12-02': { minutes: 100, sessions: 4 },
  '2026-12-03': { minutes: 50, sessions: 2 },
  '2026-12-04': { minutes: 125, sessions: 5 },
  '2026-12-06': { minutes: 25, sessions: 1 },
  '2026-12-07': { minutes: 75, sessions: 3 },
  '2026-12-08': { minutes: 75, sessions: 3 },
}

function renderPanel(totals: Record<string, { minutes: number; sessions: number }> = SAMPLE_TOTALS) {
  act(() => useStatsStore.getState().replaceTotals(totals))
  render(<StatsPanel />)
  return userEvent.setup()
}

const chartBars = () => within(screen.getByRole('list', { name: copy.stats.chartTitle })).getAllByRole('listitem')

beforeEach(() => {
  // Only the date is faked: Testing Library waits on a real setTimeout after each event.
  vi.useFakeTimers({ toFake: ['Date'] })
  vi.setSystemTime(new Date('2026-12-08T10:00:00'))
  resetStores()
})

afterEach(() => {
  vi.useRealTimers()
})

describe('StatsPanel', () => {
  it('sums up today in a sentence', () => {
    renderPanel()
    expect(screen.getByTestId('stats-lead')).toHaveTextContent('Today you focused for 1 h 15 m across 3 sessions.')
  })

  it('says "session" for a single one', () => {
    renderPanel({ '2026-12-08': { minutes: 25, sessions: 1 } })
    expect(screen.getByTestId('stats-lead')).toHaveTextContent('Today you focused for 25 m across 1 session.')
  })

  it('says so when nothing is finished yet today', () => {
    renderPanel({ '2026-12-07': { minutes: 50, sessions: 2 } })
    expect(screen.getByTestId('stats-lead')).toHaveTextContent('No focus sessions yet today.')
  })

  it('gives the streak and the best day of the week', () => {
    renderPanel()
    expect(screen.getByTestId('stats-sub')).toHaveTextContent('3 days in a row. Best day this week: Friday, 2 h 5 m.')
  })

  it('leaves out the streak until it reaches two days', () => {
    renderPanel({ '2026-12-08': { minutes: 25, sessions: 1 } })
    expect(screen.getByTestId('stats-sub')).toHaveTextContent(/^Best day this week: Tuesday, 25 m\.$/)
  })

  it('draws a bar for each of the last 7 days, today last', () => {
    renderPanel()
    expect(chartBars()).toHaveLength(7)
    expect(screen.getByRole('button', { name: 'Friday: 125 minutes, 5 sessions' })).toBeInTheDocument()
    expect(within(chartBars()[6] ?? document.body).getByText('today')).toBeInTheDocument()
  })

  it('labels only today and the best day with their minutes', () => {
    renderPanel()
    expect(screen.getAllByTestId('bar-value').map((label) => label.textContent)).toEqual(['125', '75'])
  })

  it('shows a day’s minutes and sessions on hover', async () => {
    const user = renderPanel()
    await user.hover(screen.getByRole('button', { name: 'Friday: 125 minutes, 5 sessions' }))
    expect(screen.getByTestId('chart-tooltip')).toHaveTextContent('Friday2 h 5 m, 5 sessions')
  })

  it('shows the same details when a bar gets keyboard focus', async () => {
    const user = renderPanel()
    await user.tab()
    expect(screen.getByTestId('chart-tooltip')).toHaveTextContent('Wednesday1 h 40 m, 4 sessions')
  })

  it('shows the details on a tap, even where a tap neither hovers nor focuses', () => {
    renderPanel()
    fireEvent.click(screen.getByRole('button', { name: 'Thursday: 50 minutes, 2 sessions' }))
    expect(screen.getByTestId('chart-tooltip')).toHaveTextContent('Thursday50 m, 2 sessions')
  })

  it('switches to a table with the same numbers', async () => {
    const user = renderPanel()
    await user.click(screen.getByRole('button', { name: 'show as a table' }))
    const table = screen.getByRole('table')
    expect(within(table).getAllByRole('columnheader').map((cell) => cell.textContent)).toEqual(['Day', 'Minutes', 'Sessions'])
    expect(within(table).getAllByRole('row')).toHaveLength(8)
    expect(within(table).getByRole('row', { name: 'Friday 125 5' })).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'show as a chart' })).toBeInTheDocument()
  })

  it('marks sample data and clears it on request', async () => {
    act(() => useSampleStore.getState().seedIfFirstVisit(new Date()))
    render(<StatsPanel />)
    const user = userEvent.setup()
    expect(screen.getByText(copy.stats.sampleNote)).toBeInTheDocument()
    await user.click(screen.getByRole('button', { name: 'clear sample' }))
    expect(useStatsStore.getState().totals).toEqual({})
    expect(screen.queryByText(copy.stats.sampleNote)).not.toBeInTheDocument()
  })

  it('invites a first session when there is nothing yet', () => {
    renderPanel({})
    expect(screen.getByText(copy.stats.empty)).toBeInTheDocument()
    expect(copy.stats.empty).toBe('No focus sessions yet. Finish one and it shows up here.')
    expect(screen.queryByRole('list', { name: copy.stats.chartTitle })).not.toBeInTheDocument()
  })
})
