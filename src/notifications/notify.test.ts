import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { copy } from '../content/copy'
import { useSettingsStore } from '../store/settingsStore'
import { resetStores } from '../test/resetStores'
import { notificationsSupported, requestNotificationPermission, showSessionNotification } from './notify'

const created: Array<{ title: string; body: string | undefined }> = []

class FakeNotification {
  static permission: NotificationPermission = 'granted'
  static async requestPermission(): Promise<NotificationPermission> {
    return FakeNotification.permission
  }
  constructor(title: string, options?: NotificationOptions) {
    created.push({ title, body: options?.body })
  }
}

function setDocumentHidden(hidden: boolean) {
  Object.defineProperty(document, 'hidden', { configurable: true, get: () => hidden })
}

beforeEach(() => {
  resetStores()
  created.length = 0
})

afterEach(() => {
  vi.unstubAllGlobals()
  Reflect.deleteProperty(document, 'hidden')
})

describe('without browser support', () => {
  beforeEach(() => {
    vi.stubGlobal('Notification', undefined)
  })

  it('reports notifications as unsupported', async () => {
    expect(notificationsSupported()).toBe(false)
    await expect(requestNotificationPermission()).resolves.toBe('unsupported')
  })

  it('skips the notification quietly', () => {
    expect(() => showSessionNotification('focus', 'shortBreak')).not.toThrow()
  })
})

describe('with permission granted and notifications turned on', () => {
  beforeEach(() => {
    vi.stubGlobal('Notification', FakeNotification)
    useSettingsStore.getState().updateSettings({ notificationsEnabled: true })
  })

  it('names what ended and what is next while the tab is hidden', () => {
    setDocumentHidden(true)
    showSessionNotification('focus', 'shortBreak')
    expect(created).toEqual([{ title: copy.notifications.title, body: 'Focus done. Time for a short break.' }])
  })

  it('shows nothing while the tab is visible', () => {
    setDocumentHidden(false)
    showSessionNotification('focus', 'shortBreak')
    expect(created).toEqual([])
  })

  it('shows nothing once notifications are turned off', () => {
    setDocumentHidden(true)
    useSettingsStore.getState().updateSettings({ notificationsEnabled: false })
    showSessionNotification('shortBreak', 'focus')
    expect(created).toEqual([])
  })
})
