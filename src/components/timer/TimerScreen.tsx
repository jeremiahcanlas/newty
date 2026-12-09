import { useState } from 'react'
import { copy } from '../../content/copy'
import { useDocumentTitle } from '../../hooks/useDocumentTitle'
import { useKeyboardShortcuts } from '../../hooks/useKeyboardShortcuts'
import { useSettingsStore } from '../../store/settingsStore'
import { useTasksStore } from '../../store/tasksStore'
import { Ring } from '../ring/Ring'
import { ClockText } from './ClockText'
import { Controls } from './Controls'
import { SessionDots } from './SessionDots'
import { useTimerControls } from './useTimerControls'

export function TimerScreen() {
  const { timer, remainingMs, clock, primaryLabel, runPrimaryAction, reset, skip } = useTimerControls()
  const focusMinutes = useSettingsStore((state) => state.settings.focusMinutes)
  const longBreakEvery = useSettingsStore((state) => state.settings.longBreakEvery)
  const showHints = useSettingsStore((state) => state.settings.showHints)
  const updateSettings = useSettingsStore((state) => state.updateSettings)
  const currentTask = useTasksStore((state) => state.tasks.find((task) => task.id === state.currentTaskId))

  const isBreak = timer.phase !== 'focus'
  const hasStarted = timer.status !== 'ready'
  const isRunning = timer.status === 'running'
  // Component state, not saved: the hint fades once the ring is used and returns next visit.
  const [hasUsedRing, setHasUsedRing] = useState(false)

  useDocumentTitle(hasStarted ? copy.documentTitle(clock, timer.phase) : copy.appName)

  // Mounted (if hidden) on phones while a panel is open, so Space still pauses from there.
  useKeyboardShortcuts({
    ' ': runPrimaryAction,
    r: hasStarted ? reset : undefined,
    s: hasStarted ? skip : undefined,
  })

  const taskLine = currentTask && (isBreak ? copy.upNext(currentTask.title) : currentTask.title)

  return (
    <div className="flex w-full flex-1 flex-col items-center px-6">
      <header className="flex w-full items-baseline justify-between pt-5">
        <h1 className="text-xl font-extralight tracking-wide text-wordmark">{copy.appName}</h1>
        <p data-testid="mode-label" className="text-xs font-light text-muted">
          {copy.mode[timer.status === 'running' ? timer.phase : timer.status]}
        </p>
      </header>

      {/* The timer sits centered in the space between the header and the nav. */}
      <div className="flex flex-1 flex-col items-center justify-center py-8">
        <Ring
          phase={timer.phase}
          status={timer.status}
          remainingMs={remainingMs}
          durationMs={timer.durationMs}
          focusMinutes={focusMinutes}
          onFocusMinutesChange={(minutes) => {
            updateSettings({ focusMinutes: minutes })
            setHasUsedRing(true)
          }}
          size="large"
        >
          {/* Always rendered so it can fade: the outer box fades in and out with running,
              and the inner circle pulses, frozen while paused so resuming carries on. */}
          <div
            data-testid="timer-glow"
            aria-hidden="true"
            className={`pointer-events-none absolute inset-[18%] duration-1000 ease-in-out motion-safe:transition-opacity ${isRunning ? 'opacity-100' : 'opacity-0'}`}
          >
            <div
              data-testid="timer-glow-pulse"
              className={`timer-glow size-full rounded-full motion-safe:animate-breathe ${isRunning ? '' : '[animation-play-state:paused]'} ${isBreak ? 'text-break' : 'text-focus'}`}
            />
          </div>
          {/* relative: painted above the glow, which is positioned. */}
          <div className="relative flex flex-col items-center gap-3">
            <SessionDots total={longBreakEvery} done={timer.completedInCycle} isBreak={isBreak} />
            <p
              data-testid="clock"
              className={`text-6xl leading-none font-extralight text-ink dark:halo sm:text-7xl ${isBreak ? 'dark:text-break' : ''}`}
            >
              <ClockText clock={clock} />
            </p>
            {showHints && !hasStarted && !isBreak && (
              // Hangs below the clock, out of the flow: the clock stays put when it comes and goes.
              <p
                aria-hidden={hasUsedRing}
                className={`absolute top-full mt-3 text-xs font-light whitespace-nowrap text-muted duration-700 motion-safe:transition-opacity ${hasUsedRing ? 'opacity-0' : 'opacity-100'}`}
              >
                {copy.ring.dragHint}
              </p>
            )}
          </div>
        </Ring>

        <p data-testid="task-line" className="mt-8 min-h-5 max-w-full truncate text-sm font-light text-muted">
          {taskLine}
        </p>

        <div className="mt-6">
          <Controls
            primaryLabel={primaryLabel}
            showSessionControls={hasStarted}
            onPrimary={runPrimaryAction}
            onReset={reset}
            onSkip={skip}
          />
        </div>
      </div>
    </div>
  )
}
