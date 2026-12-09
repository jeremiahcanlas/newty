import { fireEvent, render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it, vi } from 'vitest'
import { Ring } from './Ring'
import type { RingProps } from './Ring'

const MINUTE = 60_000

function renderRing(overrides: Partial<RingProps> = {}) {
  const onFocusMinutesChange = vi.fn()
  const props: RingProps = {
    phase: 'focus',
    status: 'ready',
    remainingMs: 25 * MINUTE,
    durationMs: 25 * MINUTE,
    focusMinutes: 25,
    onFocusMinutesChange,
    size: 'large',
    ...overrides,
  }
  render(<Ring {...props} />)
  return { onFocusMinutesChange }
}

describe('Ring as the focus length slider', () => {
  it('exposes the focus length to assistive tech', () => {
    renderRing()
    const slider = screen.getByRole('slider')
    expect(slider).toHaveAttribute('aria-valuemin', '1')
    expect(slider).toHaveAttribute('aria-valuemax', '60')
    expect(slider).toHaveAttribute('aria-valuenow', '25')
    expect(slider).toHaveAttribute('aria-valuetext', '25 minutes')
  })

  it.each([
    ['{ArrowRight}', 26],
    ['{ArrowUp}', 26],
    ['{ArrowLeft}', 24],
    ['{ArrowDown}', 24],
    ['{PageUp}', 30],
    ['{PageDown}', 20],
    ['{Home}', 1],
    ['{End}', 60],
  ])('changes the length with %s', async (key, minutes) => {
    const { onFocusMinutesChange } = renderRing()
    screen.getByRole('slider').focus()
    await userEvent.keyboard(key)
    expect(onFocusMinutesChange).toHaveBeenCalledWith(minutes)
  })

  it('follows a drag around the dial and stops when released', () => {
    const { onFocusMinutesChange } = renderRing()
    const slider = screen.getByRole('slider')
    slider.setPointerCapture = vi.fn()
    slider.getBoundingClientRect = () => new DOMRect(0, 0, 200, 200)

    fireEvent.pointerDown(slider, { pointerId: 1, clientX: 200, clientY: 100 })
    expect(onFocusMinutesChange).toHaveBeenLastCalledWith(15)
    fireEvent.pointerMove(slider, { pointerId: 1, clientX: 100, clientY: 200 })
    expect(onFocusMinutesChange).toHaveBeenLastCalledWith(30)
    fireEvent.pointerUp(slider, { pointerId: 1 })
    fireEvent.pointerMove(slider, { pointerId: 1, clientX: 0, clientY: 100 })
    expect(onFocusMinutesChange).toHaveBeenCalledTimes(2)
  })

  it.each([
    ['a press in the middle, where the clock is', { clientX: 140, clientY: 100 }],
    ['a right click', { clientX: 200, clientY: 100, button: 2 }],
  ])('ignores %s', (_, press) => {
    const { onFocusMinutesChange } = renderRing()
    const slider = screen.getByRole('slider')
    slider.setPointerCapture = vi.fn()
    slider.getBoundingClientRect = () => new DOMRect(0, 0, 200, 200)

    fireEvent.pointerDown(slider, { pointerId: 1, ...press })
    fireEvent.pointerMove(slider, { pointerId: 1, clientX: 100, clientY: 200 })
    expect(onFocusMinutesChange).not.toHaveBeenCalled()
  })

  it.each<[string, Partial<RingProps>]>([
    ['while running', { status: 'running' }],
    ['while paused', { status: 'paused' }],
    ['during a break', { phase: 'shortBreak', durationMs: 5 * MINUTE, remainingMs: 5 * MINUTE }],
    ['in the mini bar', { size: 'mini' }],
  ])('is not a slider %s', (_, overrides) => {
    renderRing(overrides)
    expect(screen.queryByRole('slider')).not.toBeInTheDocument()
  })
})

describe('Ring visuals', () => {
  it.each<RingProps['status']>(['ready', 'running', 'paused'])('glows steadily, without pulsing, while %s', (status) => {
    renderRing({ status })
    expect(screen.getByTestId('ring-arc')).toHaveClass('arc-glow')
    expect(screen.getByTestId('ring-arc').getAttribute('class')).not.toMatch(/animate-/)
  })

  it('fades the minute marks during a break', () => {
    renderRing({ phase: 'shortBreak', durationMs: 5 * MINUTE, remainingMs: 5 * MINUTE })
    expect(screen.getByTestId('ring-ticks')).toHaveClass('opacity-25')
  })

  it('keeps the minute marks bright during focus', () => {
    renderRing()
    expect(screen.getByTestId('ring-ticks')).not.toHaveClass('opacity-25')
  })

  it('has no minute marks in the mini bar', () => {
    renderRing({ size: 'mini' })
    expect(screen.queryByTestId('ring-ticks')).not.toBeInTheDocument()
  })
})
