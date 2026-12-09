import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import type { ReactNode } from 'react'
import { describe, expect, it, vi } from 'vitest'
import { useKeyboardShortcuts } from './useKeyboardShortcuts'
import type { ShortcutKey } from './useKeyboardShortcuts'

function ShortcutHost({ onShortcut, children }: { onShortcut: (key: ShortcutKey) => void; children?: ReactNode }) {
  useKeyboardShortcuts({
    ' ': () => onShortcut(' '),
    r: () => onShortcut('r'),
    s: () => onShortcut('s'),
    Escape: () => onShortcut('Escape'),
    '?': () => onShortcut('?'),
  })
  return <>{children}</>
}

function renderHost(children?: ReactNode) {
  const onShortcut = vi.fn()
  render(<ShortcutHost onShortcut={onShortcut}>{children}</ShortcutHost>)
  return { onShortcut, user: userEvent.setup() }
}

describe('useKeyboardShortcuts', () => {
  it.each<[string, ShortcutKey]>([
    [' ', ' '],
    ['r', 'r'],
    ['R', 'r'],
    ['s', 's'],
    ['{Escape}', 'Escape'],
    ['?', '?'],
  ])('runs the shortcut for %s', async (keys, shortcut) => {
    const { onShortcut, user } = renderHost()
    await user.keyboard(keys)
    expect(onShortcut).toHaveBeenCalledWith(shortcut)
  })

  it.each([
    ['an input', <input key="field" aria-label="field" />],
    ['a textarea', <textarea key="field" aria-label="field" />],
    ['an editable region', <div key="field" aria-label="field" role="textbox" contentEditable tabIndex={0} />],
  ])('ignores keys typed into %s', async (_, field) => {
    const { onShortcut, user } = renderHost(field)
    await user.click(screen.getByRole('textbox', { name: 'field' }))
    await user.keyboard('r s')
    expect(onShortcut).not.toHaveBeenCalled()
  })

  it('ignores keys typed into a select', async () => {
    const { onShortcut, user } = renderHost(
      <select aria-label="field">
        <option>one</option>
      </select>,
    )
    screen.getByRole('combobox', { name: 'field' }).focus()
    await user.keyboard('r')
    expect(onShortcut).not.toHaveBeenCalled()
  })

  it('leaves browser and system shortcuts alone', async () => {
    const { onShortcut, user } = renderHost()
    await user.keyboard('{Control>}r{/Control}{Meta>}s{/Meta}{Alt>}r{/Alt}')
    expect(onShortcut).not.toHaveBeenCalled()
  })

  it('leaves Space to a focused button, which presses it', async () => {
    const { onShortcut, user } = renderHost(<button type="button">press</button>)
    screen.getByRole('button', { name: 'press' }).focus()
    await user.keyboard(' ')
    expect(onShortcut).not.toHaveBeenCalled()
  })

  it('keeps Space for the timer on the ring slider, which has no use for it', async () => {
    const { onShortcut, user } = renderHost(<div role="slider" aria-label="ring" aria-valuenow={25} tabIndex={0} />)
    screen.getByRole('slider', { name: 'ring' }).focus()
    await user.keyboard(' ')
    expect(onShortcut).toHaveBeenCalledWith(' ')
  })

  it.each(['checkbox', 'radio', 'range'])('still closes with Escape from a focused %s', async (type) => {
    const { onShortcut, user } = renderHost(<input type={type} aria-label="control" />)
    screen.getByLabelText('control').focus()
    await user.keyboard('{Escape}')
    expect(onShortcut).toHaveBeenCalledWith('Escape')
  })

  it.each(['checkbox', 'radio', 'range'])('leaves Space to a focused %s', async (type) => {
    const { onShortcut, user } = renderHost(<input type={type} aria-label="control" />)
    screen.getByLabelText('control').focus()
    await user.keyboard(' ')
    expect(onShortcut).not.toHaveBeenCalled()
  })

  it('leaves Escape to a text field', async () => {
    const { onShortcut, user } = renderHost(<input aria-label="field" />)
    await user.click(screen.getByRole('textbox', { name: 'field' }))
    await user.keyboard('{Escape}')
    expect(onShortcut).not.toHaveBeenCalled()
  })

  it('steps aside while a dialog is open, since the page behind it is inert', async () => {
    const { onShortcut, user } = renderHost(
      <dialog open>
        <p>shortcuts</p>
      </dialog>,
    )
    await user.keyboard('r?')
    expect(onShortcut).not.toHaveBeenCalled()
  })
})
