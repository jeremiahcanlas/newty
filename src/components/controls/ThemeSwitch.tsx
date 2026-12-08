import { useId } from 'react'
import { copy } from '../../content/copy'
import { THEME_PREFERENCES } from '../../store/settingsDefaults'
import type { ThemePreference } from '../../store/settingsDefaults'

interface ThemeSwitchProps {
  value: ThemePreference
  onChange(value: ThemePreference): void
}

/** system / light / dark as native radios, so arrow keys move between them for free. */
export function ThemeSwitch({ value, onChange }: ThemeSwitchProps) {
  const labelId = useId()
  const groupName = useId()

  return (
    <div className="flex items-center justify-between gap-4 py-1.5">
      <span id={labelId}>{copy.settings.theme}</span>
      <div role="radiogroup" aria-labelledby={labelId} className="flex overflow-hidden rounded border border-tick text-xs">
        {THEME_PREFERENCES.map((theme) => (
          // The outline sits inside the label because the group clips anything outside it.
          <label
            key={theme}
            className="cursor-pointer px-2.5 py-1 text-muted transition-colors hover:text-text has-checked:bg-track has-checked:text-emphasis has-focus-visible:outline-2 has-focus-visible:-outline-offset-2 has-focus-visible:outline-focus"
          >
            <input type="radio" name={groupName} value={theme} checked={value === theme} onChange={() => onChange(theme)} className="sr-only" />
            {copy.settings.themes[theme]}
          </label>
        ))}
      </div>
    </div>
  )
}
