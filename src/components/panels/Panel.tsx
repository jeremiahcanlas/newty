import { useEffect, useRef } from 'react'
import type { ReactNode } from 'react'
import { copy } from '../../content/copy'
import { panelElementId } from '../panelIds'
import type { PanelId } from '../panelIds'

interface PanelProps {
  id: PanelId
  title: string
  onClose(): void
  children: ReactNode
}

/** Mount with a `key` per panel: focus moves to the heading each time one opens. */
export function Panel({ id, title, onClose, children }: PanelProps) {
  const headingRef = useRef<HTMLHeadingElement>(null)
  const headingId = `${panelElementId(id)}-heading`

  useEffect(() => {
    // Moving focus here tells keyboard and screen reader users the panel has opened.
    // preventScroll: on desktop the column is still gliding open, and a scrolling focus
    // would shift it sideways to bring the heading into view. A new panel starts at the top.
    headingRef.current?.focus({ preventScroll: true })
  }, [])

  return (
    <section id={panelElementId(id)} aria-labelledby={headingId} // Keyed per panel, so switching panels replays the phone fade in.
      className="flex flex-col gap-5 px-6 py-6 max-md:motion-safe:animate-panel-in md:w-panel md:px-7 md:pt-12">
      <div className="flex items-baseline justify-between">
        <h2
          id={headingId}
          ref={headingRef}
          tabIndex={-1}
          className="rounded text-lg font-extralight tracking-wide text-wordmark focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-ring"
        >
          {title}
        </h2>
        <button
          type="button"
          onClick={onClose}
          className="rounded px-1 py-1 text-xs font-light text-muted transition-colors hover:text-text focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
        >
          {copy.panel.close}
        </button>
      </div>
      {children}
    </section>
  )
}
