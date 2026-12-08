import { copy } from '../content/copy'
import { PANEL_IDS } from './panelIds'
import type { PanelId } from './panelIds'

interface NavProps {
  openPanel: PanelId | null
  onToggle(id: PanelId): void
}

export function Nav({ openPanel, onToggle }: NavProps) {
  return (
    <nav aria-label={copy.nav.label} className="flex gap-6">
      {PANEL_IDS.map((id) => {
        const isOpen = openPanel === id
        return (
          <button
            key={id}
            type="button"
            aria-expanded={isOpen}
            onClick={() => onToggle(id)}
            className={[
              'rounded px-1 py-2 text-sm font-light transition-colors',
              'focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus',
              isOpen ? 'text-focus' : 'text-muted hover:text-text',
            ].join(' ')}
          >
            {copy.nav[id]}
          </button>
        )
      })}
    </nav>
  )
}
