import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { scheduleChimeNodes } from './chime'
import type { ChimeAudioContext } from './chime'

class FakeParam {
  value = 0
  setValueAtTime() {
    return this
  }
  exponentialRampToValueAtTime() {
    return this
  }
}

class FakeNode {
  connect(destination: FakeNode) {
    return destination
  }
}

class FakeGain extends FakeNode {
  gain = new FakeParam()
}

class FakeSource extends FakeNode {
  startedAt: number | null = null
  /** Every stop() call in order; undefined means "stop now". */
  stopCalls: Array<number | undefined> = []
  onended: ((event: Event) => void) | null = null
  readonly frequency = new FakeParam()
  readonly kind: 'oscillator' | 'marker'
  constructor(kind: 'oscillator' | 'marker') {
    super()
    this.kind = kind
  }
  start(when: number) {
    this.startedAt = when
  }
  stop(when?: number) {
    this.stopCalls.push(when)
  }
}

function createFakeContext() {
  const sources: FakeSource[] = []
  const track = (source: FakeSource) => {
    sources.push(source)
    return source
  }
  const context: ChimeAudioContext = {
    currentTime: 10,
    destination: new FakeNode(),
    createOscillator: () => track(new FakeSource('oscillator')),
    createGain: () => new FakeGain(),
    createConstantSource: () => track(new FakeSource('marker')),
  }
  const marker = () => sources.find((source) => source.kind === 'marker')
  const frequenciesStartingAt = (time: number) =>
    sources
      .filter((source) => source.kind === 'oscillator' && Math.abs((source.startedAt ?? -1) - time) < 1e-9)
      .map((source) => source.frequency.value)
  return { context, sources, marker, frequenciesStartingAt }
}

describe('scheduleChimeNodes', () => {
  it('steps down from G5 to C5 when focus ends', () => {
    const fake = createFakeContext()
    scheduleChimeNodes(fake.context, 'focusEnd', 12, 0.5, vi.fn())
    expect(fake.frequenciesStartingAt(12)).toContain(783.99)
    expect(fake.frequenciesStartingAt(12.35)).toContain(523.25)
  })

  it('steps up from C5 to G5 when a break ends', () => {
    const fake = createFakeContext()
    scheduleChimeNodes(fake.context, 'breakEnd', 12, 0.5, vi.fn())
    expect(fake.frequenciesStartingAt(12)).toContain(523.25)
    expect(fake.frequenciesStartingAt(12.35)).toContain(783.99)
  })

  it('calls onDue when the silent marker ends at the scheduled time', () => {
    const fake = createFakeContext()
    const onDue = vi.fn()
    scheduleChimeNodes(fake.context, 'focusEnd', 12, 0.5, onDue)
    const marker = fake.marker()
    expect(marker?.startedAt).toBe(12)
    marker?.onended?.(new Event('ended'))
    expect(onDue).toHaveBeenCalledTimes(1)
  })

  it('says how long until it sounds, on the audio clock', () => {
    const fake = createFakeContext()
    const chime = scheduleChimeNodes(fake.context, 'focusEnd', 12, 0.5, vi.fn())
    expect(chime.msUntilStart()).toBe(2_000)
  })

  it('stops every node and forgets onDue when cancelled', () => {
    const fake = createFakeContext()
    const onDue = vi.fn()
    const chime = scheduleChimeNodes(fake.context, 'focusEnd', 12, 0.5, onDue)
    chime.cancel()
    expect(fake.sources.length).toBeGreaterThan(1)
    for (const source of fake.sources) expect(source.stopCalls.at(-1)).toBeUndefined()
    expect(fake.marker()?.onended).toBeNull()
  })
})

describe('audio unlocking', () => {
  beforeEach(() => {
    vi.resetModules()
  })

  afterEach(() => {
    vi.unstubAllGlobals()
  })

  it('gives a handle that does nothing when audio was never unlocked', async () => {
    const { audioChimeScheduler } = await import('./chime')
    const onDue = vi.fn()
    const chime = audioChimeScheduler.schedule('focusEnd', Date.now() + 1_000, 0.6, onDue)
    expect(() => chime.cancel()).not.toThrow()
    expect(onDue).not.toHaveBeenCalled()
  })

  it('creates and resumes the audio context on the first gesture only', async () => {
    const created: FakeAudioContext[] = []
    class FakeAudioContext {
      state: AudioContextState = 'suspended'
      resume = vi.fn(async () => {
        this.state = 'running'
      })
      constructor() {
        created.push(this)
      }
    }
    vi.stubGlobal('AudioContext', FakeAudioContext)
    const { unlockAudioOnFirstGesture } = await import('./chime')
    const stopListening = unlockAudioOnFirstGesture()
    window.dispatchEvent(new KeyboardEvent('keydown'))
    window.dispatchEvent(new KeyboardEvent('keydown'))
    expect(created).toHaveLength(1)
    expect(created[0]?.resume).toHaveBeenCalledTimes(1)
    stopListening()
  })

  it('keeps listening after a touch press, which browsers do not accept, until audio runs', async () => {
    let allowed = false
    const resume = vi.fn()
    vi.stubGlobal(
      'AudioContext',
      class FakeAudioContext {
        state = 'suspended'
        async resume() {
          resume()
          if (allowed) this.state = 'running'
        }
      },
    )
    const { unlockAudioOnFirstGesture } = await import('./chime')
    const stopListening = unlockAudioOnFirstGesture()
    window.dispatchEvent(new Event('pointerdown'))
    allowed = true
    window.dispatchEvent(new Event('pointerup'))
    expect(resume).toHaveBeenCalledTimes(2)
    window.dispatchEvent(new Event('pointerup'))
    window.dispatchEvent(new Event('pointerdown'))
    expect(resume).toHaveBeenCalledTimes(2)
    stopListening()
  })

  it('resumes audio that Safari has interrupted', async () => {
    const resume = vi.fn(async () => undefined)
    vi.stubGlobal(
      'AudioContext',
      class FakeAudioContext {
        state = 'interrupted'
        resume = resume
      },
    )
    const { unlockAudio } = await import('./chime')
    unlockAudio()
    expect(resume).toHaveBeenCalled()
  })

  it('tells listeners once, when audio first becomes available', async () => {
    vi.stubGlobal(
      'AudioContext',
      class FakeAudioContext {
        state: AudioContextState = 'running'
      },
    )
    const { audioChimeScheduler, unlockAudio } = await import('./chime')
    const onReady = vi.fn()
    const stopListening = audioChimeScheduler.onReady(onReady)
    unlockAudio()
    unlockAudio()
    expect(onReady).toHaveBeenCalledOnce()
    stopListening()
  })
})
