import { act, render } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import type { ChimeKind, ChimeScheduler } from '../audio/chime'
import { toDayKey } from '../stats/stats'
import { useSettingsStore } from '../store/settingsStore'
import { useStatsStore } from '../store/statsStore'
import { useTimerStore } from '../store/timerStore'
import { resetStores } from '../test/resetStores'
import { useSessionEngine } from './useSessionEngine'

interface ScheduleCall {
  kind: ChimeKind
  endsAt: number
  volume: number
  onDue: () => void
  cancel: ReturnType<typeof vi.fn>
  /** How far the audio clock has fallen behind the wall clock since this chime was scheduled. */
  lagMs: number
}

function createFakeScheduler() {
  const calls: ScheduleCall[] = []
  const readyListeners = new Set<() => void>()
  const scheduler: ChimeScheduler = {
    schedule(kind, endsAt, volume, onDue) {
      const cancel = vi.fn()
      const call = { kind, endsAt, volume, onDue, cancel, lagMs: 0 }
      calls.push(call)
      return { cancel, msUntilStart: () => endsAt - Date.now() + call.lagMs }
    },
    onReady(listener) {
      readyListeners.add(listener)
      return () => readyListeners.delete(listener)
    },
  }
  const latest = () => {
    const call = calls.at(-1)
    if (!call) throw new Error('expected a scheduled chime')
    return call
  }
  /** Stands in for the first click or key press creating the audio context. */
  const announceReady = () => {
    for (const listener of readyListeners) listener()
  }
  return { scheduler, calls, latest, announceReady }
}

function EngineHost({ scheduler }: { scheduler: ChimeScheduler }) {
  useSessionEngine(scheduler)
  return null
}

function sessionsOn(time: number) {
  return useStatsStore.getState().totals[toDayKey(new Date(time))]?.sessions ?? 0
}

const timer = () => useTimerStore.getState()

beforeEach(resetStores)

afterEach(() => {
  vi.useRealTimers()
})

