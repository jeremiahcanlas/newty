import { render, screen, within } from '@testing-library/react'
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
  })
})
