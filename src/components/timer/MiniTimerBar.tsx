import { copy } from '../../content/copy'
import { ClockText } from './ClockText'
import { useSettingsStore } from '../../store/settingsStore'
import { Ring } from '../ring/Ring'
import { useTimerControls } from './useTimerControls'

interface MiniTimerBarProps {
  /** The panel is fading out, so the bar fades out with it. */
  isLeaving: boolean
  onReturnToTimer(): void
}

/** On phones, the timer shrinks into this bar while a panel fills the screen. */
export function MiniTimerBar({ isLeaving, onReturnToTimer }: MiniTimerBarProps) {
  const { timer, remainingMs, clock, primaryLabel, runPrimaryAction } = useTimerControls()
  const focusMinutes = useSettingsStore((state) => state.settings.focusMinutes)
  const isBreak = timer.phase !== 'focus'

  return (
    <div
      data-testid="mini-timer"
      className={`sticky top-0 z-10 flex items-center gap-3 border-b border-line bg-bg px-5 py-3 md:hidden ${isLeaving ? 'max-md:motion-safe:animate-fade-out' : 'max-md:motion-safe:animate-fade-in'}`}
    >
      {/* Stretched over the whole bar, so tapping anywhere goes back to the timer. The
          primary button is a sibling layered above it, not nested inside (buttons can't
          hold buttons). Sticky positioning makes the bar the box it stretches over. */}
      <button
        type="button"
        onClick={onReturnToTimer}
        className="absolute inset-0 focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-ring"
      >
        <span className="sr-only">{copy.miniTimer.backToTimer}</span>
      </button>
      <Ring
        phase={timer.phase}
        status={timer.status}
        remainingMs={remainingMs}
        durationMs={timer.durationMs}
        focusMinutes={focusMinutes}
        size="mini"
      />
      <span className={`text-xl font-extralight ${isBreak ? 'text-break' : 'text-ink'}`}>
        <ClockText clock={clock} />
      </span>
      <button
        type="button"
        onClick={runPrimaryAction}
        // relative: painted above the stretched button, so taps reach this one.
        className="relative ml-auto rounded border border-line px-4 py-1.5 text-xs font-light tracking-wider text-text transition-colors hover:border-muted focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
      >
        {primaryLabel}
      </button>
    </div>
  )
}
