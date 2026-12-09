// The end-of-session chime: two soft notes made with Web Audio (no audio files).
// It is scheduled on the audio clock when a session starts, so it plays on time even
// in a background tab, where browsers delay setTimeout.

export type ChimeKind = 'focusEnd' | 'breakEnd'

export interface ScheduledChime {
  cancel(): void
  /** Time left on the audio clock before it sounds; zero or less once it has. */
  msUntilStart(): number
}

export interface ChimeScheduler {
  schedule(kind: ChimeKind, endsAt: number, volume: number, onDue: () => void): ScheduledChime
  /** Calls `listener` when chimes become schedulable (audio was unlocked); returns an unsubscribe. */
  onReady(listener: () => void): () => void
}

// The few Web Audio pieces the chime uses, typed narrowly so tests can pass a small
// fake. A real AudioContext fits these shapes.
interface ChimeParam {
  value: number
  setValueAtTime(value: number, startTime: number): unknown
  exponentialRampToValueAtTime(value: number, endTime: number): unknown
}

interface ChimeNode {
  connect(destination: ChimeNode): unknown
}

interface ChimeGain extends ChimeNode {
  readonly gain: ChimeParam
}

interface ChimeSource extends ChimeNode {
  start(when: number): void
  stop(when?: number): void
  onended: ((event: Event) => void) | null
}

interface ChimeOscillator extends ChimeSource {
  readonly frequency: ChimeParam
}

export interface ChimeAudioContext {
  readonly currentTime: number
  readonly destination: ChimeNode
  createOscillator(): ChimeOscillator
  createGain(): ChimeGain
  createConstantSource(): ChimeSource
}

/** Focus ends stepping down (G5 to C5, time to rest); a break ends stepping up. */
const CHIME_NOTES: Record<ChimeKind, [number, number]> = {
  focusEnd: [783.99, 523.25],
  breakEnd: [523.25, 783.99],
}
const NOTE_GAP_SECONDS = 0.35
const NOTE_DECAY_SECONDS: [number, number] = [1.6, 1.8]
const ATTACK_SECONDS = 0.005
/** Each partial: [frequency ratio, peak level, share of the note's decay]. */
const PARTIALS: Array<[number, number, number]> = [
  [1, 0.5, 1],
  [2, 0.12, 0.5],
  [3, 0.05, 0.3],
]
// Exponential ramps can't start from or reach 0, so notes fade from and to near-silence.
const SILENT_LEVEL = 0.0001
const RELEASE_PADDING_SECONDS = 0.05
/** Volume 1 plays at this gain; the default volume (0.6) matches the approved mockup's 0.45. */
const MAX_CHIME_GAIN = 0.75
const MS_PER_SECOND = 1_000

const NOTHING_SCHEDULED: ScheduledChime = { cancel: () => {}, msUntilStart: () => 0 }

function scheduleNote(
  ctx: ChimeAudioContext,
  output: ChimeNode,
  frequency: number,
  startSeconds: number,
  decaySeconds: number,
): ChimeSource[] {
  return PARTIALS.map(([ratio, level, decayShare]) => {
    const oscillator = ctx.createOscillator()
    const envelope = ctx.createGain()
    const endSeconds = startSeconds + decaySeconds * decayShare
    oscillator.frequency.value = frequency * ratio
    envelope.gain.setValueAtTime(SILENT_LEVEL, startSeconds)
    envelope.gain.exponentialRampToValueAtTime(level, startSeconds + ATTACK_SECONDS)
    envelope.gain.exponentialRampToValueAtTime(SILENT_LEVEL, endSeconds)
    oscillator.connect(envelope)
    envelope.connect(output)
    oscillator.start(startSeconds)
    oscillator.stop(endSeconds + RELEASE_PADDING_SECONDS)
    return oscillator
  })
}

/**
 * A silent source that starts and stops at the chime's start time. Its `ended` event is
 * the on-time signal that the session is over. It goes through a zero gain because some
 * browsers skip events on nodes that aren't connected to the output.
 */
