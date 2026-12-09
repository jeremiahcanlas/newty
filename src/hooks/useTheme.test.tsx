import { act, render } from '@testing-library/react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import type { ThemePreference } from '../store/settingsDefaults'
import { useTheme } from './useTheme'

function ThemeHost({ preference }: { preference: ThemePreference }) {
  useTheme(preference)
  return null
}

/** jsdom has no matchMedia; this one reports a dark system theme and can switch it. */
function stubSystemTheme(prefersDark: boolean) {
  const listeners = new Set<() => void>()
  const media = {
    matches: prefersDark,
    addEventListener: (_type: string, listener: () => void) => listeners.add(listener),
    removeEventListener: (_type: string, listener: () => void) => listeners.delete(listener),
  }
  vi.stubGlobal('matchMedia', () => media)
  return {
    switchTo(nextPrefersDark: boolean) {
      media.matches = nextPrefersDark
      for (const listener of listeners) listener()
    },
  }
}

const isDark = () => document.documentElement.classList.contains('dark')

afterEach(() => {
  vi.unstubAllGlobals()
  document.documentElement.classList.remove('dark')
})

describe('useTheme', () => {
  it('applies an explicit choice', () => {
    stubSystemTheme(false)
    const view = render(<ThemeHost preference="dark" />)
    expect(isDark()).toBe(true)
    view.rerender(<ThemeHost preference="light" />)
    expect(isDark()).toBe(false)
  })

  it('follows the system theme, including when it changes', () => {
    const system = stubSystemTheme(true)
    render(<ThemeHost preference="system" />)
    expect(isDark()).toBe(true)
    act(() => system.switchTo(false))
    expect(isDark()).toBe(false)
  })
})
