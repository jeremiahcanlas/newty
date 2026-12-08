import { Fragment } from 'react'
import { copy } from '../../content/copy'
import { Kbd } from '../controls/Kbd'
import { Dialog } from './Dialog'

interface ShortcutsDialogProps {
  open: boolean
  onClose(): void
}

export function ShortcutsDialog({ open, onClose }: ShortcutsDialogProps) {
  return (
    <Dialog open={open} title={copy.shortcuts.title} onClose={onClose}>
      <dl className="mt-4 grid grid-cols-[auto_1fr] items-baseline gap-x-5 gap-y-2.5 text-sm">
        {copy.shortcuts.list.map(({ key, action }) => (
          <Fragment key={key}>
            <dt>
              <Kbd>{key}</Kbd>
            </dt>
            <dd className="text-muted">{action}</dd>
          </Fragment>
        ))}
      </dl>
      <div className="mt-6 flex justify-end">
        <button
          type="button"
          onClick={onClose}
          className="rounded px-1 py-1 text-xs text-muted transition-colors hover:text-text focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus"
        >
          {copy.dialog.close}
        </button>
      </div>
    </Dialog>
  )
}
