import type { PanelId } from '../components/panelIds'
import type { Phase } from '../timer/types'

// Every string a person reads in newty lives here, so the voice stays consistent
// and components never hardcode copy.

const APP_NAME = 'newty'

const PHASE_NAMES: Record<Phase, string> = {
  focus: 'focus',
  shortBreak: 'short break',
  longBreak: 'long break',
}

const PHASE_SENTENCE_NAMES: Record<Phase, string> = {
  focus: 'Focus',
  shortBreak: 'Short break',
  longBreak: 'Long break',
}

export const copy = {
  appName: APP_NAME,
  /** The label at the top right: the phase while running, otherwise the status. */
  mode: { ...PHASE_NAMES, paused: 'paused', ready: 'ready' } satisfies Record<Phase | 'paused' | 'ready', string>,
  primary: {
    startFocus: 'focus',
    startBreak: 'take a break',
    pause: 'pause',
    resume: 'resume',
  },
  controls: {
    reset: 'reset',
    skip: 'skip',
  },
  panel: {
    close: 'close',
  },
  nav: {
    label: 'panels',
    tasks: 'tasks',
    stats: 'stats',
    settings: 'settings',
  } satisfies Record<PanelId | 'label', string>,
  documentTitle: (clock: string, phase: Phase): string => `${clock} ${PHASE_NAMES[phase]} – ${APP_NAME}`,
  ring: {
    label: 'focus length',
    valueText: (minutes: number): string => (minutes === 1 ? '1 minute' : `${minutes} minutes`),
    dragHint: 'drag the ring to change',
  },
  sessionDots: (done: number, total: number): string => `${done} of ${total} focus sessions done`,
  tasks: {
    addLabel: 'add a task',
    empty: "No tasks yet. Add what you're working on.",
    clearDone: 'clear done',
    markDone: (title: string): string => `Mark "${title}" done`,
    edit: (title: string): string => `Edit "${title}"`,
    rename: (title: string): string => `Rename "${title}"`,
    delete: (title: string): string => `Delete "${title}"`,
    sessions: (count: number): string => (count === 1 ? '1 focus session' : `${count} focus sessions`),
  },
  upNext: (taskTitle: string): string => `up next: ${taskTitle}`,
  /** Read out by screen readers when the phase changes, not every second. */
  announcements: {
    started: (phase: Phase): string => `${PHASE_SENTENCE_NAMES[phase]} started`,
    next: (phase: Phase): string => `${PHASE_SENTENCE_NAMES[phase]} is next`,
  },
  notifications: {
    title: APP_NAME,
    sessionEnded: (finished: Phase, next: Phase): string =>
      finished === 'focus'
        ? `Focus done. Time for a ${PHASE_NAMES[next]}.`
        : `Break over. Time to ${PHASE_NAMES[next]}.`,
  },
}