describe('useSessionEngine', () => {
  it('schedules the chime when a session starts', () => {
    const fake = createFakeScheduler()
    render(<EngineHost scheduler={fake.scheduler} />)
    act(() => timer().start(Date.now()))
    expect(fake.calls).toHaveLength(1)
    expect(fake.latest()).toMatchObject({ kind: 'focusEnd', endsAt: timer().timer.endsAt, volume: 0.6 })
  })

  it('cancels the chime on pause and on unmount', () => {
    const fake = createFakeScheduler()
    const view = render(<EngineHost scheduler={fake.scheduler} />)
    act(() => timer().start(Date.now()))
    act(() => timer().pause(Date.now()))
    expect(fake.calls[0]?.cancel).toHaveBeenCalled()
    act(() => timer().resume(Date.now()))
    view.unmount()
    expect(fake.latest().cancel).toHaveBeenCalled()
  })

  it('reschedules with the new volume when it changes mid-session', () => {
    const fake = createFakeScheduler()
    render(<EngineHost scheduler={fake.scheduler} />)
    act(() => timer().start(Date.now()))
    act(() => useSettingsStore.getState().updateSettings({ chimeVolume: 0.2 }))
    expect(fake.calls[0]?.cancel).toHaveBeenCalled()
    expect(fake.latest().volume).toBe(0.2)
  })

  it('counts a session once when the chime, the fallback and a tab switch all fire', () => {
    vi.useFakeTimers()
    vi.setSystemTime(new Date(2026, 11, 8, 10, 0))
    const fake = createFakeScheduler()
    render(<EngineHost scheduler={fake.scheduler} />)
    act(() => timer().start(Date.now()))
    act(() => timer().pause(Date.now()))
    act(() => timer().resume(Date.now()))
    const focusChime = fake.latest()

    act(() => vi.advanceTimersByTime(focusChime.endsAt - Date.now() + 1_000))
    act(() => focusChime.onDue())
    act(() => {
      document.dispatchEvent(new Event('visibilitychange'))
    })

    expect(sessionsOn(focusChime.endsAt)).toBe(1)
  })

  it('lets the chime ring when a timer ends the session before the audio marker fires', () => {
    vi.useFakeTimers()
    const fake = createFakeScheduler()
    render(<EngineHost scheduler={fake.scheduler} />)
    act(() => timer().start(Date.now()))
    const focusChime = fake.latest()
    // The audio clock runs a little behind Date.now(), so the once-a-second recheck
    // reaches endsAt before the marker does. onDue is never called here.
    act(() => vi.advanceTimersByTime(focusChime.endsAt - Date.now()))
    expect(timer().timer.phase).toBe('shortBreak')
    expect(focusChime.cancel).not.toHaveBeenCalled()
  })

  it('moves the chime once the audio clock has fallen well behind, as after sleep', () => {
    vi.useFakeTimers()
    const fake = createFakeScheduler()
    render(<EngineHost scheduler={fake.scheduler} />)
    act(() => timer().start(Date.now()))
    const stale = fake.latest()
    stale.lagMs = 10 * 60_000
    act(() => vi.advanceTimersByTime(1_000))
    expect(stale.cancel).toHaveBeenCalled()
    expect(fake.calls).toHaveLength(2)
    expect(fake.latest().endsAt).toBe(stale.endsAt)
  })

  it('rings at once when the session ends with its chime still minutes away', () => {
    vi.useFakeTimers()
    const fake = createFakeScheduler()
    render(<EngineHost scheduler={fake.scheduler} />)
    act(() => timer().start(Date.now()))
    const stale = fake.latest()
    // The laptop slept past the end: the wall clock jumped, the audio clock didn't.
    const sleptMs = 30 * 60_000
    stale.lagMs = sleptMs
    act(() => vi.setSystemTime(Date.now() + sleptMs))
    act(() => {
      document.dispatchEvent(new Event('visibilitychange'))
    })
    expect(stale.cancel).toHaveBeenCalled()
    // The chime that rings now comes before the one for the break that starts by itself.
    expect(fake.calls[1]).toMatchObject({ kind: 'focusEnd', endsAt: Date.now() })
  })

  it('records a session that ended while the page was closed, and leaves the break ready', () => {
    const endedAt = Date.now() - 60_000
    timer().start(endedAt - 25 * 60_000)
    const fake = createFakeScheduler()
    render(<EngineHost scheduler={fake.scheduler} />)
    expect(timer().timer).toMatchObject({ phase: 'shortBreak', status: 'ready' })
    expect(sessionsOn(endedAt)).toBe(1)
    expect(fake.calls).toHaveLength(0)
  })

  it('schedules the chime again once audio is unlocked, for a session already running at load', () => {
    act(() => timer().start(Date.now()))
    const fake = createFakeScheduler()
    render(<EngineHost scheduler={fake.scheduler} />)
    const beforeAudio = fake.latest()
    act(() => fake.announceReady())
    expect(fake.calls).toHaveLength(2)
    expect(beforeAudio.cancel).toHaveBeenCalled()
    expect(fake.latest()).toMatchObject({ kind: 'focusEnd', endsAt: timer().timer.endsAt })
  })

  it('still ends the session when a signal arrives before the clock says it is due', () => {
    vi.useFakeTimers()
    const startedAt = Date.now()
    const fake = createFakeScheduler()
    render(<EngineHost scheduler={fake.scheduler} />)
    act(() => timer().start(startedAt))
    const { endsAt, durationMs } = timer().timer
    // The wall clock steps back 5 s (a time sync after waking), so the fallback
    // timeout fires while Date.now() is still short of endsAt.
    act(() => vi.setSystemTime(startedAt - 5_000))
    act(() => vi.advanceTimersByTime(durationMs + 250))
    expect(timer().timer.phase).toBe('focus')
    act(() => vi.advanceTimersByTime(6_000))
    expect(timer().timer.phase).toBe('shortBreak')
    expect(sessionsOn(endsAt ?? 0)).toBe(1)
  })
})
