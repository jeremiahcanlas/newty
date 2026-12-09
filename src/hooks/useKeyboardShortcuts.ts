import { useEffect, useEffectEvent } from 'react'

const SHORTCUT_KEYS = [' ', 'r', 's', 'Escape', '?'] as const

export type ShortcutKey = (typeof SHORTCUT_KEYS)[number]

const TYPING_SELECTOR = 'input, textarea, select, [contenteditable]:not([contenteditable="false"])'
// Inputs that use Space or the arrow keys but take no text, so Escape can still close the panel.
const NON_TEXT_INPUT_SELECTOR = 'input[type="checkbox"], input[type="radio"], input[type="range"]'
// Elements where Space already does something (presses a button, toggles a switch).
// Handling Space here too would run the action twice: once on keydown, once on click.
const OWNS_SPACE_SELECTOR =
  'button, a[href], summary, [role="button"], [role="checkbox"], [role="switch"], [role="radio"], [role="tab"], [role="menuitem"]'

function isShortcutKey(key: string): key is ShortcutKey {
  return SHORTCUT_KEYS.some((shortcut) => shortcut === key)
}

/** Single letters are matched either case, so caps lock doesn't break R and S. */
function normalizeKey(key: string): string {
  return key.length === 1 ? key.toLowerCase() : key
}

function shouldIgnore(event: KeyboardEvent, key: ShortcutKey): boolean {
  if (event.ctrlKey || event.metaKey || event.altKey || event.repeat) return true
  // A modal dialog makes the page behind it inert, so its shortcuts wait until the dialog closes.
  if (document.querySelector('dialog[open]')) return true
  if (!(event.target instanceof Element)) return false
  const typingTarget = event.target.closest(TYPING_SELECTOR)
  if (typingTarget) return key !== 'Escape' || !typingTarget.matches(NON_TEXT_INPUT_SELECTOR)
  return key === ' ' && event.target.closest(OWNS_SPACE_SELECTOR) !== null
}

/** Page-wide single-key shortcuts that step aside while someone is typing. */
export function useKeyboardShortcuts(handlers: Partial<Record<ShortcutKey, () => void>>): void {
  // An Effect Event always calls the latest handlers, so the listener is added once.
  const onKeyDown = useEffectEvent((event: KeyboardEvent) => {
    const key = normalizeKey(event.key)
    if (!isShortcutKey(key) || shouldIgnore(event, key)) return
    const handler = handlers[key]
    if (!handler) return
    // Space would otherwise scroll the page.
    event.preventDefault()
    handler()
  })

  useEffect(() => {
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [])
}
