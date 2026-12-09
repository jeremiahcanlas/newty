import { useEffect, useId, useRef } from 'react'
import type { ReactNode, SyntheticEvent } from 'react'

interface DialogProps {
  open: boolean
  title: string
  onClose(): void
  children: ReactNode
}

/**
 * A modal built on the native <dialog>: the browser traps focus, makes the page
 * behind it inert, moves focus in on open and back out on close. React only
 * decides whether it is open.
 */
export function Dialog({ open, title, onClose, children }: DialogProps) {
  const dialogRef = useRef<HTMLDialogElement>(null)
  const titleId = useId()

  useEffect(() => {
    const dialog = dialogRef.current
    if (!dialog) return
    if (open && !dialog.open) dialog.showModal()
    if (!open && dialog.open) dialog.close()
  }, [open])

  // Escape fires `cancel`. Stop the browser closing it on its own and let the
  // parent close it instead, so `open` stays the one source of truth.
  function handleCancel(event: SyntheticEvent<HTMLDialogElement>) {
    event.preventDefault()
    onClose()
  }

  return (
    <dialog
      ref={dialogRef}
      aria-labelledby={titleId}
      onCancel={handleCancel}
      className="m-auto w-full max-w-sm rounded-lg border border-line bg-panel p-6 font-sans font-light text-text backdrop:bg-bg/70"
    >
      <h2 id={titleId} className="text-lg font-extralight tracking-wide text-wordmark">
        {title}
      </h2>
      {children}
    </dialog>
  )
}
