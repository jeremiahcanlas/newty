import { beforeEach, describe, expect, it, vi } from 'vitest'
import { showSessionNotification } from '../notifications/notify'
import { toDayKey } from '../stats/stats'
import { useSampleStore } from '../store/sampleStore'
import { useStatsStore } from '../store/statsStore'
import { STORAGE_KEYS } from '../store/storageKeys'
import { useTasksStore } from '../store/tasksStore'
import { useTimerStore } from '../store/timerStore'
import { resetStores } from '../test/resetStores'
import { completeSessionIfDue } from './completeSession'

vi.mock('../notifications/notify', { spy: true })

const FOCUS_MS = 25 * 60_000
const NOW = new Date(2026, 11, 8, 10, 0).getTime()
const TODAY = toDayKey(new Date(NOW))
const ON_TIME = { stale: false }

function startFocusEndingAt(endsAt: number) {
  useTimerStore.getState().start(endsAt - FOCUS_MS)
}

beforeEach(() => {
  resetStores()
  vi.mocked(showSessionNotification).mockClear()
})

describe('completeSessionIfDue', () => {
  it('does nothing before the session ends', () => {
    startFocusEndingAt(NOW + 1_000)
    expect(completeSessionIfDue(NOW, ON_TIME)).toBe(false)
    expect(useStatsStore.getState().totals).toEqual({})
    expect(useTimerStore.getState().timer).toMatchObject({ phase: 'focus', status: 'running' })
  })

  it('records a finished focus session and moves to a short break', () => {
    useTasksStore.getState().addTask('write the case study')
    startFocusEndingAt(NOW)
    expect(completeSessionIfDue(NOW, ON_TIME)).toBe(true)
    expect(useStatsStore.getState().totals[TODAY]).toEqual({ minutes: 25, sessions: 1 })
    expect(useTasksStore.getState().tasks[0]?.sessions).toBe(1)
    expect(useTimerStore.getState().timer.phase).toBe('shortBreak')
    expect(showSessionNotification).toHaveBeenCalledWith('focus', 'shortBreak')
  })

  it('counts a session once when called again', () => {
    startFocusEndingAt(NOW)
    completeSessionIfDue(NOW, ON_TIME)
    expect(completeSessionIfDue(NOW, ON_TIME)).toBe(false)
    expect(useStatsStore.getState().totals[TODAY]).toEqual({ minutes: 25, sessions: 1 })
  })

  it('counts a session once when another tab already finished it', () => {
    startFocusEndingAt(NOW)
    const timerBefore = useTimerStore.getState().timer
    const statsBefore = useStatsStore.getState()
    completeSessionIfDue(NOW, ON_TIME)

    // This tab's memory goes back to before the completion, as if the other tab's
    // storage event hasn't arrived yet; what was saved stays as the other tab left it.
    const savedTimer = localStorage.getItem(STORAGE_KEYS.timer)
    const savedStats = localStorage.getItem(STORAGE_KEYS.stats)
    useTimerStore.setState({ timer: timerBefore })
    useStatsStore.setState({ totals: statsBefore.totals, lastRecordedSessionId: statsBefore.lastRecordedSessionId })
    localStorage.setItem(STORAGE_KEYS.timer, savedTimer ?? '')
    localStorage.setItem(STORAGE_KEYS.stats, savedStats ?? '')

    expect(completeSessionIfDue(NOW, ON_TIME)).toBe(false)
    expect(useStatsStore.getState().totals[TODAY]).toEqual({ minutes: 25, sessions: 1 })
  })

  it('clears the sample week on the first real session', () => {
    useSampleStore.getState().seedIfFirstVisit(new Date(NOW))
    startFocusEndingAt(NOW)
    completeSessionIfDue(NOW, ON_TIME)
    expect(useStatsStore.getState().totals).toEqual({ [TODAY]: { minutes: 25, sessions: 1 } })
    expect(useSampleStore.getState().status).toBe('removed')
  })

  it('records a session that ended while the page was closed, without starting the break or notifying', () => {
    startFocusEndingAt(NOW)
    expect(completeSessionIfDue(NOW + 60_000, { stale: true })).toBe(true)
    expect(useTimerStore.getState().timer).toMatchObject({ phase: 'shortBreak', status: 'ready' })
    expect(showSessionNotification).not.toHaveBeenCalled()
  })

  it('dates a session by when it ended, not when it was processed', () => {
    const beforeMidnight = new Date(2026, 11, 8, 23, 59, 30).getTime()
    const afterMidnight = new Date(2026, 11, 9, 0, 0, 10).getTime()
    startFocusEndingAt(beforeMidnight)
    completeSessionIfDue(afterMidnight, ON_TIME)
    expect(useStatsStore.getState().totals).toEqual({ '2026-12-08': { minutes: 25, sessions: 1 } })
  })
})
