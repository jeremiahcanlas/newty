import { copy } from '../content/copy'
import { PANEL_IDS, navButtonId, panelElementId } from './panelIds'
import type { PanelId } from './panelIds'
import { FOCUS_RING } from './focusRing'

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
            id={navButtonId(id)}
            type="button"
            aria-expanded={isOpen}
            aria-controls={isOpen ? panelElementId(id) : undefined}
            onClick={() => onToggle(id)}
            className={[
              'rounded px-1 py-2 text-sm font-light transition-colors',
              FOCUS_RING,
              isOpen ? 'text-emphasis' : 'text-muted hover:text-text',
            ].join(' ')}
          >
            {copy.nav[id]}
          </button>
        )
      })}
    </nav>
  )
}
