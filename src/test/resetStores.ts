import { useSampleStore } from '../store/sampleStore'
import { useSettingsStore } from '../store/settingsStore'
import { useStatsStore } from '../store/statsStore'
import { useTasksStore } from '../store/tasksStore'
import { useTimerStore } from '../store/timerStore'

/** Puts every store back to its first-load state and empties storage, so tests don't leak into each other. */
export function resetStores(): void {
  localStorage.clear()
  useSettingsStore.setState(useSettingsStore.getInitialState(), true)
  useTasksStore.setState(useTasksStore.getInitialState(), true)
  useStatsStore.setState(useStatsStore.getInitialState(), true)
  useSampleStore.setState(useSampleStore.getInitialState(), true)
  useTimerStore.setState(useTimerStore.getInitialState(), true)
  localStorage.clear()
}
