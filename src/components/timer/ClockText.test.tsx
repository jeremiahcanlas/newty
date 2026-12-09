import { render, screen } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import { ClockText } from './ClockText'

const digitSlots = () => screen.getByTestId('clock-text').querySelectorAll('[data-digit]')

describe('ClockText', () => {
  it.each([
    ['25:00', 4],
    ['9:59', 3],
  ])('puts each digit of %s in its own fixed-width slot', (clock, digits) => {
    render(<ClockText clock={clock} />)
    // Lexend has no tabular figures, so the slots keep "1" as wide as "0" and the
    // centered clock stops shifting sideways every second.
    expect(digitSlots()).toHaveLength(digits)
    for (const slot of digitSlots()) expect(slot).toHaveClass('inline-block', 'w-[1ch]', 'text-center')
    expect(screen.getByTestId('clock-text')).toHaveTextContent(clock)
  })
})
