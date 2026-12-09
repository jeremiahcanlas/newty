// The first-visit sample week, so someone opening newty from a portfolio sees what
// tasks and stats look like without sitting through a session. Dates are relative
// to the visit, so the week always looks current.

export interface SampleTaskSeed {
  title: string
  sessions: number
  done: boolean
  current: boolean
}

export interface SampleDaySeed {
  daysAgo: number
  minutes: number
  sessions: number
}

export const SAMPLE_TASKS: SampleTaskSeed[] = [
  { title: 'write the case study', sessions: 2, done: false, current: true },
  { title: 'read chapter 4', sessions: 1, done: false, current: false },
  { title: 'plan next week', sessions: 0, done: false, current: false },
  { title: 'sketch the dial', sessions: 3, done: true, current: false },
]

export const SAMPLE_WEEK: SampleDaySeed[] = [
  { daysAgo: 6, minutes: 100, sessions: 4 },
  { daysAgo: 5, minutes: 50, sessions: 2 },
  { daysAgo: 4, minutes: 125, sessions: 5 },
  { daysAgo: 2, minutes: 25, sessions: 1 },
  { daysAgo: 1, minutes: 75, sessions: 3 },
  { daysAgo: 0, minutes: 75, sessions: 3 },
]
