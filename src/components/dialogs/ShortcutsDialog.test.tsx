import { fireEvent, render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import App from '../../App'
import { copy } from '../../content/copy'
import { resetStores } from '../../test/resetStores'
import { ShortcutsDialog } from './ShortcutsDialog'

const shortcutsDialog = () => screen.getByRole('dialog', { name: 'Keyboard shortcuts' })

beforeEach(() => {
  resetStores()
})

describe('ShortcutsDialog', () => {
  it('lists every shortcut with what it does', () => {
    render(<ShortcutsDialog open onClose={vi.fn()} />)
    const dialog = shortcutsDialog()
    expect(within(dialog).getAllByRole('term').map((term) => term.textContent)).toEqual(['space', 'r', 's', 'esc', '?'])
    expect(within(dialog).getAllByRole('definition').map((definition) => definition.textContent)).toEqual([
      'start or pause',
      'reset',
      'skip',
      'close a panel',
      'show these shortcuts',
    ])
  })

  it('stays out of sight while closed', () => {
    render(<ShortcutsDialog open={false} onClose={vi.fn()} />)
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument()
  })

  it('asks to close when the browser cancels it, as it does on Escape', () => {
    const onClose = vi.fn()
    render(<ShortcutsDialog open onClose={onClose} />)
    fireEvent(shortcutsDialog(), new Event('cancel', { cancelable: true }))
    expect(onClose).toHaveBeenCalledOnce()
  })
})

describe('Opening the shortcuts', () => {
  it('opens when ? is pressed anywhere', async () => {
    render(<App />)
    await userEvent.setup().keyboard('?')
    expect(shortcutsDialog()).toBeInTheDocument()
  })

  it('opens from the Shortcuts button in settings', async () => {
    render(<App />)
    const user = userEvent.setup()
    await user.click(screen.getByRole('button', { name: copy.nav.settings }))
    await user.click(screen.getByRole('button', { name: 'Shortcuts ?' }))
    expect(shortcutsDialog()).toBeInTheDocument()
  })

  it('closes on Escape and leaves the panel behind it open', async () => {
    render(<App />)
    const user = userEvent.setup()
    await user.click(screen.getByRole('button', { name: copy.nav.settings }))
    await user.keyboard('?')
    // The browser turns Escape into `cancel`; jsdom doesn't, so the test sends both.
    await user.keyboard('{Escape}')
    fireEvent(shortcutsDialog(), new Event('cancel', { cancelable: true }))
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument()
    expect(screen.getByRole('heading', { name: copy.nav.settings })).toBeInTheDocument()
  })
})
