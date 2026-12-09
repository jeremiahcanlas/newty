import { useState } from 'react'
import type { AnimationEvent } from 'react'
import type { PanelId } from '../panelIds'

/** The panel fades out only on phones (Tailwind's `max-md`), and only when motion is allowed. */
const ANIMATED_CLOSE_QUERY = '(width < 48rem) and (prefers-reduced-motion: no-preference)'

function canAnimateClose() {
  return window.matchMedia(ANIMATED_CLOSE_QUERY).matches
}

/**
 * Keeps a closed panel on screen while it fades out. `shownPanel` lags behind
 * `openPanel` on close, until the panel box's own animationend arrives. Where no fade
 * runs (desktop, reduced motion) there would be no animationend, so it closes at once.
 */
export function usePanelPresence(openPanel: PanelId | null) {
  const [shownPanel, setShownPanel] = useState(openPanel)
  const [hasLeftPanel, setHasLeftPanel] = useState(false)

  // Adjusting state while rendering, React's pattern for following a prop:
  // no effect, so there is no frame where the old panel shows without its fade.
  if (openPanel !== null && openPanel !== shownPanel) setShownPanel(openPanel)
  if (openPanel === null && shownPanel !== null && !canAnimateClose()) setShownPanel(null)

  const isLeaving = openPanel === null && shownPanel !== null

  function finishLeaving(event: AnimationEvent<HTMLElement>) {
    // animationend bubbles: ignore the panel content's own fade in.
    if (!isLeaving || event.target !== event.currentTarget) return
    setShownPanel(null)
    setHasLeftPanel(true)
  }

  return { shownPanel, isLeaving, hasLeftPanel, finishLeaving }
}
