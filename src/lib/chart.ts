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

export const BPM: Record<Difficulty, number> = {
  easy: 96,
  normal: 114,
  hard: 128,
}

export function beatMsFor(difficulty: Difficulty): number {
  return 60_000 / BPM[difficulty]
}

const TRAVEL: Record<Difficulty, number> = {
  easy: 1320,
  normal: 980,
  hard: 820,
}

const HARD_TRAVELS = [740, 880, 1020, 780, 960, 820, 1100]

// Musical karate combo patterns (1 = fist, 2 = foot, 0 = rest)
const EASY_PATTERNS: Limb[][] = [
  ['fist', 'fist'],
  ['foot', 'foot'],
  ['fist', 'foot'],
  ['foot', 'fist'],
]

const NORMAL_PATTERNS: Limb[][] = [
  ['fist', 'foot', 'fist'],
  ['fist', 'fist', 'foot'],
  ['foot', 'foot', 'fist'],
  ['fist', 'foot', 'fist', 'foot'],
]

const HARD_PATTERNS: Limb[][] = [
  ['fist', 'fist', 'foot'],
  ['foot', 'fist', 'foot'],
  ['fist', 'foot', 'fist', 'foot'],
  ['fist', 'fist', 'foot', 'foot'],
  ['foot', 'foot', 'fist', 'foot'],
]

/**
 * Build a musical 30-second chart quantized to the difficulty's taiko BPM.
 * Fist notes approach from the left; foot notes from the right.
 * Final 10 seconds ("終盤衝刺") step up energy with tighter rests.
 */
export function generateChart(difficulty: Difficulty, seed = Date.now()): Note[] {
  const rand = mulberry32(seed)
  const beatMs = beatMsFor(difficulty)
  const notes: Note[] = []
  let id = 0
  let cursor = difficulty === 'easy' ? beatMs * 3 : beatMs * 3
  const end = 28_600

  const patterns =
    difficulty === 'easy' ? EASY_PATTERNS : difficulty === 'normal' ? NORMAL_PATTERNS : HARD_PATTERNS

  while (cursor < end) {
    const sprint = cursor >= 20_000
    const pattern = patterns[Math.floor(rand() * patterns.length)]!

    for (let i = 0; i < pattern.length && cursor < end; i++) {
      const limb = pattern[i]!
      let travel = TRAVEL[difficulty]
      if (difficulty === 'hard') {
        travel = HARD_TRAVELS[id % HARD_TRAVELS.length]!
        if (sprint) travel = Math.max(660, travel - 80)
      } else if (difficulty === 'normal' && sprint) {
        travel = 870
      }

      // Hard mode feints: well-spaced so they feel clever, never unfair.
      const prevFake = notes[notes.length - 1]?.fake ?? false
      const fake =
        difficulty === 'hard' &&
        !prevFake &&
        id > 3 &&
        cursor < end - 1800 &&
        rand() < (sprint ? 0.2 : 0.16)

      notes.push({
        id: id++,
        limb,
        hitTime: Math.round(cursor),
        travelMs: travel,
        fake,
      })

      // Step to next beat inside combo
      const stepBeats =
        difficulty === 'easy'
          ? 2
          : difficulty === 'normal'
            ? sprint && i === 0
              ? 1
              : rand() < 0.65
                ? 1
                : 2
            : sprint
              ? 1
              : i === pattern.length - 1
                ? 1.5
                : 1
      cursor += stepBeats * beatMs
    }

    // Small breath between karate phrases
    const restBeats =
      difficulty === 'easy'
        ? sprint
          ? 1
          : 2
        : difficulty === 'normal'
          ? sprint
            ? 1
            : 1.5
          : sprint
            ? 0.5
            : 1
    cursor += restBeats * beatMs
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
    .sort((a, b) => {
      // Prioritize real notes over fake notes only if nearly tied in timing
      if (Math.abs(a.abs - b.abs) < 40 && a.note.fake !== b.note.fake) {
        return a.note.fake ? 1 : -1
      }
      return a.abs - b.abs
    })
  if (timed[0]) return timed[0].note

  const visual = eligible
    .map((note) => ({ note, p: visibleProgress(note, elapsed) }))
    .filter((row) => row.p >= 0.65 && row.p <= 1.25)
    .sort((a, b) => Math.abs(1 - a.p) - Math.abs(1 - b.p))
  return visual[0]?.note ?? null
}
