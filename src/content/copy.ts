import type { PanelId } from '../components/panelIds'
import type { ThemePreference } from '../store/settingsDefaults'
import type { Phase, TimerSettings } from '../timer/types'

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

function minuteCount(minutes: number): string {
  return minutes === 1 ? '1 minute' : `${minutes} minutes`
}

function sessionCount(sessions: number): string {
  return sessions === 1 ? '1 session' : `${sessions} sessions`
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
  miniTimer: {
    backToTimer: 'back to timer',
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
    valueText: minuteCount,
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
  stats: {
    /** The sentence reads "Today you focused for <duration> across <n> sessions."; the duration sits between the parts so it can be highlighted. */
    todayLead: {
      before: 'Today you focused for',
      after: (sessions: number): string => `across ${sessionCount(sessions)}.`,
    },
    noneToday: 'No focus sessions yet today.',
    streak: (days: number): string => `${days} days in a row.`,
    bestDay: (weekday: string, duration: string): string => `Best day this week: ${weekday}, ${duration}.`,
    chartTitle: 'Focus minutes, last 7 days',
    today: 'today',
    barLabel: (weekday: string, minutes: number, sessions: number): string =>
      `${weekday}: ${minuteCount(minutes)}, ${sessionCount(sessions)}`,
    barDetail: (duration: string, sessions: number): string => `${duration}, ${sessionCount(sessions)}`,
    showTable: 'show as a table',
    showChart: 'show as a chart',
    tableHeaders: { day: 'Day', minutes: 'Minutes', sessions: 'Sessions' },
    sampleNote: 'This is sample data, so you can see how stats look.',
    clearSample: 'clear sample',
    empty: 'No focus sessions yet. Finish one and it shows up here.',
  },
  settings: {
    groups: { timer: 'Timer', flow: 'Flow', alerts: 'Alerts' },
    timer: {
      focusMinutes: { label: 'Focus', unit: 'min' },
      shortBreakMinutes: { label: 'Short break', unit: 'min' },
      longBreakMinutes: { label: 'Long break', unit: 'min' },
      longBreakEvery: { label: 'Long break after', unit: 'sessions' },
    } satisfies Record<keyof TimerSettings, { label: string; unit: string }>,
    increase: (label: string): string => `Increase ${label}`,
    decrease: (label: string): string => `Decrease ${label}`,
    autoStartBreaks: 'Start breaks on their own',
    autoStartFocus: 'Start focus on its own',
    chimeVolume: 'Chime volume',
    notifications: 'Desktop notifications',
    notificationsUnsupported: "This browser can't show notifications.",
    notificationsBlocked: 'Notifications are blocked in your browser settings.',
    theme: 'Theme',
    themes: { system: 'system', light: 'light', dark: 'dark' } satisfies Record<ThemePreference, string>,
    showHints: 'Show hints',
    showHintsDescription: 'Tips like "drag the ring to change".',
    clearAll: 'Clear all tasks and stats',
    shortcuts: 'Shortcuts',
    shortcutsKey: '?',
    credit: { label: 'newty by jeremiah', href: 'https://jeremiahcanlas.com' },
  },
  confirmClear: {
    title: 'Clear all tasks and stats?',
    message: "Every task and all focus history in this browser will be deleted. This can't be undone.",
    confirm: 'Clear everything',
  },
  dialog: {
    cancel: 'Cancel',
    close: 'close',
  },
  shortcuts: {
    title: 'Keyboard shortcuts',
    list: [
      { key: 'space', action: 'start or pause' },
      { key: 'r', action: 'reset' },
      { key: 's', action: 'skip' },
      { key: 'esc', action: 'close a panel' },
      { key: '?', action: 'show these shortcuts' },
    ],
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
