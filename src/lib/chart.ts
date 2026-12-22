import type { Difficulty, Limb, Note } from './types'

function mulberry32(seed: number) {
  let a = seed >>> 0
  return () => {
    a += 0x6d2b79f5
    let t = a
    t = Math.imul(t ^ (t >>> 15), t | 1)
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61)
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

const COUNTS: Record<Difficulty, number> = {
  easy: 16,
  normal: 24,
  hard: 34,
}

const TRAVEL: Record<Difficulty, number> = {
  easy: 1400,
  normal: 1000,
  hard: 850,
}

const HARD_TRAVELS = [720, 900, 1100, 780, 1280, 840, 980]

/**
 * Build a 30-second chart.
 * Fist notes approach from the left; foot notes from the right.
 * Hard mode varies travel time and inserts fake notes that must not be hit.
 */
export function generateChart(difficulty: Difficulty, seed = Date.now()): Note[] {
  const rand = mulberry32(seed)
  const count = COUNTS[difficulty]
  const start = 1600
  const end = 28_600
  const notes: Note[] = []
  let lastLimb: Limb | null = null

  for (let i = 0; i < count; i++) {
    const t = start + (i / Math.max(1, count - 1)) * (end - start)
    const jitter = i === 0 || i === count - 1 ? 0 : (rand() - 0.5) * 160
    let travel = TRAVEL[difficulty]
    if (difficulty === 'hard') {
      travel = HARD_TRAVELS[i % HARD_TRAVELS.length]
    }

    let limb: Limb = rand() < 0.5 ? 'fist' : 'foot'
    // Avoid long same-side runs so both hands stay warm.
    if (lastLimb === limb && rand() < 0.55) {
      limb = limb === 'fist' ? 'foot' : 'fist'
    }
    lastLimb = limb

    const fake =
      difficulty === 'hard' && i > 2 && i < count - 2 && rand() < 0.17

    notes.push({
      id: i,
      limb,
      hitTime: Math.round(t + jitter),
      travelMs: travel,
      fake,
    })
  }

  return notes.sort((a, b) => a.hitTime - b.hitTime)
}

export function visibleProgress(note: Note, now: number): number {
  const start = note.hitTime - note.travelMs
  if (now <= start) return 0
  return (now - start) / note.travelMs
}

/** Closest hittable note by timing window, then by visual arrival in the circle. */
export function pickNoteToHit<T extends Note & { resolved: boolean }>(
  notes: T[],
  elapsed: number,
  limb: 'fist' | 'foot' | 'any',
  goodWindow: number,
): T | null {
  const eligible = notes.filter((note) => !note.resolved && (limb === 'any' || note.limb === limb))
  if (eligible.length === 0) return null

  const windowMs = limb === 'foot' ? goodWindow + 50 : goodWindow
  const timed = eligible
    .map((note) => ({ note, abs: Math.abs(elapsed - note.hitTime) }))
    .filter((row) => row.abs <= windowMs)
    .sort((a, b) => a.abs - b.abs)
  if (timed[0]) return timed[0].note

  const visual = eligible
    .map((note) => ({ note, p: visibleProgress(note, elapsed) }))
    .filter((row) => row.p >= 0.62 && row.p <= 1.28)
    .sort((a, b) => Math.abs(1 - a.p) - Math.abs(1 - b.p))
  return visual[0]?.note ?? null
}
