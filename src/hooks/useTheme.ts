import { useEffect } from 'react'
import type { ThemePreference } from '../store/settingsDefaults'

const DARK_THEME_CLASS = 'dark'
const SYSTEM_DARK_QUERY = '(prefers-color-scheme: dark)'

function setDarkTheme(isDark: boolean) {
  document.documentElement.classList.toggle(DARK_THEME_CLASS, isDark)
}

/**
 * Puts the `dark` class on <html> for the chosen theme, following the system setting
 * live when the choice is "system". The inline script in index.html applies the same
 * rule before first paint, so the page doesn't flash light on load.
 */
export function useTheme(preference: ThemePreference): void {
  useEffect(() => {
    if (preference !== 'system') {
      setDarkTheme(preference === 'dark')
      return undefined
    }
    const systemTheme = window.matchMedia(SYSTEM_DARK_QUERY)
    const followSystem = () => setDarkTheme(systemTheme.matches)
    followSystem()
    systemTheme.addEventListener('change', followSystem)
    return () => systemTheme.removeEventListener('change', followSystem)
  }, [preference])
}
