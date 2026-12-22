import type { Grade, Limb } from './types'

const MUTE_KEY = 'eishinkan.muted'

let ctx: AudioContext | null = null
let unlocked = false
let muted = readMuted()

function readMuted(): boolean {
  try {
    return localStorage.getItem(MUTE_KEY) === '1'
  } catch {
    return false
  }
}

export function isMuted(): boolean {
  return muted
}

export function setMuted(next: boolean): void {
  muted = next
  try {
    localStorage.setItem(MUTE_KEY, next ? '1' : '0')
  } catch {
    /* ignore */
  }
}

export function haptic(pattern: number | number[]): void {
  try {
    if (typeof navigator !== 'undefined' && typeof navigator.vibrate === 'function') {
      navigator.vibrate(pattern)
    }
  } catch {
    /* ignore */
  }
}

function getCtx(): AudioContext {
  if (!ctx) {
    const Ctor =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext
    ctx = new Ctor()
  }
  return ctx
}

/** Call from the first user tap (gate, settings, or start) so Mobile Safari can play. */
export async function unlockAudio(): Promise<void> {
  try {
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
  } catch {
    /* ignore audio init errors on locked browsers */
  }
}

function tone(opts: {
  freq: number
  dur: number
  type?: OscillatorType
  gain?: number
  freqEnd?: number
  delay?: number
}) {
  if (muted) return
  try {
    const c = getCtx()
    if (c.state !== 'running') return
    const now = c.currentTime + (opts.delay ?? 0)
    const osc = c.createOscillator()
    const gain = c.createGain()
    osc.type = opts.type ?? 'sine'
    osc.frequency.setValueAtTime(opts.freq, now)
    if (opts.freqEnd) {
      osc.frequency.exponentialRampToValueAtTime(Math.max(36, opts.freqEnd), now + opts.dur)
    }
    const g = opts.gain ?? 0.08
    gain.gain.setValueAtTime(g, now)
    gain.gain.exponentialRampToValueAtTime(0.0001, now + opts.dur)
    osc.connect(gain)
    gain.connect(c.destination)
    osc.start(now)
    osc.stop(now + opts.dur + 0.02)
  } catch {
    /* ignore */
  }
}

function noiseBurst(opts: { dur: number; gain: number; freq: number; q?: number; delay?: number }) {
  if (muted) return
  try {
    const c = getCtx()
    if (c.state !== 'running') return
    const now = c.currentTime + (opts.delay ?? 0)
    const len = Math.max(1, Math.floor(c.sampleRate * opts.dur))
    const buffer = c.createBuffer(1, len, c.sampleRate)
    const data = buffer.getChannelData(0)
    for (let i = 0; i < len; i++) data[i] = Math.random() * 2 - 1
    const src = c.createBufferSource()
    src.buffer = buffer
    const filter = c.createBiquadFilter()
    filter.type = 'bandpass'
    filter.frequency.setValueAtTime(opts.freq, now)
    filter.Q.setValueAtTime(opts.q ?? 2.2, now)
    const gain = c.createGain()
    gain.gain.setValueAtTime(opts.gain, now)
    gain.gain.exponentialRampToValueAtTime(0.0001, now + opts.dur)
    src.connect(filter)
    filter.connect(gain)
    gain.connect(c.destination)
    src.start(now)
    src.stop(now + opts.dur + 0.02)
  } catch {
    /* ignore */
  }
}

// Japanese Yo pentatonic scale (D5 -> G6) for rising combo satisfaction
const PENTATONIC = [587.33, 659.25, 783.99, 880, 987.77, 1174.66, 1318.51, 1567.98]

/** Taiko dojo beat drum pulse. */
export function sfxBeat(accent: boolean, sprint: boolean) {
  if (accent) {
    // Deep taiko "DON"
    tone({ freq: sprint ? 140 : 122, freqEnd: 46, dur: 0.16, type: 'sine', gain: sprint ? 0.11 : 0.085 })
    noiseBurst({ dur: 0.035, gain: 0.03, freq: 900, q: 1.5 })
  } else {
    // Crisp wooden rim "ka" / hyoshigi hint
    tone({ freq: sprint ? 880 : 760, freqEnd: 520, dur: 0.045, type: 'triangle', gain: sprint ? 0.035 : 0.024 })
    if (sprint) {
      tone({ freq: 112, freqEnd: 52, dur: 0.09, type: 'sine', gain: 0.045, delay: 0.01 })
    }
  }
}

