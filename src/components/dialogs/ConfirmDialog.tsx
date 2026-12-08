import { copy } from '../../content/copy'
import { Dialog } from './Dialog'

interface ConfirmDialogProps {
  open: boolean
  title: string
  message: string
  confirmLabel: string
  onConfirm(): void
  onCancel(): void
}

const BUTTON_CLASSES =
  'rounded border px-4 py-2 text-sm transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus'

/** Asks before something that can't be undone. Cancel comes first, so it's the button that gets focus. */
export function ConfirmDialog({ open, title, message, confirmLabel, onConfirm, onCancel }: ConfirmDialogProps) {
  return (
    <Dialog open={open} title={title} onClose={onCancel}>
      <p className="mt-3 text-sm leading-relaxed text-muted">{message}</p>
      <div className="mt-6 flex justify-end gap-3">
        <button type="button" onClick={onCancel} className={`${BUTTON_CLASSES} border-line text-text hover:border-muted`}>
          {copy.dialog.cancel}
        </button>
        <button type="button" onClick={onConfirm} className={`${BUTTON_CLASSES} border-danger text-danger hover:bg-danger hover:text-panel`}>
          {confirmLabel}
        </button>
      </div>
    </Dialog>
  )
}
