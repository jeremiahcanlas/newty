import { act, render, screen } from '@testing-library/react'
import { beforeEach, describe, expect, it } from 'vitest'
import { completeSessionIfDue } from '../engine/completeSession'
import { useSettingsStore } from '../store/settingsStore'
import { useTimerStore } from '../store/timerStore'
import { resetStores } from '../test/resetStores'
import { LiveRegion } from './LiveRegion'

const FOCUS_MS = 25 * 60_000
const timer = () => useTimerStore.getState()

beforeEach(resetStores)

describe('LiveRegion', () => {
  it('stays quiet until something changes', () => {
    render(<LiveRegion />)
    expect(screen.getByRole('status')).toHaveTextContent('')
  })

  it('announces a session starting', () => {
    render(<LiveRegion />)
    act(() => timer().start(Date.now()))
    expect(screen.getByRole('status')).toHaveTextContent('Focus started')
  })

  it('announces the break when focus ends', () => {
    render(<LiveRegion />)
    const startedAt = Date.now()
    act(() => timer().start(startedAt))
    act(() => {
      completeSessionIfDue(startedAt + FOCUS_MS, { stale: false })
    })
    expect(screen.getByRole('status')).toHaveTextContent('Short break started')
  })

  it('says what is next when the break waits to be started', () => {
    act(() => useSettingsStore.getState().updateSettings({ autoStartBreaks: false }))
    render(<LiveRegion />)
    act(() => timer().start(Date.now()))
    act(() => timer().skip())
    expect(screen.getByRole('status')).toHaveTextContent('Short break is next')
  })
})
