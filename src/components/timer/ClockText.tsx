interface ClockTextProps {
  /** "M:SS" or "MM:SS", as formatClock writes it. */
  clock: string
}

function Digit({ value }: { value: string }) {
  // 1ch is the width of "0". Each slot is that wide, so a narrow "1" takes the same room as "0".
  return (
    <span data-digit className="inline-block w-[1ch] text-center">
      {value}
    </span>
  )
}

/**
 * The clock with equal-width digits. Lexend has no tabular figures (tabular-nums does
 * nothing in it), so without the slots the centered clock shifts sideways every second.
 */
export function ClockText({ clock }: ClockTextProps) {
  const [minutes = '', seconds = ''] = clock.split(':')
  const minuteTens = minutes.length > 1 ? minutes.charAt(0) : null

  return (
    <span data-testid="clock-text">
      {minuteTens && <Digit value={minuteTens} />}
      <Digit value={minutes.charAt(minutes.length - 1)} />:
      <Digit value={seconds.charAt(0)} />
      <Digit value={seconds.charAt(1)} />
    </span>
  )
}
