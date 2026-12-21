import type { Task } from '../store/tasksStore'

/** A typed test task: a field added to Task breaks every fixture built here at once. */
export function makeTask(overrides: Partial<Task> = {}): Task {
  return {
    id: 't1',
    title: 'write',
    done: false,
    sessions: 0,
    createdAt: 1,
    sample: false,
    ...overrides,
  }
}
