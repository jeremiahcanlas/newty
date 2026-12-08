import { useEffect } from 'react'
import { unlockAudioOnFirstGesture } from './audio/chime'
import { PanelLayout } from './components/panels/PanelLayout'
import { StatsPanel } from './components/panels/StatsPanel'
import { TasksPanel } from './components/panels/TasksPanel'
import { usePanelState } from './components/panels/usePanelState'
import { useSessionEngine } from './engine/useSessionEngine'
import { useTheme } from './hooks/useTheme'
import { useSampleStore } from './store/sampleStore'
import { useSettingsStore } from './store/settingsStore'
import { startTabSync } from './store/syncAcrossTabs'

function App() {
  const { openPanel, togglePanel, closePanel } = usePanelState()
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

  return (
    <main className="min-h-dvh font-sans text-text">
      <PanelLayout
        openPanel={openPanel}
        onTogglePanel={togglePanel}
        onClose={closePanel}
        panels={{ tasks: <TasksPanel />, stats: <StatsPanel />, settings: null }}
      />
    </main>
  )
}

export default App
