import { useEffect, useRef, useState } from 'react'
import { copy } from '../../content/copy'
import { useTasksStore } from '../../store/tasksStore'
import type { Task } from '../../store/tasksStore'
import { CrossIcon } from '../icons/CrossIcon'
import { PencilIcon } from '../icons/PencilIcon'
import { TaskSessionDots } from './TaskSessionDots'
import { TaskTitleEditor } from './TaskTitleEditor'

interface TaskRowProps {
  task: Task
  isCurrent: boolean
}

const FOCUS_RING = 'focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus'
// With a mouse, edit and delete appear on hover or keyboard focus to keep the list calm.
// Touch screens have no hover, so there they always show.
const ROW_ACTIONS =
  'flex shrink-0 items-center transition-opacity pointer-fine:opacity-0 pointer-fine:group-hover:opacity-100 pointer-fine:group-focus-within:opacity-100'
const ICON_BUTTON = `grid size-6 place-items-center rounded text-muted transition-colors hover:text-text ${FOCUS_RING}`

export function TaskRow({ task, isCurrent }: TaskRowProps) {
  const toggleDone = useTasksStore((state) => state.toggleDone)
  const deleteTask = useTasksStore((state) => state.deleteTask)
  const renameTask = useTasksStore((state) => state.renameTask)
  const setCurrentTask = useTasksStore((state) => state.setCurrentTask)

  const [isEditing, setIsEditing] = useState(false)
  const editButtonRef = useRef<HTMLButtonElement>(null)
  const shouldRefocusEdit = useRef(false)

  // After Enter or Escape, focus returns to the edit button instead of falling to the page.
  useEffect(() => {
    if (isEditing || !shouldRefocusEdit.current) return
    shouldRefocusEdit.current = false
    editButtonRef.current?.focus()
  }, [isEditing])

  function finishEditing(newTitle: string | null, byKeyboard: boolean) {
    if (newTitle !== null) renameTask(task.id, newTitle)
    shouldRefocusEdit.current = byKeyboard
    setIsEditing(false)
  }

  // Literal class names: Tailwind only generates classes it can find written out in full.
  const dotColor = task.done ? 'bg-line' : isCurrent ? 'bg-focus' : 'bg-muted'

  return (
    <li className="group flex items-center gap-2 py-1">
      <label className="grid size-6 shrink-0 cursor-pointer place-items-center">
        <input
          type="checkbox"
          checked={task.done}
          onChange={() => toggleDone(task.id)}
          aria-label={copy.tasks.markDone(task.title)}
          className={`size-3 cursor-pointer appearance-none rounded-full border checked:bg-muted ${isCurrent ? 'border-focus' : 'border-muted'} ${FOCUS_RING}`}
        />
      </label>

      {isEditing ? (
        <TaskTitleEditor title={task.title} onFinish={finishEditing} />
      ) : task.done ? (
        <span className="min-w-0 flex-1 truncate text-sm font-light text-muted line-through">{task.title}</span>
      ) : (
        <button
          type="button"
          aria-current={isCurrent ? 'true' : undefined}
          onClick={() => setCurrentTask(task.id)}
          className={`min-w-0 flex-1 truncate rounded text-left text-sm font-light transition-colors ${isCurrent ? 'text-emphasis' : 'text-text hover:text-emphasis'} ${FOCUS_RING}`}
        >
          {task.title}
        </button>
      )}

      <TaskSessionDots count={task.sessions} colorClass={dotColor} />

      {!isEditing && (
        <span className={ROW_ACTIONS}>
          <button
            ref={editButtonRef}
            type="button"
            aria-label={copy.tasks.edit(task.title)}
            onClick={() => setIsEditing(true)}
            className={ICON_BUTTON}
          >
            <PencilIcon />
          </button>
          <button
            type="button"
            aria-label={copy.tasks.delete(task.title)}
            onClick={() => deleteTask(task.id)}
            className={ICON_BUTTON}
          >
            <CrossIcon />
          </button>
        </span>
      )}
    </li>
  )
}
