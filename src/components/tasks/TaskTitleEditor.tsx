import { useEffect, useRef, useState } from 'react'
import type { KeyboardEvent } from 'react'
import { copy } from '../../content/copy'
import { TASK_TITLE_MAX_LENGTH } from './taskLimits'

interface TaskTitleEditorProps {
  title: string
  /** `newTitle` is null when editing was cancelled; `byKeyboard` means Enter or Escape. */
  onFinish(newTitle: string | null, byKeyboard: boolean): void
}

/** Enter saves, Escape cancels, and clicking away saves. */
export function TaskTitleEditor({ title, onFinish }: TaskTitleEditorProps) {
  const [draft, setDraft] = useState(title)
  const inputRef = useRef<HTMLInputElement>(null)
  // Some browsers fire blur when the field is removed after Enter or Escape;
  // without this, an Escape could be followed by a save.
  const hasFinished = useRef(false)

  // select() highlights the text but doesn't move focus in every browser, so focus first.
  useEffect(() => {
    inputRef.current?.focus()
    inputRef.current?.select()
  }, [])

  function finish(newTitle: string | null, byKeyboard: boolean) {
    if (hasFinished.current) return
    hasFinished.current = true
    onFinish(newTitle, byKeyboard)
  }

  function handleKeyDown(event: KeyboardEvent<HTMLInputElement>) {
    if (event.key === 'Enter') {
      event.preventDefault()
      finish(draft, true)
    } else if (event.key === 'Escape') {
      finish(null, true)
    }
  }

  return (
    <input
      ref={inputRef}
      value={draft}
      maxLength={TASK_TITLE_MAX_LENGTH}
      aria-label={copy.tasks.rename(title)}
      onChange={(event) => setDraft(event.target.value)}
      onKeyDown={handleKeyDown}
      onBlur={() => finish(draft, false)}
      className="min-w-0 flex-1 rounded-sm border-b border-focus bg-transparent py-0.5 text-sm font-light text-text focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus"
    />
  )
}
