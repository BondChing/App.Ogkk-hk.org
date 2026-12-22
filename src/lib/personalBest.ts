import type { Difficulty } from './types'

const BEST_PREFIX = 'eishinkan.best.'
const STREAK_KEY = 'eishinkan.streak'
const LAST_DAY_KEY = 'eishinkan.lastPlayedDay'

function todayKey(d = new Date()): string {
  const y = d.getFullYear()
  const m = String(d.getMonth() + 1).padStart(2, '0')
  const day = String(d.getDate()).padStart(2, '0')
  return `${y}-${m}-${day}`
}

function yesterdayKey(): string {
  const d = new Date()
  d.setDate(d.getDate() - 1)
  return todayKey(d)
}

export function getBestScore(difficulty: Difficulty): number {
  try {
    const raw = localStorage.getItem(`${BEST_PREFIX}${difficulty}`)
    const val = raw ? Number(raw) : 0
    return Number.isFinite(val) && val > 0 ? Math.round(val) : 0
  } catch {
    return 0
  }
}

export function getStreak(): number {
  try {
    const last = localStorage.getItem(LAST_DAY_KEY)
    if (last !== todayKey() && last !== yesterdayKey()) return 0
    const val = Number(localStorage.getItem(STREAK_KEY) || 0)
    return Number.isFinite(val) && val > 0 ? Math.round(val) : 0
  } catch {
    return 0
  }
}

export function recordPersonalResult(
  difficulty: Difficulty,
  score: number,
): { prevBest: number; isNewRecord: boolean; streak: number } {
  const prevBest = getBestScore(difficulty)
  const isNewRecord = score > prevBest && score > 0
  if (isNewRecord) {
    try {
      localStorage.setItem(`${BEST_PREFIX}${difficulty}`, String(Math.round(score)))
    } catch {
      /* ignore */
    }
  }

  let streak = 1
  try {
    const today = todayKey()
    const last = localStorage.getItem(LAST_DAY_KEY)
    const prev = Number(localStorage.getItem(STREAK_KEY) || 0)
    if (last === today) {
      streak = Math.max(1, prev)
    } else if (last === yesterdayKey()) {
      streak = Math.max(1, prev) + 1
    }
    localStorage.setItem(LAST_DAY_KEY, today)
    localStorage.setItem(STREAK_KEY, String(streak))
  } catch {
    /* ignore */
  }

  return { prevBest, isNewRecord, streak }
}
