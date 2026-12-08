import type { Phase } from '../timer/types'

// Every string a person reads in newty lives here, so the voice stays consistent
// and components never hardcode copy.

const PHASE_NAMES: Record<Phase, string> = {
  focus: 'focus',
  shortBreak: 'short break',
  longBreak: 'long break',
}

export const copy = {
  ring: {
    label: 'focus length',
    valueText: (minutes: number): string => (minutes === 1 ? '1 minute' : `${minutes} minutes`),
  },
  notifications: {
    title: 'newty',
    sessionEnded: (finished: Phase, next: Phase): string =>
      finished === 'focus'
        ? `Focus done. Time for a ${PHASE_NAMES[next]}.`
        : `Break over. Time to ${PHASE_NAMES[next]}.`,
  },
}
