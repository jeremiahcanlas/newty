import { useState } from 'react'
import { playChimeNow } from '../../audio/chime'
import { copy } from '../../content/copy'
import { notificationsSupported, requestNotificationPermission } from '../../notifications/notify'
import { useSampleStore } from '../../store/sampleStore'
import { SETTING_LIMITS, TIMER_SETTING_KEYS } from '../../store/settingsDefaults'
import { useSettingsStore } from '../../store/settingsStore'
import { useStatsStore } from '../../store/statsStore'
import { useTasksStore } from '../../store/tasksStore'
import type { TimerSettings } from '../../timer/types'
import { Kbd } from '../controls/Kbd'
import { Stepper } from '../controls/Stepper'
import { Switch } from '../controls/Switch'
import { ThemeSwitch } from '../controls/ThemeSwitch'
import { VolumeSlider } from '../controls/VolumeSlider'
import { ConfirmDialog } from '../dialogs/ConfirmDialog'
import { SettingsGroup } from './SettingsGroup'

interface SettingsPanelProps {
  onShowShortcuts(): void
}

const FOCUS_RING = 'focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring'

function timerPatch(key: keyof TimerSettings, value: number): Partial<TimerSettings> {
  const patch: Partial<TimerSettings> = {}
  patch[key] = value
  return patch
}

function clearAllData() {
  useSampleStore.getState().clearSample()
  useTasksStore.getState().clearAll()
  useStatsStore.getState().clearAll()
}

export function SettingsPanel({ onShowShortcuts }: SettingsPanelProps) {
  const settings = useSettingsStore((state) => state.settings)
  const updateSettings = useSettingsStore((state) => state.updateSettings)
  const [isNotificationBlocked, setIsNotificationBlocked] = useState(false)
  const [isConfirmingClear, setIsConfirmingClear] = useState(false)
  const canNotify = notificationsSupported()

  async function handleNotificationsChange(enabled: boolean) {
    if (!enabled) {
      updateSettings({ notificationsEnabled: false })
      return
    }
    // Turning it on is the moment to ask, so the browser's prompt makes sense to the person.
    const permission = await requestNotificationPermission()
    setIsNotificationBlocked(permission === 'denied')
    if (permission === 'granted') updateSettings({ notificationsEnabled: true })
  }

  function confirmClear() {
    clearAllData()
    setIsConfirmingClear(false)
  }

  let notificationsHint: string | undefined
  if (!canNotify) notificationsHint = copy.settings.notificationsUnsupported
  else if (isNotificationBlocked) notificationsHint = copy.settings.notificationsBlocked

  return (
    <div className="flex flex-col gap-6 text-sm font-light text-text">
      <SettingsGroup title={copy.settings.groups.timer}>
        {TIMER_SETTING_KEYS.map((key) => (
          <Stepper
            key={key}
            label={copy.settings.timer[key].label}
            unit={copy.settings.timer[key].unit}
            value={settings[key]}
            min={SETTING_LIMITS[key].min}
            max={SETTING_LIMITS[key].max}
            onChange={(value) => updateSettings(timerPatch(key, value))}
          />
        ))}
      </SettingsGroup>

      <SettingsGroup title={copy.settings.groups.flow}>
        <Switch
          label={copy.settings.autoStartBreaks}
          checked={settings.autoStartBreaks}
          onChange={(autoStartBreaks) => updateSettings({ autoStartBreaks })}
        />
        <Switch
          label={copy.settings.autoStartFocus}
          checked={settings.autoStartFocus}
          onChange={(autoStartFocus) => updateSettings({ autoStartFocus })}
        />
      </SettingsGroup>

      <SettingsGroup title={copy.settings.groups.alerts}>
        <VolumeSlider
          label={copy.settings.chimeVolume}
          value={settings.chimeVolume}
          onChange={(chimeVolume) => updateSettings({ chimeVolume })}
          onRelease={(volume) => playChimeNow('focusEnd', volume)}
        />
        <Switch
          label={copy.settings.notifications}
          checked={canNotify && settings.notificationsEnabled}
          disabled={!canNotify}
          hint={notificationsHint}
          onChange={handleNotificationsChange}
        />
        <ThemeSwitch value={settings.theme} onChange={(theme) => updateSettings({ theme })} />
        <Switch
          label={copy.settings.showHints}
          checked={settings.showHints}
          hint={copy.settings.showHintsDescription}
          onChange={(showHints) => updateSettings({ showHints })}
        />
      </SettingsGroup>

      <div className="flex items-center justify-between gap-4 text-xs">
        <button type="button" onClick={() => setIsConfirmingClear(true)} className={`rounded text-danger underline-offset-2 hover:underline ${FOCUS_RING}`}>
          {copy.settings.clearAll}
        </button>
        <button type="button" onClick={onShowShortcuts} className={`flex items-center gap-1.5 rounded text-muted transition-colors hover:text-text ${FOCUS_RING}`}>
          {copy.settings.shortcuts} <Kbd>{copy.settings.shortcutsKey}</Kbd>
        </button>
      </div>

      <a
        href={copy.settings.credit.href}
        target="_blank"
        rel="noopener noreferrer"
        className={`self-start rounded text-xs text-muted underline-offset-2 transition-colors hover:text-text hover:underline ${FOCUS_RING}`}
      >
        {copy.settings.credit.label}
      </a>

      <ConfirmDialog
        open={isConfirmingClear}
        title={copy.confirmClear.title}
        message={copy.confirmClear.message}
        confirmLabel={copy.confirmClear.confirm}
        onConfirm={confirmClear}
        onCancel={() => setIsConfirmingClear(false)}
      />
    </div>
  )
}
