import { fireEvent, render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { useTimerStore } from '../../store/timerStore'
import { resetStores } from '../../test/resetStores'
import { PanelLayout } from './PanelLayout'
import { usePanelState } from './usePanelState'

function LayoutHarness() {
  const { openPanel, togglePanel, closePanel } = usePanelState()
  return (
    <PanelLayout
      openPanel={openPanel}
      onTogglePanel={togglePanel}
      onClose={closePanel}
      panels={{ tasks: <p>task list</p>, stats: <p>stats chart</p>, settings: <p>settings form</p> }}
    />
  )
}

function renderLayout() {
  render(<LayoutHarness />)
  return userEvent.setup()
}

const navButton = (name: string) => screen.getByRole('button', { name })

beforeEach(resetStores)

describe('PanelLayout', () => {
  it('opens a panel from the nav and moves focus to its heading', async () => {
    const user = renderLayout()
    await user.click(navButton('tasks'))
    expect(screen.getByRole('region', { name: 'tasks' })).toHaveTextContent('task list')
    expect(navButton('tasks')).toHaveAttribute('aria-expanded', 'true')
    expect(screen.getByRole('heading', { name: 'tasks' })).toHaveFocus()
  })

  it('closes with Escape and returns focus to the nav button', async () => {
    const user = renderLayout()
    await user.click(navButton('tasks'))
    await user.keyboard('{Escape}')
    expect(screen.queryByRole('region', { name: 'tasks' })).not.toBeInTheDocument()
    expect(navButton('tasks')).toHaveFocus()
  })

  it('closes when its nav button is clicked again', async () => {
    const user = renderLayout()
    await user.click(navButton('tasks'))
    await user.click(navButton('tasks'))
    expect(screen.queryByRole('region', { name: 'tasks' })).not.toBeInTheDocument()
    expect(navButton('tasks')).toHaveAttribute('aria-expanded', 'false')
  })

  it('closes with its close button', async () => {
    const user = renderLayout()
    await user.click(navButton('settings'))
    await user.click(screen.getByRole('button', { name: 'close' }))
    expect(screen.queryByRole('region', { name: 'settings' })).not.toBeInTheDocument()
    expect(navButton('settings')).toHaveFocus()
  })

  it("clips the panel's absolutely positioned content inside its own scroll box", async () => {
    // jsdom has no layout, so this checks the cause: overflow only clips absolutely
    // positioned children (like sr-only radios) when the scroll box is positioned too.
    const user = renderLayout()
    await user.click(navButton('settings'))
    const scrollBox = screen.getByRole('region', { name: 'settings' }).parentElement
    expect(scrollBox).toHaveClass('md:overflow-x-hidden', 'relative')
  })

  it('keeps the fixed-width panel from overflowing its column', async () => {
    // A border would take 1px from the column, leaving the 360px panel 1px too wide,
    // which Chrome sometimes turns into a page-wide horizontal scrollbar.
    const user = renderLayout()
    await user.click(navButton('stats'))
    const scrollBox = screen.getByRole('region', { name: 'stats' }).parentElement
    expect(scrollBox?.className).not.toMatch(/\bmd:border-l\b/)
  })

  it('moves focus to the heading without scrolling anything sideways', async () => {
    // The column is still gliding open when focus lands, so a scrolling focus would
    // push the hidden-overflow column sideways to bring the heading into view.
    const focusSpy = vi.spyOn(HTMLElement.prototype, 'focus')
    const user = renderLayout()
    await user.click(navButton('tasks'))
    expect(focusSpy).toHaveBeenLastCalledWith({ preventScroll: true })
    focusSpy.mockRestore()
  })

  it('switches straight to another panel', async () => {
    const user = renderLayout()
    await user.click(navButton('tasks'))
    await user.click(navButton('stats'))
    expect(screen.queryByRole('region', { name: 'tasks' })).not.toBeInTheDocument()
    expect(screen.getByRole('region', { name: 'stats' })).toBeInTheDocument()
    expect(screen.getByRole('heading', { name: 'stats' })).toHaveFocus()
  })

  it('keeps a working mini timer while a panel is open', async () => {
    const user = renderLayout()
    expect(screen.queryByTestId('mini-timer')).not.toBeInTheDocument()
    await user.click(navButton('tasks'))
    const miniTimer = within(screen.getByTestId('mini-timer'))
    await user.click(miniTimer.getByRole('button', { name: 'focus' }))
    expect(useTimerStore.getState().timer.status).toBe('running')
    await user.click(miniTimer.getByRole('button', { name: 'pause' }))
    expect(useTimerStore.getState().timer.status).toBe('paused')
    expect(miniTimer.getByRole('button', { name: 'resume' })).toBeInTheDocument()
    // Its own button works the timer without leaving the panel.
    expect(screen.getByRole('region', { name: 'tasks' })).toBeInTheDocument()
  })

  it('goes back to the timer when the rest of the mini bar is tapped', async () => {
    const user = renderLayout()
    await user.click(navButton('stats'))
    await user.click(within(screen.getByTestId('mini-timer')).getByRole('button', { name: 'back to timer' }))
    expect(screen.queryByRole('region', { name: 'stats' })).not.toBeInTheDocument()
    expect(navButton('stats')).toHaveAttribute('aria-expanded', 'false')
  })

  it('fades and rises each panel in on phones', async () => {
    const user = renderLayout()
    await user.click(navButton('tasks'))
    expect(screen.getByRole('region', { name: 'tasks' })).toHaveClass('max-md:motion-safe:animate-panel-in')
    expect(screen.getByTestId('mini-timer')).toHaveClass('max-md:motion-safe:animate-fade-in')
  })
})

describe('PanelLayout closing on a phone with motion allowed', () => {
  beforeEach(() => {
    vi.stubGlobal('matchMedia', (query: string) => ({ matches: true, media: query }))
    return () => vi.unstubAllGlobals()
  })

  const panelBox = (name: string) => screen.getByRole('region', { name, hidden: true }).parentElement

  it('fades the panel out before the timer comes back', async () => {
    const user = renderLayout()
    await user.click(navButton('tasks'))
    await user.keyboard('{Escape}')

    // Still on screen while it fades, but out of reach of clicks and focus.
    const leaving = panelBox('tasks')
    expect(leaving).toHaveClass('max-md:motion-safe:animate-panel-out')
    expect(leaving).toHaveAttribute('inert')
    expect(screen.getByTestId('mini-timer')).toHaveClass('max-md:motion-safe:animate-fade-out')
    expect(screen.getByTestId('timer-view')).toHaveClass('hidden')

    // A child's animation ending (the panel's own fade in) is not the fade out.
    fireEvent.animationEnd(screen.getByRole('region', { name: 'tasks', hidden: true }))
    expect(panelBox('tasks')).toBeInTheDocument()

    if (leaving) fireEvent.animationEnd(leaving)
    expect(screen.queryByRole('region', { name: 'tasks', hidden: true })).not.toBeInTheDocument()
    expect(screen.queryByTestId('mini-timer')).not.toBeInTheDocument()
    expect(screen.getByTestId('timer-view')).not.toHaveClass('hidden')
    expect(screen.getByTestId('timer-view')).toHaveClass('max-md:motion-safe:animate-fade-in')
  })

  it('does not fade the timer in on first load', () => {
    renderLayout()
    expect(screen.getByTestId('timer-view')).not.toHaveClass('max-md:motion-safe:animate-fade-in')
  })

  it('keeps the panel when it is reopened mid fade', async () => {
    const user = renderLayout()
    await user.click(navButton('tasks'))
    await user.keyboard('{Escape}')
    await user.click(navButton('tasks'))
    const box = panelBox('tasks')
    expect(box).not.toHaveAttribute('inert')
    expect(box).not.toHaveClass('max-md:motion-safe:animate-panel-out')
  })
})