export function sfxPerfect(limb: Limb = 'fist', combo = 1) {
  const note = PENTATONIC[Math.min(PENTATONIC.length - 1, Math.max(0, combo - 1))]
  if (limb === 'fist') {
    // Crisp punch snap + pentatonic bell
    noiseBurst({ dur: 0.05, gain: 0.075, freq: 1500, q: 1.8 })
  } else {
    // Deeper kick thump + snap
    tone({ freq: 190, freqEnd: 65, dur: 0.09, type: 'sine', gain: 0.1 })
    noiseBurst({ dur: 0.055, gain: 0.05, freq: 900, q: 1.2 })
  }
  tone({ freq: note, dur: 0.11, type: 'triangle', gain: 0.085 })
  tone({ freq: note * 1.5, dur: 0.09, type: 'sine', gain: 0.045, delay: 0.015 })
}

export function sfxGood(limb: Limb = 'fist') {
  if (limb === 'fist') {
    noiseBurst({ dur: 0.04, gain: 0.045, freq: 1200, q: 2 })
  } else {
    tone({ freq: 160, freqEnd: 75, dur: 0.07, type: 'sine', gain: 0.06 })
  }
  tone({ freq: 587.33, dur: 0.08, type: 'triangle', gain: 0.065 })
}

export function sfxDodge() {
  noiseBurst({ dur: 0.09, gain: 0.035, freq: 2400, q: 3 })
  tone({ freq: 988, freqEnd: 1318, dur: 0.09, type: 'sine', gain: 0.045 })
}

export function sfxMiss() {
  tone({ freq: 180, dur: 0.16, type: 'square', gain: 0.038, freqEnd: 88 })
}

export function sfxFake() {
  tone({ freq: 250, dur: 0.18, type: 'sawtooth', gain: 0.035, freqEnd: 78 })
  tone({ freq: 195, dur: 0.16, type: 'square', gain: 0.025, freqEnd: 70, delay: 0.04 })
}

export function sfxFever() {
  ;[587.33, 783.99, 987.77, 1174.66].forEach((f, i) => {
    tone({ freq: f, dur: 0.18, type: 'triangle', gain: 0.065, delay: i * 0.045 })
  })
}

export function sfxSprint() {
  // Double taiko rally
  tone({ freq: 150, freqEnd: 52, dur: 0.14, type: 'sine', gain: 0.12 })
  tone({ freq: 170, freqEnd: 58, dur: 0.16, type: 'sine', gain: 0.13, delay: 0.13 })
  tone({ freq: 880, dur: 0.16, type: 'triangle', gain: 0.06, delay: 0.13 })
}

export function sfxCountdown() {
  // Hyoshigi wooden clack
  tone({ freq: 580, freqEnd: 460, dur: 0.09, type: 'triangle', gain: 0.075 })
  noiseBurst({ dur: 0.03, gain: 0.035, freq: 1800, q: 4 })
}

export function sfxGo() {
  tone({ freq: 145, freqEnd: 48, dur: 0.22, type: 'sine', gain: 0.13 })
  tone({ freq: 659.25, dur: 0.18, type: 'triangle', gain: 0.085 })
  tone({ freq: 987.77, dur: 0.22, type: 'sine', gain: 0.055, delay: 0.03 })
}

export function sfxEnd() {
  tone({ freq: 130, freqEnd: 48, dur: 0.34, type: 'sine', gain: 0.11 })
  tone({ freq: 587.33, dur: 0.3, type: 'triangle', gain: 0.06, freqEnd: 440, delay: 0.05 })
}

export function sfxFanfare(grade: Grade) {
  if (grade === 'S' || grade === 'A') {
    const seq = grade === 'S' ? [587.33, 783.99, 880, 1174.66, 1567.98] : [587.33, 783.99, 987.77, 1174.66]
    seq.forEach((f, i) => {
      tone({ freq: f, dur: 0.24, type: 'triangle', gain: 0.065, delay: 0.08 + i * 0.07 })
    })
  }
}

export function sfxTap() {
  tone({ freq: 480, dur: 0.04, type: 'triangle', gain: 0.035 })
}
