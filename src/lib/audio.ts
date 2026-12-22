let ctx: AudioContext | null = null
let unlocked = false

function getCtx(): AudioContext {
  if (!ctx) {
    const Ctor = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext
    ctx = new Ctor()
  }
  return ctx
}

/** Call from the first user tap (gate, settings, or start) so Mobile Safari can play. */
export async function unlockAudio(): Promise<void> {
  const c = getCtx()
  if (c.state === 'suspended') {
    await c.resume()
  }
  if (!unlocked) {
    const buffer = c.createBuffer(1, 1, 22050)
    const src = c.createBufferSource()
    src.buffer = buffer
    src.connect(c.destination)
    src.start(0)
    unlocked = true
  }
}

function tone(opts: {
  freq: number
  dur: number
  type?: OscillatorType
  gain?: number
  freqEnd?: number
}) {
  const c = getCtx()
  if (c.state !== 'running') return
  const now = c.currentTime
  const osc = c.createOscillator()
  const gain = c.createGain()
  osc.type = opts.type ?? 'sine'
  osc.frequency.setValueAtTime(opts.freq, now)
  if (opts.freqEnd) {
    osc.frequency.exponentialRampToValueAtTime(Math.max(40, opts.freqEnd), now + opts.dur)
  }
  const g = opts.gain ?? 0.08
  gain.gain.setValueAtTime(g, now)
  gain.gain.exponentialRampToValueAtTime(0.0001, now + opts.dur)
  osc.connect(gain)
  gain.connect(c.destination)
  osc.start(now)
  osc.stop(now + opts.dur + 0.02)
}

export function sfxPerfect() {
  tone({ freq: 880, dur: 0.09, type: 'triangle', gain: 0.09 })
  tone({ freq: 1320, dur: 0.07, type: 'sine', gain: 0.05 })
}

export function sfxGood() {
  tone({ freq: 620, dur: 0.08, type: 'triangle', gain: 0.07 })
}

export function sfxMiss() {
  tone({ freq: 180, dur: 0.16, type: 'square', gain: 0.04, freqEnd: 90 })
}

export function sfxFake() {
  tone({ freq: 240, dur: 0.18, type: 'sawtooth', gain: 0.035, freqEnd: 80 })
}

export function sfxCountdown() {
  tone({ freq: 520, dur: 0.1, type: 'sine', gain: 0.07 })
}

export function sfxGo() {
  tone({ freq: 660, dur: 0.16, type: 'triangle', gain: 0.09 })
  tone({ freq: 990, dur: 0.18, type: 'sine', gain: 0.05 })
}

export function sfxEnd() {
  tone({ freq: 392, dur: 0.35, type: 'sine', gain: 0.07, freqEnd: 196 })
}

export function sfxTap() {
  tone({ freq: 440, dur: 0.04, type: 'triangle', gain: 0.03 })
}
