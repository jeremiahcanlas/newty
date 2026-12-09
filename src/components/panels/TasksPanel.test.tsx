import { act, render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { beforeEach, describe, expect, it } from 'vitest'
import { copy } from '../../content/copy'
import { useTasksStore } from '../../store/tasksStore'
import { resetStores } from '../../test/resetStores'
import { TimerScreen } from '../timer/TimerScreen'
import { TasksPanel } from './TasksPanel'

function renderPanel() {
  render(
    <>
      <TimerScreen />
      <TasksPanel />
    </>,
  )
  return userEvent.setup()
}

const addInput = () => screen.getByRole('textbox', { name: 'add a task' })
const taskList = () => within(screen.getByRole('list'))

async function addTasks(user: ReturnType<typeof userEvent.setup>, ...titles: string[]) {
  for (const title of titles) await user.type(addInput(), `${title}{Enter}`)
}

beforeEach(resetStores)

describe('TasksPanel', () => {
  it('adds a task with Enter and clears the field', async () => {
    const user = renderPanel()
    await addTasks(user, 'write tests')
    expect(taskList().getByText('write tests')).toBeInTheDocument()
    expect(addInput()).toHaveValue('')
  })

  // iOS Safari zooms the page on focusing a field with text under 16px (text-base).
  it('uses 16px text in both task fields on touch screens', async () => {
    const user = renderPanel()
    expect(addInput()).toHaveClass('pointer-coarse:text-base')
    await addTasks(user, 'write')
    await user.click(screen.getByRole('button', { name: copy.tasks.edit('write') }))
    expect(screen.getByRole('textbox', { name: copy.tasks.rename('write') })).toHaveClass('pointer-coarse:text-base')
  })

  it('ignores a blank task', async () => {
    const user = renderPanel()
    await user.type(addInput(), '   {Enter}')
    expect(useTasksStore.getState().tasks).toHaveLength(0)
  })

  it('makes a task current when its title is clicked', async () => {
    const user = renderPanel()
    await addTasks(user, 'write tests', 'read docs')
    await user.click(taskList().getByRole('button', { name: 'read docs' }))
    expect(taskList().getByRole('button', { name: 'read docs' })).toHaveAttribute('aria-current', 'true')
    expect(taskList().getByRole('button', { name: 'write tests' })).not.toHaveAttribute('aria-current')
    expect(screen.getByTestId('task-line')).toHaveTextContent('read docs')
  })

  it('checks a task off and strikes it through', async () => {
    const user = renderPanel()
    await addTasks(user, 'write tests')
    await user.click(screen.getByRole('checkbox', { name: 'Mark "write tests" done' }))
    expect(screen.getByRole('checkbox', { name: 'Mark "write tests" done' })).toBeChecked()
    expect(taskList().getByText('write tests')).toHaveClass('line-through')
  })

  it('renames a task with Enter', async () => {
    const user = renderPanel()
    await addTasks(user, 'write tests')
    await user.click(screen.getByRole('button', { name: 'Edit "write tests"' }))
    const field = screen.getByRole('textbox', { name: 'Rename "write tests"' })
    expect(field).toHaveFocus()
    await user.clear(field)
    await user.type(field, 'write more tests{Enter}')
    expect(taskList().getByRole('button', { name: 'write more tests' })).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Edit "write more tests"' })).toHaveFocus()
  })

  it('keeps the old title when editing is cancelled with Escape', async () => {
    const user = renderPanel()
    await addTasks(user, 'write tests')
    await user.click(screen.getByRole('button', { name: 'Edit "write tests"' }))
    await user.type(screen.getByRole('textbox', { name: 'Rename "write tests"' }), ' later{Escape}')
    expect(taskList().getByRole('button', { name: 'write tests' })).toBeInTheDocument()
    expect(useTasksStore.getState().tasks[0]?.title).toBe('write tests')
  })

  it('deletes a task', async () => {
    const user = renderPanel()
    await addTasks(user, 'write tests')
    await user.click(screen.getByRole('button', { name: 'Delete "write tests"' }))
    expect(screen.queryByText('write tests')).not.toBeInTheDocument()
  })

  it('clears only the done tasks', async () => {
    const user = renderPanel()
    await addTasks(user, 'write tests', 'read docs')
    await user.click(screen.getByRole('checkbox', { name: 'Mark "write tests" done' }))
    await user.click(screen.getByRole('button', { name: 'clear done' }))
    expect(taskList().queryByText('write tests')).not.toBeInTheDocument()
    expect(taskList().getByText('read docs')).toBeInTheDocument()
  })

  it('shows one dot per focus session spent on a task', async () => {
    const user = renderPanel()
    await addTasks(user, 'write tests')
    act(() => {
      useTasksStore.getState().addSessionToCurrent()
      useTasksStore.getState().addSessionToCurrent()
    })
    const dots = screen.getByRole('img', { name: '2 focus sessions' })
    expect(dots.children).toHaveLength(2)
  })

  it('invites adding a task when the list is empty', () => {
    renderPanel()
    expect(screen.getByText(copy.tasks.empty)).toBeInTheDocument()
    expect(copy.tasks.empty).toBe("No tasks yet. Add what you're working on.")
  })
})
