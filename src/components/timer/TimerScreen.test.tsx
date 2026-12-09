import { act, cleanup, render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import type { ReactNode } from 'react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { useSettingsStore } from '../../store/settingsStore'
import { useTimerStore } from '../../store/timerStore'
import { resetStores } from '../../test/resetStores'
import { TimerScreen } from './TimerScreen'

const MINUTE = 60_000

function renderScreen(extra?: ReactNode) {
  const user = userEvent.setup()
  render(
    <>
      {extra}
      <TimerScreen />
    </>,
  )
  return user
}

const mode = () => screen.getByTestId('mode-label')
const clock = () => screen.getByTestId('clock')
const timer = () => useTimerStore.getState()

beforeEach(() => {
  // Only the clock and the display tick are faked: Testing Library waits on a real
  // setTimeout after each event and can only advance Jest's fake timers, not Vitest's.
  vi.useFakeTimers({ toFake: ['Date', 'setInterval', 'clearInterval'] })
  vi.setSystemTime(new Date('2026-12-08T10:00:00'))
  resetStores()
  document.title = 'newty'
})

afterEach(() => {
  vi.useRealTimers()
})

describe('TimerScreen', () => {
  it('waits in ready with only the focus button', () => {
    renderScreen()
    expect(mode()).toHaveTextContent('ready')
    expect(screen.getByRole('button', { name: 'focus' })).toBeInTheDocument()
    expect(screen.queryByRole('button', { name: 'reset' })).not.toBeInTheDocument()
    expect(screen.queryByRole('button', { name: 'skip' })).not.toBeInTheDocument()
    expect(document.title).toBe('newty')
  })

  it('counts down once focus starts', async () => {
    const user = renderScreen()
    await user.click(screen.getByRole('button', { name: 'focus' }))
    expect(screen.getByRole('button', { name: 'pause' })).toBeInTheDocument()
    expect(mode()).toHaveTextContent('focus')
    expect(screen.getByRole('button', { name: 'reset' })).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'skip' })).toBeInTheDocument()
    expect(document.title).toBe('25:00 focus – newty')

    act(() => vi.advanceTimersByTime(78_000))
    expect(clock()).toHaveTextContent('23:42')
  })

  it('pauses and resumes with Space', async () => {
    const user = renderScreen()
    act(() => timer().start(Date.now()))
    await user.keyboard(' ')
    expect(screen.getByRole('button', { name: 'resume' })).toBeInTheDocument()
    expect(mode()).toHaveTextContent('paused')
    await user.keyboard(' ')
    expect(screen.getByRole('button', { name: 'pause' })).toBeInTheDocument()
  })

  it('pauses once when Space is pressed on the focused pause button', async () => {
    const user = renderScreen()
    act(() => timer().start(Date.now()))
    screen.getByRole('button', { name: 'pause' }).focus()
    await user.keyboard(' ')
    expect(timer().timer.status).toBe('paused')
  })

  it('resets with R', async () => {
    const user = renderScreen()
    act(() => timer().start(Date.now()))
    act(() => vi.advanceTimersByTime(5 * MINUTE))
    await user.keyboard('r')
    expect(mode()).toHaveTextContent('ready')
    expect(clock()).toHaveTextContent('25:00')
  })

  it('skips with S, like the skip button', async () => {
    const user = renderScreen()
    act(() => timer().start(Date.now()))
    await user.keyboard('s')
    expect(mode()).toHaveTextContent('ready')
    expect(screen.getByRole('button', { name: 'take a break' })).toBeInTheDocument()
  })

  it('skips to a ready break with the skip button', async () => {
    const user = renderScreen()
    act(() => timer().start(Date.now()))
    await user.click(screen.getByRole('button', { name: 'skip' }))
    expect(mode()).toHaveTextContent('ready')
    expect(screen.getByRole('button', { name: 'take a break' })).toBeInTheDocument()
    expect(clock()).toHaveTextContent('5:00')
  })

  it('fades a round, pulsing glow behind the digits in while running and out on pause', async () => {
    const user = renderScreen()
    const glow = () => screen.getByTestId('timer-glow')
    const pulse = () => screen.getByTestId('timer-glow-pulse')
    expect(glow()).toHaveClass('opacity-0', 'motion-safe:transition-opacity')
    // Shown in both themes (light mode has its own background so the glow reads there too).
    expect(glow()).not.toHaveClass('hidden')
    await user.click(screen.getByRole('button', { name: 'focus' }))
    expect(glow()).toHaveClass('opacity-100')
    expect(pulse()).toHaveClass('rounded-full', 'motion-safe:animate-breathe')
    expect(pulse()).not.toHaveClass('[animation-play-state:paused]')
    // The digits keep a still halo; the pulse is the round glow, not their text-shadow.
    expect(clock()).toHaveClass('dark:halo')
    expect(clock().className).not.toMatch(/animate-/)
    await user.click(screen.getByRole('button', { name: 'pause' }))
    expect(glow()).toHaveClass('opacity-0')
    // Frozen rather than reset, so resuming continues the swell where it was.
    expect(pulse()).toHaveClass('[animation-play-state:paused]')
  })

  it('shows one dot per session in the cycle', () => {
    act(() => useTimerStore.setState({ timer: { ...timer().timer, completedInCycle: 2 } }))
    renderScreen()
    const dots = screen.getByRole('img', { name: '2 of 4 focus sessions done' })
    expect(dots.children).toHaveLength(4)
    expect(dots.querySelectorAll('[data-filled="true"]')).toHaveLength(2)
  })

  it('never shows more sessions done than the cycle holds', () => {
    act(() => useSettingsStore.getState().updateSettings({ longBreakEvery: 2 }))
    act(() => useTimerStore.setState({ timer: { ...timer().timer, completedInCycle: 3 } }))
    renderScreen()
    const dots = screen.getByRole('img', { name: '2 of 2 focus sessions done' })
    expect(dots.querySelectorAll('[data-filled="true"]')).toHaveLength(2)
  })

  it('ignores Space while typing in a field', async () => {
    const user = renderScreen(<input aria-label="scratch" />)
    await user.click(screen.getByRole('textbox', { name: 'scratch' }))
    await user.keyboard(' ')
    expect(timer().timer.status).toBe('ready')
  })
})

describe('TimerScreen drag hint', () => {
  const hint = () => screen.getByText('drag the ring to change')

  it('fades out for the rest of the visit once the ring is used', async () => {
    const user = renderScreen()
    expect(hint()).toHaveClass('opacity-100')
    expect(hint()).toHaveClass('motion-safe:transition-opacity')

    screen.getByRole('slider', { name: 'focus length' }).focus()
    await user.keyboard('{ArrowUp}')
    expect(hint()).toHaveClass('opacity-0')
    expect(hint()).toHaveAttribute('aria-hidden', 'true')
  })

  it('hangs below the clock without taking space, so the clock stays put on start and reset', () => {
    renderScreen()
    expect(hint()).toHaveClass('absolute', 'top-full')
  })

  it('shows again on the next visit', async () => {
    const user = renderScreen()
    screen.getByRole('slider', { name: 'focus length' }).focus()
    await user.keyboard('{ArrowUp}')
    cleanup()
    renderScreen()
    expect(hint()).toHaveClass('opacity-100')
  })

  it('stays away when hints are turned off in settings', () => {
    useSettingsStore.getState().updateSettings({ showHints: false })
    renderScreen()
    expect(screen.queryByText('drag the ring to change')).not.toBeInTheDocument()
  })
})