function scheduleMarker(ctx: ChimeAudioContext, whenSeconds: number): ChimeSource {
  const marker = ctx.createConstantSource()
  const mute = ctx.createGain()
  mute.gain.value = 0
  marker.connect(mute)
  mute.connect(ctx.destination)
  marker.start(whenSeconds)
  marker.stop(whenSeconds)
  return marker
}

export function scheduleChimeNodes(
  ctx: ChimeAudioContext,
  kind: ChimeKind,
  whenSeconds: number,
  volume: number,
  onDue: () => void,
): ScheduledChime {
  const output = ctx.createGain()
  output.gain.value = volume * MAX_CHIME_GAIN
  output.connect(ctx.destination)

  const notes = CHIME_NOTES[kind].flatMap((frequency, index) =>
    scheduleNote(ctx, output, frequency, whenSeconds + index * NOTE_GAP_SECONDS, NOTE_DECAY_SECONDS[index] ?? 0),
  )
  const marker = scheduleMarker(ctx, whenSeconds)
  marker.onended = onDue

  return {
    cancel() {
      marker.onended = null
      for (const source of [...notes, marker]) source.stop()
    },
    msUntilStart: () => (whenSeconds - ctx.currentTime) * MS_PER_SECOND,
  }
}

let sharedContext: AudioContext | null = null
const readyListeners = new Set<() => void>()

// Also covers Safari's 'interrupted' state, entered when a call or another app takes audio.
function resumeIfStopped(context: AudioContext): void {
  if (context.state === 'running' || context.state === 'closed') return
  // Resuming fails only if the browser refuses audio; the fallback timer still ends the session.
  context.resume().catch(() => undefined)
}

/** Creates or resumes the one AudioContext. Browsers only allow this during a click or key press. */
export function unlockAudio(): void {
  if (sharedContext) {
    resumeIfStopped(sharedContext)
    return
  }
  if (typeof AudioContext !== 'function') return
  sharedContext = new AudioContext()
  resumeIfStopped(sharedContext)
  // A session can already be running when audio arrives (the page was reloaded
  // mid-session), and its chime couldn't be scheduled until now.
  for (const listener of readyListeners) listener()
}

// A touch counts as a gesture only when the finger lifts, so pointerdown alone isn't enough.
const UNLOCK_EVENTS = ['pointerdown', 'pointerup', 'keydown'] as const

/** Tries on each click, tap or key press until the audio context is actually running. */
export function unlockAudioOnFirstGesture(): () => void {
  function unlockUntilRunning() {
    unlockAudio()
    // resume() settles later, so a context it just woke is noticed on the next event.
    if (sharedContext?.state === 'running') stopListening()
  }
  function stopListening() {
    for (const type of UNLOCK_EVENTS) window.removeEventListener(type, unlockUntilRunning)
  }
  for (const type of UNLOCK_EVENTS) window.addEventListener(type, unlockUntilRunning)
  return stopListening
}

export const audioChimeScheduler: ChimeScheduler = {
  schedule(kind, endsAt, volume, onDue) {
    // Never create the context here: outside a gesture it would start suspended.
    // Without one, the engine's fallback timer ends the session silently.
    if (!sharedContext || sharedContext.state === 'closed') return NOTHING_SCHEDULED
    const secondsLeft = Math.max(0, endsAt - Date.now()) / MS_PER_SECOND
    return scheduleChimeNodes(sharedContext, kind, sharedContext.currentTime + secondsLeft, volume, onDue)
  },
  onReady(listener) {
    readyListeners.add(listener)
    return () => {
      readyListeners.delete(listener)
    }
  },
}

/** Plays the chime right away, for the volume preview in settings. */
export function playChimeNow(kind: ChimeKind, volume: number): void {
  unlockAudio()
  if (!sharedContext) return
  scheduleChimeNodes(sharedContext, kind, sharedContext.currentTime, volume, () => undefined)
}
