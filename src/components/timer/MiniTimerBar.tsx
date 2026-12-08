import { useSettingsStore } from '../../store/settingsStore'
import { Ring } from '../ring/Ring'
import { useTimerControls } from './useTimerControls'

/** On phones, the timer shrinks into this bar while a panel fills the screen. */
export function MiniTimerBar() {
  const { timer, remainingMs, clock, primaryLabel, runPrimaryAction } = useTimerControls()
  const focusMinutes = useSettingsStore((state) => state.settings.focusMinutes)
  const isBreak = timer.phase !== 'focus'

  return (
    <div
      data-testid="mini-timer"
      className="sticky top-0 z-10 flex items-center gap-3 border-b border-line bg-bg px-5 py-3 md:hidden"
    >
      <Ring
        phase={timer.phase}
        status={timer.status}
        remainingMs={remainingMs}
        durationMs={timer.durationMs}
        focusMinutes={focusMinutes}
        size="mini"
      />
      <span className={`text-xl font-extralight tabular-nums ${isBreak ? 'text-break' : 'text-ink'}`}>{clock}</span>
      <button
        type="button"
        onClick={runPrimaryAction}
        className="ml-auto rounded border border-line px-4 py-1.5 text-xs font-light tracking-wider text-text transition-colors hover:border-muted focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus"
      >
        {primaryLabel}
      </button>
    </div>
  )
}
