import type { Difficulty, GameResult, Grade, Judgement, Settings } from './types'
import { MULTIPLIER, WINDOWS } from './types'
import { displayPlayerName, getBoundMemberId, isGuestPlayer } from './member'

export function judgeTiming(deltaMs: number, difficulty: Difficulty): Judgement {
  const abs = Math.abs(deltaMs)
  const { perfect, good } = WINDOWS[difficulty]
  if (abs <= perfect) return 'perfect'
  if (abs <= good) return 'good'
  return 'miss'
}

/** Combo bonus added on each successful hit after the first. */
export function comboBonusFor(comboAfterHit: number): number {
  return comboAfterHit >= 2 ? (comboAfterHit - 1) * 5 : 0
}

export function computeScore(perfect: number, good: number, comboBonus: number, difficulty: Difficulty) {
  const raw = perfect * 100 + good * 50 + comboBonus
  const multiplier = MULTIPLIER[difficulty]
  return {
    raw,
    multiplier,
    score: Math.round(raw * multiplier),
  }
}

export function gradeFrom(perfect: number, good: number, miss: number): Grade {
  const total = perfect + good + miss
  if (total === 0) return 'D'
  const accuracy = (perfect + good) / total
  const perfectRate = perfect / total
  if (accuracy >= 0.95 && perfectRate >= 0.7 && miss <= 1) return 'S'
  if (accuracy >= 0.85) return 'A'
  if (accuracy >= 0.7) return 'B'
  if (accuracy >= 0.5) return 'C'
  return 'D'
}

export function buildResult(args: {
  settings: Settings
  perfect: number
  good: number
  miss: number
  maxCombo: number
  comboBonus: number
  noteCount: number
  fakeDodged: number
  fakeHit: number
}): GameResult {
  const { raw, multiplier, score } = computeScore(
    args.perfect,
    args.good,
    args.comboBonus,
    args.settings.difficulty,
  )
  const memberId = getBoundMemberId()
  const name = displayPlayerName(args.settings.displayName)
  return {
    settings: { ...args.settings, displayName: name },
    score,
    raw,
    multiplier,
    comboBonus: args.comboBonus,
    perfect: args.perfect,
    good: args.good,
    miss: args.miss,
    maxCombo: args.maxCombo,
    noteCount: args.noteCount,
    fakeDodged: args.fakeDodged,
    fakeHit: args.fakeHit,
    grade: gradeFrom(args.perfect, args.good, args.miss),
    isGuest: isGuestPlayer(args.settings.displayName, memberId),
    memberId,
  }
}
