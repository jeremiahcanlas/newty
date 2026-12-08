import { render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { beforeEach, describe, expect, it } from 'vitest'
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
