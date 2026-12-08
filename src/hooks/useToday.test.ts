import { act, renderHook } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { toDayKey } from '../stats/stats'
import { useToday } from './useToday'

beforeEach(() => {
  vi.useFakeTimers()
  vi.setSystemTime(new Date('2026-12-08T23:59:00'))
})

afterEach(() => {
  vi.useRealTimers()
})

describe('useToday', () => {
  it('gives the current date', () => {
    const { result } = renderHook(() => useToday())
    expect(toDayKey(result.current)).toBe('2026-12-08')
  })

  it('moves on to the next day at midnight', () => {
    const { result } = renderHook(() => useToday())
    act(() => vi.advanceTimersByTime(61_000))
    expect(toDayKey(result.current)).toBe('2026-12-09')
  })

  it('keeps moving on, night after night', () => {
    const { result } = renderHook(() => useToday())
    act(() => vi.advanceTimersByTime(61_000))
    act(() => vi.advanceTimersByTime(24 * 60 * 60 * 1000))
    expect(toDayKey(result.current)).toBe('2026-12-10')
  })

  it('catches up when the tab comes back after the computer slept through midnight', () => {
    const { result } = renderHook(() => useToday())
    // Asleep: the clock moves on but no timer fires.
    act(() => {
      vi.setSystemTime(new Date('2026-12-09T08:00:00'))
      document.dispatchEvent(new Event('visibilitychange'))
    })
    expect(toDayKey(result.current)).toBe('2026-12-09')
  })
})
