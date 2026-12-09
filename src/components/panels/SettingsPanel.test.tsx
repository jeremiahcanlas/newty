import { act, fireEvent, render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import App from '../../App'
import { playChimeNow } from '../../audio/chime'
import { copy } from '../../content/copy'
import { useSampleStore } from '../../store/sampleStore'
import { useSettingsStore } from '../../store/settingsStore'
import { useStatsStore } from '../../store/statsStore'
import { useTasksStore } from '../../store/tasksStore'
import { resetStores } from '../../test/resetStores'
import { TimerScreen } from '../timer/TimerScreen'
import { SettingsPanel } from './SettingsPanel'

vi.mock('../../audio/chime', async (importOriginal) => ({
  ...(await importOriginal<typeof import('../../audio/chime')>()),
  playChimeNow: vi.fn(),
}))

function renderSettings() {
  const onShowShortcuts = vi.fn()
  render(<SettingsPanel onShowShortcuts={onShowShortcuts} />)
  return { user: userEvent.setup(), onShowShortcuts }
}

function stubNotifications(answer: NotificationPermission) {
  vi.stubGlobal(
    'Notification',
    class FakeNotification {
      static permission: NotificationPermission = 'default'
      static requestPermission = vi.fn(async () => answer)
    },
  )
}

const settings = () => useSettingsStore.getState().settings

beforeEach(() => {
  resetStores()
  vi.mocked(playChimeNow).mockClear()
})

afterEach(() => {
  vi.unstubAllGlobals()
  document.documentElement.classList.remove('dark')
})

describe('SettingsPanel timer steppers', () => {
  it('stops Focus at 60 minutes', async () => {
    act(() => useSettingsStore.getState().updateSettings({ focusMinutes: 60 }))
    const { user } = renderSettings()
    const increase = screen.getByRole('button', { name: 'Increase Focus' })
    expect(increase).toHaveAttribute('aria-disabled', 'true')
    await user.click(increase)
    expect(settings().focusMinutes).toBe(60)
  })

  it('stops Short break at 1 minute', async () => {
    act(() => useSettingsStore.getState().updateSettings({ shortBreakMinutes: 1 }))
    const { user } = renderSettings()
    const decrease = screen.getByRole('button', { name: 'Decrease Short break' })
    expect(decrease).toHaveAttribute('aria-disabled', 'true')
    await user.click(decrease)
    expect(settings().shortBreakMinutes).toBe(1)
  })

  it('adds a minute to Focus, and the ready ring follows', async () => {
    render(
      <>
        <TimerScreen />
        <SettingsPanel onShowShortcuts={vi.fn()} />
      </>,
    )
    await userEvent.setup().click(screen.getByRole('button', { name: 'Increase Focus' }))
    expect(settings().focusMinutes).toBe(26)
    expect(screen.getByRole('slider', { name: copy.ring.label })).toHaveAttribute('aria-valuenow', '26')
    expect(screen.getByText('26 min')).toBeInTheDocument()
  })

  it('counts the long break cycle in sessions', () => {
    renderSettings()
    expect(screen.getByRole('group', { name: 'Long break after' })).toHaveTextContent('4 sessions')
  })
})

describe('SettingsPanel switches', () => {
  it('starts breaks on their own by default, but not focus', () => {
    renderSettings()
    expect(screen.getByRole('switch', { name: 'Start breaks on their own' })).toBeChecked()
    expect(screen.getByRole('switch', { name: 'Start focus on its own' })).not.toBeChecked()
  })

  it('saves each switch when it is flipped', async () => {
    const { user } = renderSettings()
    await user.click(screen.getByRole('switch', { name: 'Start breaks on their own' }))
    await user.click(screen.getByRole('switch', { name: 'Start focus on its own' }))
    expect(settings().autoStartBreaks).toBe(false)
    expect(settings().autoStartFocus).toBe(true)
  })

  it('flips a switch from its label too', async () => {
    const { user } = renderSettings()
    await user.click(screen.getByText('Start focus on its own'))
    expect(settings().autoStartFocus).toBe(true)
  })
})

describe('SettingsPanel hints', () => {
  it('shows hints by default and turns them off for good', async () => {
    const { user } = renderSettings()
    const hintsSwitch = screen.getByRole('switch', { name: 'Show hints' })
    expect(hintsSwitch).toBeChecked()
    expect(hintsSwitch).toHaveAccessibleDescription('Tips like "drag the ring to change".')
    await user.click(hintsSwitch)
    expect(settings().showHints).toBe(false)
  })
})

describe('SettingsPanel notifications', () => {
  it('is disabled, with a reason, where the browser has no notifications', () => {
    vi.stubGlobal('Notification', undefined)
    renderSettings()
    const toggle = screen.getByRole('switch', { name: 'Desktop notifications' })
    expect(toggle).toBeDisabled()
    expect(toggle).toHaveAccessibleDescription(copy.settings.notificationsUnsupported)
    expect(copy.settings.notificationsUnsupported).toBe("This browser can't show notifications.")
  })

  it('stays off and explains why when permission is denied', async () => {
    stubNotifications('denied')
    const { user } = renderSettings()
    const toggle = screen.getByRole('switch', { name: 'Desktop notifications' })
    await user.click(toggle)
    expect(toggle).not.toBeChecked()
    expect(settings().notificationsEnabled).toBe(false)
    expect(await screen.findByText('Notifications are blocked in your browser settings.')).toBeInTheDocument()
  })

  it('turns on once permission is granted', async () => {
    stubNotifications('granted')
    const { user } = renderSettings()
    const toggle = screen.getByRole('switch', { name: 'Desktop notifications' })
    await user.click(toggle)
    expect(toggle).toBeChecked()
    expect(settings().notificationsEnabled).toBe(true)
  })

  it('turns off without asking again', async () => {
    stubNotifications('granted')
    act(() => useSettingsStore.getState().updateSettings({ notificationsEnabled: true }))
    const { user } = renderSettings()
    await user.click(screen.getByRole('switch', { name: 'Desktop notifications' }))
    expect(settings().notificationsEnabled).toBe(false)
  })
})

describe('SettingsPanel theme', () => {
  it('switches the whole page to dark', async () => {
    render(<App />)
    const user = userEvent.setup()
    await user.click(screen.getByRole('button', { name: copy.nav.settings }))
    await user.click(screen.getByRole('radio', { name: 'dark' }))
    expect(settings().theme).toBe('dark')
    expect(document.documentElement).toHaveClass('dark')
  })

  it('marks the current choice', () => {
    renderSettings()
    expect(screen.getByRole('radio', { name: 'system' })).toBeChecked()
  })
})

describe('SettingsPanel chime volume', () => {
  it('saves the level and plays the chime when the slider is let go', () => {
    renderSettings()
    const slider = screen.getByRole('slider', { name: 'Chime volume' })
    fireEvent.change(slider, { target: { value: '0.3' } })
    fireEvent.pointerUp(slider)
    expect(settings().chimeVolume).toBe(0.3)
    expect(playChimeNow).toHaveBeenCalledWith('focusEnd', 0.3)
  })

  it('plays the chime after an arrow key changes the level', () => {
    renderSettings()
    const slider = screen.getByRole('slider', { name: 'Chime volume' })
    fireEvent.change(slider, { target: { value: '0.65' } })
    fireEvent.keyUp(slider, { key: 'ArrowRight' })
    expect(playChimeNow).toHaveBeenCalledWith('focusEnd', 0.65)
  })

  it('stays quiet when Tab merely lands on the slider', () => {
    renderSettings()
    fireEvent.keyUp(screen.getByRole('slider', { name: 'Chime volume' }), { key: 'Tab' })
    expect(playChimeNow).not.toHaveBeenCalled()
  })
})

describe('SettingsPanel clear data', () => {
  function seedData() {
    act(() => {
      useSampleStore.getState().seedIfFirstVisit(new Date())
      useTasksStore.getState().addTask('my own task')
    })
  }

  it('asks first, then clears every task and stat', async () => {
    seedData()
    const { user } = renderSettings()
    await user.click(screen.getByRole('button', { name: 'Clear all tasks and stats' }))
    expect(screen.getByRole('dialog', { name: 'Clear all tasks and stats?' })).toBeInTheDocument()
    await user.click(screen.getByRole('button', { name: 'Clear everything' }))
    expect(useTasksStore.getState().tasks).toEqual([])
    expect(useStatsStore.getState().totals).toEqual({})
    expect(useSampleStore.getState().status).toBe('removed')
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument()
  })

  it('changes nothing on Cancel', async () => {
    seedData()
    const { user } = renderSettings()
    const tasksBefore = useTasksStore.getState().tasks
    await user.click(screen.getByRole('button', { name: 'Clear all tasks and stats' }))
    await user.click(screen.getByRole('button', { name: 'Cancel' }))
    expect(useTasksStore.getState().tasks).toBe(tasksBefore)
    expect(useSampleStore.getState().status).toBe('showing')
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument()
  })
})

describe('SettingsPanel footer', () => {
  it('credits the author in a new tab', () => {
    renderSettings()
    const link = screen.getByRole('link', { name: 'newty by jeremiah' })
    expect(link).toHaveAttribute('href', 'https://jeremiahcanlas.com')
    expect(link).toHaveAttribute('target', '_blank')
    expect(link).toHaveAttribute('rel', 'noopener noreferrer')
  })

  it('opens the shortcuts list', async () => {
    const { user, onShowShortcuts } = renderSettings()
    await user.click(screen.getByRole('button', { name: 'Shortcuts ?' }))
    expect(onShowShortcuts).toHaveBeenCalledOnce()
  })
})
