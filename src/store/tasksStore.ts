import { create } from 'zustand'
import { persist } from 'zustand/middleware'
import { isTasksSnapshot } from './guards'
import { validatedPersistOptions } from './persistOptions'
import { STORAGE_KEYS } from './storageKeys'

export interface Task {
  id: string
  title: string
  done: boolean
  /** Finished focus sessions spent on this task. */
  sessions: number
  createdAt: number
  /** Part of the first-visit sample week; removed together with it. */
  sample: boolean
}

interface TasksStore {
  tasks: Task[]
  currentTaskId: string | null
  addTask(title: string): void
  renameTask(id: string, title: string): void
  toggleDone(id: string): void
  deleteTask(id: string): void
  setCurrentTask(id: string | null): void
  clearDone(): void
  addSessionToCurrent(): void
  addSampleTasks(tasks: Task[], currentId: string): void
  removeSampleTasks(): void
  clearAll(): void
}

const EMPTY_TASKS = { tasks: [], currentTaskId: null }

/** Keeps the current task only if it still exists and isn't done. */
function validCurrent(tasks: Task[], currentTaskId: string | null): string | null {
  return tasks.some((task) => task.id === currentTaskId && !task.done) ? currentTaskId : null
}

export const useTasksStore = create<TasksStore>()(
  persist(
    (set) => ({
      ...EMPTY_TASKS,
      addTask: (title) => {
        const trimmed = title.trim()
        if (!trimmed) return
        const task: Task = {
          id: crypto.randomUUID(),
          title: trimmed,
          done: false,
          sessions: 0,
          createdAt: Date.now(),
          sample: false,
        }
        set((state) => {
          // A sample task is only a placeholder, so someone's own first task takes over from it.
          const current = state.tasks.find((existing) => existing.id === state.currentTaskId)
          const currentTaskId = current && !current.sample ? current.id : task.id
          return { tasks: [...state.tasks, task], currentTaskId }
        })
      },
      renameTask: (id, title) => {
        const trimmed = title.trim()
        if (!trimmed) return
        set((state) => ({
          // Renaming makes a sample task the person's own, so clearing the sample keeps it.
          // (The editor also saves on blur, so an unchanged title doesn't count as renaming.)
          tasks: state.tasks.map((task) =>
            task.id === id && task.title !== trimmed ? { ...task, title: trimmed, sample: false } : task,
          ),
        }))
      },
      toggleDone: (id) =>
        set((state) => {
          const tasks = state.tasks.map((task) => (task.id === id ? { ...task, done: !task.done } : task))
          return { tasks, currentTaskId: validCurrent(tasks, state.currentTaskId) }
        }),
      deleteTask: (id) =>
        set((state) => {
          const tasks = state.tasks.filter((task) => task.id !== id)
          return { tasks, currentTaskId: validCurrent(tasks, state.currentTaskId) }
        }),
      setCurrentTask: (id) => set((state) => ({ currentTaskId: validCurrent(state.tasks, id) })),
      clearDone: () => set((state) => ({ tasks: state.tasks.filter((task) => !task.done) })),
      addSessionToCurrent: () =>
        set((state) => ({
          tasks: state.tasks.map((task) =>
            task.id === state.currentTaskId ? { ...task, sessions: task.sessions + 1 } : task,
          ),
        })),
      addSampleTasks: (sampleTasks, currentId) =>
        set((state) => {
          const tasks = [...sampleTasks, ...state.tasks]
          return { tasks, currentTaskId: validCurrent(tasks, currentId) }
        }),
      removeSampleTasks: () =>
        set((state) => {
          const tasks = state.tasks.filter((task) => !task.sample)
          return { tasks, currentTaskId: validCurrent(tasks, state.currentTaskId) }
        }),
      clearAll: () => set(EMPTY_TASKS),
    }),
    validatedPersistOptions({
      name: STORAGE_KEYS.tasks,
      partialize: ({ tasks, currentTaskId }) => ({ tasks, currentTaskId }),
      isSnapshot: isTasksSnapshot,
      emptySnapshot: () => EMPTY_TASKS,
    }),
  ),
)
