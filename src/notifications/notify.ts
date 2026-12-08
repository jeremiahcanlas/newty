import { copy } from '../content/copy'
import { useSettingsStore } from '../store/settingsStore'
import type { Phase } from '../timer/types'

// One tag means a new notification replaces the last one instead of stacking up.
const NOTIFICATION_TAG = 'newty-session'

export function notificationsSupported(): boolean {
  return typeof Notification === 'function'
}

export async function requestNotificationPermission(): Promise<NotificationPermission | 'unsupported'> {
  if (!notificationsSupported()) return 'unsupported'
  return Notification.requestPermission()
}

/** Only while the tab is hidden: someone looking at newty already sees the session end. */
export function showSessionNotification(finished: Phase, next: Phase): void {
  if (!notificationsSupported() || Notification.permission !== 'granted') return
  if (!useSettingsStore.getState().settings.notificationsEnabled || !document.hidden) return
  try {
    new Notification(copy.notifications.title, {
      body: copy.notifications.sessionEnded(finished, next),
      tag: NOTIFICATION_TAG,
    })
  } catch {
    // Chrome on Android only allows notifications from a service worker and throws here.
    // The chime has already played, so skipping the notification is enough.
  }
}
