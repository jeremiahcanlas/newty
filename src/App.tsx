import { useEffect, useState } from 'react'
import { unlockAudioOnFirstGesture } from './audio/chime'
import type { PanelId } from './components/panelIds'
import { TimerScreen } from './components/timer/TimerScreen'
import { useSessionEngine } from './engine/useSessionEngine'
import { useTheme } from './hooks/useTheme'
import { useSampleStore } from './store/sampleStore'
import { useSettingsStore } from './store/settingsStore'
import { startTabSync } from './store/syncAcrossTabs'

function App() {
  const [openPanel, setOpenPanel] = useState<PanelId | null>(null)
  const theme = useSettingsStore((state) => state.settings.theme)

  useTheme(theme)
  useSessionEngine()

  useEffect(() => {
    const stopTabSync = startTabSync()
    const stopListeningForGesture = unlockAudioOnFirstGesture()
    useSampleStore.getState().seedIfFirstVisit(new Date())
    return () => {
      stopTabSync()
      stopListeningForGesture()
    }
  }, [])

  function togglePanel(id: PanelId) {
    setOpenPanel((open) => (open === id ? null : id))
  }

  return (
    <main className="min-h-dvh font-sans text-text">
      <TimerScreen openPanel={openPanel} onTogglePanel={togglePanel} />
    </main>
  )
}

export default App
