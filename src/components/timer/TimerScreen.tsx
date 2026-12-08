import { unlockAudio } from '../../audio/chime'
import { copy } from '../../content/copy'
import { useDocumentTitle } from '../../hooks/useDocumentTitle'
import { useKeyboardShortcuts } from '../../hooks/useKeyboardShortcuts'
import { useNow } from '../../hooks/useNow'
import { formatClock } from '../../stats/format'
import { useSettingsStore } from '../../store/settingsStore'
import { useTasksStore } from '../../store/tasksStore'
import { useTimerStore } from '../../store/timerStore'
import { getRemainingMs } from '../../timer/timerRules'
import type { Phase, TimerStatus } from '../../timer/types'
import { LiveRegion } from '../LiveRegion'
import { Nav } from '../Nav'
import type { PanelId } from '../panelIds'
import { Ring } from '../ring/Ring'
import { Controls } from './Controls'
import { SessionDots } from './SessionDots'

interface TimerScreenProps {
  openPanel: PanelId | null
  onTogglePanel(id: PanelId): void
}

const timerActions = () => useTimerStore.getState()

function primaryLabel(status: TimerStatus, phase: Phase): string {
  if (status === 'running') return copy.primary.pause
  if (status === 'paused') return copy.primary.resume
  return phase === 'focus' ? copy.primary.startFocus : copy.primary.startBreak
}

const PRIMARY_ACTIONS: Record<TimerStatus, () => void> = {
  ready: () => timerActions().start(Date.now()),
  running: () => timerActions().pause(Date.now()),
  paused: () => timerActions().resume(Date.now()),
}

export function TimerScreen({ openPanel, onTogglePanel }: TimerScreenProps) {
  const timer = useTimerStore((state) => state.timer)
  const focusMinutes = useSettingsStore((state) => state.settings.focusMinutes)
  const longBreakEvery = useSettingsStore((state) => state.settings.longBreakEvery)
  const updateSettings = useSettingsStore((state) => state.updateSettings)
  const currentTask = useTasksStore((state) => state.tasks.find((task) => task.id === state.currentTaskId))

  const now = useNow(timer.status === 'running')
  const remainingMs = getRemainingMs(timer, now)
  const clock = formatClock(remainingMs)
  const isBreak = timer.phase !== 'focus'
  const hasStarted = timer.status !== 'ready'

  useDocumentTitle(hasStarted ? copy.documentTitle(clock, timer.phase) : copy.appName)

  function runPrimaryAction() {
    // Every start goes through a click or key press, the moment browsers allow audio to begin.
    unlockAudio()
    PRIMARY_ACTIONS[timer.status]()
  }

  useKeyboardShortcuts({
    ' ': runPrimaryAction,
    r: hasStarted ? () => timerActions().reset() : undefined,
    s: hasStarted ? () => timerActions().skip() : undefined,
  })

  const taskLine = currentTask && (isBreak ? copy.upNext(currentTask.title) : currentTask.title)

  return (
    <section className="flex min-h-dvh w-full flex-col items-center px-6">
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
          onFocusMinutesChange={(minutes) => updateSettings({ focusMinutes: minutes })}
          size="large"
        >
          <div className="flex flex-col items-center gap-3">
            <SessionDots total={longBreakEvery} done={timer.completedInCycle} isBreak={isBreak} />
            <p
              data-testid="clock"
              className={`text-6xl leading-none font-extralight tabular-nums text-ink dark:halo sm:text-7xl ${isBreak ? 'dark:text-break' : ''}`}
            >
              {clock}
            </p>
            {!hasStarted && !isBreak && <p className="text-xs font-light text-muted">{copy.ring.dragHint}</p>}
          </div>
        </Ring>

        <p className="mt-8 min-h-5 text-sm font-light text-muted">{taskLine}</p>

        <div className="mt-6">
          <Controls
            primaryLabel={primaryLabel(timer.status, timer.phase)}
            showSessionControls={hasStarted}
            onPrimary={runPrimaryAction}
            onReset={() => timerActions().reset()}
            onSkip={() => timerActions().skip()}
          />
        </div>
      </div>

      <div className="pb-6">
        <Nav openPanel={openPanel} onToggle={onTogglePanel} />
      </div>

      <LiveRegion />
    </section>
  )
}
