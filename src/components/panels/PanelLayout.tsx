import { useEffect, useRef } from 'react'
import type { ReactNode } from 'react'
import { copy } from '../../content/copy'
import { useKeyboardShortcuts } from '../../hooks/useKeyboardShortcuts'
import { LiveRegion } from '../LiveRegion'
import { Nav } from '../Nav'
import { navButtonId } from '../panelIds'
import type { PanelId } from '../panelIds'
import { MiniTimerBar } from '../timer/MiniTimerBar'
import { TimerScreen } from '../timer/TimerScreen'
import { Panel } from './Panel'
import { usePanelPresence } from './usePanelPresence'

interface PanelLayoutProps {
  openPanel: PanelId | null
  onTogglePanel(id: PanelId): void
  onClose(): void
  panels: Record<PanelId, ReactNode>
}

/** When a panel closes, focus goes back to the nav button that opened it. */
function useReturnFocusToNav(openPanel: PanelId | null) {
  const previousPanel = useRef<PanelId | null>(null)
  useEffect(() => {
    const closedPanel = previousPanel.current
    previousPanel.current = openPanel
    if (openPanel === null && closedPanel !== null) document.getElementById(navButtonId(closedPanel))?.focus()
  }, [openPanel])
}

/**
 * Desktop (md and up): a two-column grid; opening a panel widens the second column, so
 * the timer glides left. Phones: the big timer is hidden and a mini bar takes its place
 * above the panel. Every switch is a CSS class, so there is no layout jump on load.
 * On phones, panels fade and rise in, and fade out before the timer fades back.
 */
export function PanelLayout({ openPanel, onTogglePanel, onClose, panels }: PanelLayoutProps) {
  const isOpen = openPanel !== null
  useKeyboardShortcuts({ Escape: isOpen ? onClose : undefined })
  useReturnFocusToNav(openPanel)
  const { shownPanel, isLeaving, hasLeftPanel, finishLeaving } = usePanelPresence(openPanel)
  const isPanelShown = shownPanel !== null

  return (
    <div
      className={[
        'flex min-h-dvh flex-col md:grid md:h-dvh md:grid-rows-[1fr_auto]',
        // The glide is the page's one deliberate motion, and it is skipped for reduced motion.
        'duration-300 ease-out md:motion-safe:transition-[grid-template-columns]',
        isOpen ? 'md:grid-cols-[1fr_var(--spacing-panel)]' : 'md:grid-cols-[1fr_0px]',
      ].join(' ')}
    >
      {isPanelShown && <MiniTimerBar isLeaving={isLeaving} onReturnToTimer={onClose} />}

      <div
        data-testid="timer-view"
        // A CSS animation replays each time the box comes back from display: none, so the
        // timer fades in whenever a panel finishes leaving. Not on first load, though.
        className={`${isPanelShown ? 'hidden' : 'flex'} flex-1 flex-col md:col-start-1 md:row-start-1 md:flex md:overflow-y-auto ${hasLeftPanel ? 'max-md:motion-safe:animate-fade-in' : ''}`}
      >
        <TimerScreen />
      </div>

      {shownPanel && (
        // `relative` makes this box clip absolutely positioned content too (the theme's
        // sr-only radios): unclipped, they stick out past the window while the column
        // glides open and the page grows a horizontal scrollbar. The dividing line is an
        // inset shadow, not a border, so it takes no width from the fixed-width panel.
        // While leaving it is inert: still visible as it fades, but out of reach.
        <div
          inert={isLeaving}
          onAnimationEnd={finishLeaving}
          className={`relative flex-1 md:col-start-2 md:row-span-2 md:row-start-1 md:overflow-x-hidden md:overflow-y-auto md:shadow-[inset_1px_0_0_var(--color-line)] ${isLeaving ? 'max-md:motion-safe:animate-panel-out' : ''}`}
        >
          <Panel key={shownPanel} id={shownPanel} title={copy.nav[shownPanel]} onClose={onClose}>
            {panels[shownPanel]}
          </Panel>
        </div>
      )}

      <div className="flex justify-center pt-4 pb-6 md:col-start-1 md:row-start-2">
        <Nav openPanel={openPanel} onToggle={onTogglePanel} />
      </div>

      {/* Outside anything that can be display: none, so announcements always reach screen readers. */}
      <LiveRegion />
    </div>
  )
}
