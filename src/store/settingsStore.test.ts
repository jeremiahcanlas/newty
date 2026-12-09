import { beforeEach, describe, expect, it } from 'vitest'
import { resetStores } from '../test/resetStores'
import { DEFAULT_SETTINGS } from './settingsDefaults'
import { useSettingsStore } from './settingsStore'
import { useTimerStore } from './timerStore'

const KEY = 'newty:settings'

beforeEach(resetStores)

describe('settings store', () => {
  it('clamps values to their limits', () => {
    const { updateSettings } = useSettingsStore.getState()
    updateSettings({ focusMinutes: 90 })
    updateSettings({ longBreakEvery: 1 })
    updateSettings({ chimeVolume: 2 })
    expect(useSettingsStore.getState().settings).toMatchObject({ focusMinutes: 60, longBreakEvery: 2, chimeVolume: 1 })
  })

  it('saves settings and loads them back', () => {
    useSettingsStore.getState().updateSettings({ focusMinutes: 40 })
    // Simulate a reload: persist also saves on setState, so keep the saved copy aside
    // while the in-memory store goes back to defaults, then restore it and load.
    const saved = localStorage.getItem(KEY)
    useSettingsStore.setState(useSettingsStore.getInitialState(), true)
    localStorage.setItem(KEY, saved ?? '')
    useSettingsStore.persist.rehydrate()
    expect(useSettingsStore.getState().settings.focusMinutes).toBe(40)
  })

  it('keeps settings saved before a newer setting existed, filling it with its default', () => {
    const { showHints: _added, ...olderSettings } = { ...DEFAULT_SETTINGS, focusMinutes: 40 }
    localStorage.setItem(KEY, JSON.stringify({ state: { settings: olderSettings }, version: 1 }))
    useSettingsStore.persist.rehydrate()
    expect(useSettingsStore.getState().settings).toEqual({ ...DEFAULT_SETTINGS, focusMinutes: 40 })
  })

  it.each([
    ['a wrong field type', '{"state":{"settings":{"focusMinutes":"lots"}},"version":1}'],
    ['text that is not JSON', 'not json'],
    ['an unknown version', JSON.stringify({ state: { settings: { ...DEFAULT_SETTINGS, focusMinutes: 40 } }, version: 99 })],
  ])('falls back to defaults on %s', (_, saved) => {
    localStorage.setItem(KEY, saved)
    useSettingsStore.persist.rehydrate()
    expect(useSettingsStore.getState().settings).toEqual(DEFAULT_SETTINGS)
  })

  it('updates a ready timer when the focus length changes', () => {
    useSettingsStore.getState().updateSettings({ focusMinutes: 40 })
    expect(useTimerStore.getState().timer.remainingMs).toBe(2_400_000)
  })
})
