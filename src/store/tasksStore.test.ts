import { beforeEach, describe, expect, it } from 'vitest'
import { resetStores } from '../test/resetStores'
import { useTasksStore } from './tasksStore'
import type { Task } from './tasksStore'

beforeEach(resetStores)

const sampleTask: Task = { id: 's1', title: 'sample', done: false, sessions: 2, createdAt: 1, sample: true }

function state() {
  return useTasksStore.getState()
}

function titles(): string[] {
  return state().tasks.map((task) => task.title)
}

describe('tasks store', () => {
  it('trims titles and makes the first task current', () => {
    state().addTask('  write  ')
    expect(titles()).toEqual(['write'])
    expect(state().currentTaskId).toBe(state().tasks[0].id)
  })

  it('ignores blank titles', () => {
    state().addTask('   ')
    expect(state().tasks).toEqual([])
  })

  it('keeps the current task when more are added', () => {
    state().addTask('first')
    state().addTask('second')
    expect(state().currentTaskId).toBe(state().tasks[0].id)
  })

  it('clears the current task when it is checked off or deleted', () => {
    state().addTask('write')
    const id = state().tasks[0].id
    state().toggleDone(id)
    expect(state().tasks[0].done).toBe(true)
    expect(state().currentTaskId).toBeNull()

    state().toggleDone(id)
    state().setCurrentTask(id)
    state().deleteTask(id)
    expect(state().currentTaskId).toBeNull()
    expect(state().tasks).toEqual([])
  })

  it('does not make a done task current', () => {
    state().addTask('write')
    const id = state().tasks[0].id
    state().toggleDone(id)
    state().setCurrentTask(id)
    expect(state().currentTaskId).toBeNull()
  })

  it('renames, ignoring blank names', () => {
    state().addTask('write')
    const id = state().tasks[0].id
    state().renameTask(id, '  write tests ')
    state().renameTask(id, '  ')
    expect(titles()).toEqual(['write tests'])
  })

  it('clears only done tasks', () => {
    state().addTask('keep')
    state().addTask('drop')
    state().toggleDone(state().tasks[1].id)
    state().clearDone()
    expect(titles()).toEqual(['keep'])
  })

  it('adds a session to the current task only', () => {
    state().addSessionToCurrent()
    state().addTask('write')
    state().addTask('read')
    state().addSessionToCurrent()
    expect(state().tasks.map((task) => task.sessions)).toEqual([1, 0])
  })

  it('removes sample tasks and keeps real ones', () => {
    state().addSampleTasks([sampleTask], 's1')
    state().addTask('real')
    state().removeSampleTasks()
    expect(titles()).toEqual(['real'])
    expect(state().currentTaskId).toBe(state().tasks[0].id)
  })

  it('keeps a sample task that was renamed into a real one', () => {
    state().addSampleTasks([sampleTask], 's1')
    state().renameTask('s1', 'my report')
    state().removeSampleTasks()
    expect(titles()).toEqual(['my report'])
  })

  it('leaves a sample task alone when it is saved under the same name', () => {
    state().addSampleTasks([sampleTask], 's1')
    state().renameTask('s1', ' sample ')
    state().removeSampleTasks()
    expect(titles()).toEqual([])
  })

  it('makes a new task current in place of a sample one', () => {
    state().addSampleTasks([sampleTask], 's1')
    state().addTask('my report')
    expect(state().currentTaskId).toBe(state().tasks[1].id)
  })
})
