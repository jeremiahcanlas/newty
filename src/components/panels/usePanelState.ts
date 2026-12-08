import { useState } from 'react'
import type { PanelId } from '../panelIds'

/** Which side panel is open. Clicking the open panel's nav link closes it. */
export function usePanelState() {
  const [openPanel, setOpenPanel] = useState<PanelId | null>(null)

  function togglePanel(id: PanelId) {
    setOpenPanel((open) => (open === id ? null : id))
  }

  function closePanel() {
    setOpenPanel(null)
  }

  return { openPanel, togglePanel, closePanel }
}
