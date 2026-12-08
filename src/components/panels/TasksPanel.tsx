import { useState } from 'react'
import type { FormEvent } from 'react'
import { copy } from '../../content/copy'
import { useTasksStore } from '../../store/tasksStore'
import { TaskRow } from '../tasks/TaskRow'
import { TASK_TITLE_MAX_LENGTH } from '../tasks/taskLimits'

export function TasksPanel() {
  const tasks = useTasksStore((state) => state.tasks)
  const currentTaskId = useTasksStore((state) => state.currentTaskId)
  const addTask = useTasksStore((state) => state.addTask)
  const clearDone = useTasksStore((state) => state.clearDone)
  const [newTitle, setNewTitle] = useState('')

  const hasDoneTasks = tasks.some((task) => task.done)

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    addTask(newTitle)
    setNewTitle('')
  }

  return (
    <div className="flex flex-col gap-3">
      <form onSubmit={handleSubmit}>
        <input
          value={newTitle}
          onChange={(event) => setNewTitle(event.target.value)}
          maxLength={TASK_TITLE_MAX_LENGTH}
          aria-label={copy.tasks.addLabel}
          placeholder={copy.tasks.addLabel}
          className="w-full rounded-sm border-b border-tick bg-transparent py-2 text-sm font-light text-text placeholder:text-muted focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus"
        />
      </form>

      {tasks.length === 0 ? (
        <p className="py-2 text-sm font-light text-muted">{copy.tasks.empty}</p>
      ) : (
        <ul className="flex flex-col">
          {tasks.map((task) => (
            <TaskRow key={task.id} task={task} isCurrent={task.id === currentTaskId} />
          ))}
        </ul>
      )}

      {hasDoneTasks && (
        <button
          type="button"
          onClick={clearDone}
          className="self-start rounded px-1 py-1 text-xs font-light text-muted transition-colors hover:text-text focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus"
        >
          {copy.tasks.clearDone}
        </button>
      )}
    </div>
  )
}
