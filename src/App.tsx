import { useEffect, useState } from 'react'
import { unlockAudioOnFirstGesture } from './audio/chime'
import { ShortcutsDialog } from './components/dialogs/ShortcutsDialog'
import { PanelLayout } from './components/panels/PanelLayout'
import { SettingsPanel } from './components/panels/SettingsPanel'
import { StatsPanel } from './components/panels/StatsPanel'
import { TasksPanel } from './components/panels/TasksPanel'
import { usePanelState } from './components/panels/usePanelState'
import { useSessionEngine } from './engine/useSessionEngine'
import { useKeyboardShortcuts } from './hooks/useKeyboardShortcuts'
import { useTheme } from './hooks/useTheme'
import { useSampleStore } from './store/sampleStore'
import { useSettingsStore } from './store/settingsStore'
import { startTabSync } from './store/syncAcrossTabs'

function App() {
  const { openPanel, togglePanel, closePanel } = usePanelState()
  const theme = useSettingsStore((state) => state.settings.theme)
  const [isShortcutsOpen, setIsShortcutsOpen] = useState(false)
  const showShortcuts = () => setIsShortcutsOpen(true)

  useTheme(theme)
  useSessionEngine()
  useKeyboardShortcuts({ '?': showShortcuts })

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
        panels={{ tasks: <TasksPanel />, stats: <StatsPanel />, settings: <SettingsPanel onShowShortcuts={showShortcuts} /> }}
      />
      <ShortcutsDialog open={isShortcutsOpen} onClose={() => setIsShortcutsOpen(false)} />
    </main>
  )
}

export default App
