import { addDoc, collection, getDocs } from 'firebase/firestore'
import { getSrc, weekKey } from './district'
import { displayPlayerName, getDb } from './member'
import type { BoardEntry, Difficulty, GameResult } from './types'

const TOP = 5
const COLLECTION = 'rhythmScores'

export type Boards = Record<Difficulty, BoardEntry[]>

function sortBoard(entries: BoardEntry[]): BoardEntry[] {
  return [...entries].sort((a, b) => {
    if (b.score !== a.score) return b.score - a.score
    return a.createdAt - b.createdAt
  })
}

function docToEntry(id: string, data: Record<string, unknown>): BoardEntry | null {
  const difficulty = data.difficulty as Difficulty
  if (!difficulty || !['easy', 'normal', 'hard'].includes(difficulty)) return null
  return {
    id,
    name: displayPlayerName(String(data.name || '')),
    score: Number(data.score) || 0,
    difficulty,
    belt: (data.belt as BoardEntry['belt']) || 'white',
    gender: (data.gender as BoardEntry['gender']) || 'male',
    isGuest: Boolean(data.isGuest),
    memberId: data.memberId ? String(data.memberId) : null,
    createdAt: Number(data.createdAt) || Date.now(),
    perfect: Number(data.perfect) || 0,
    good: Number(data.good) || 0,
    miss: Number(data.miss) || 0,
    maxCombo: Number(data.maxCombo) || 0,
    grade: (data.grade as BoardEntry['grade']) || 'D',
    weekKey: data.weekKey ? String(data.weekKey) : undefined,
  }
}

export function emptyBoards(): Boards {
  return { easy: [], normal: [], hard: [] }
}

function buildTopBoards(rows: BoardEntry[]): Boards {
  const boards = emptyBoards()
  for (const difficulty of ['easy', 'normal', 'hard'] as Difficulty[]) {
    boards[difficulty] = sortBoard(rows.filter((row) => row.difficulty === difficulty)).slice(0, TOP)
  }
  return boards
}

/** Load top 5 per difficulty (all-time + current week) from shared Firestore. */
export async function loadBoardsWithWeekly(): Promise<{ boards: Boards; weeklyBoards: Boards; currentWeek: string }> {
  const currentWeek = weekKey(Date.now())
  try {
    const snap = await getDocs(collection(getDb(), COLLECTION))
    const all: BoardEntry[] = []
    snap.forEach((docSnap) => {
      const entry = docToEntry(docSnap.id, docSnap.data() as Record<string, unknown>)
      if (entry) all.push(entry)
    })
    return {
      boards: buildTopBoards(all),
      weeklyBoards: buildTopBoards(all.filter((row) => row.weekKey === currentWeek)),
      currentWeek,
    }
  } catch (err) {
    console.warn('loadBoards failed', err)
    return { boards: emptyBoards(), weeklyBoards: emptyBoards(), currentWeek }
  }
}

/** Load top 5 per difficulty from shared Firestore (client-side filter; no composite index needed). */
export async function loadBoards(): Promise<Boards> {
  const { boards } = await loadBoardsWithWeekly()
  return boards
}

export function resultToEntry(result: GameResult): BoardEntry {
  const createdAt = Date.now()
  return {
    id: `${createdAt}-${Math.random().toString(36).slice(2, 8)}`,
    name: displayPlayerName(result.settings.displayName),
    score: result.score,
    difficulty: result.settings.difficulty,
    belt: result.settings.belt,
    gender: result.settings.gender,
    isGuest: result.isGuest,
    memberId: result.memberId,
    createdAt,
    perfect: result.perfect,
    good: result.good,
    miss: result.miss,
    maxCombo: result.maxCombo,
    grade: result.grade,
    weekKey: weekKey(createdAt),
  }
}

let lastSubmitKey = ''

function fingerprint(result: GameResult): string {
  return [
    result.settings.difficulty,
    result.settings.displayName,
    result.memberId || '',
    result.score,
    result.perfect,
    result.good,
    result.miss,
    result.maxCombo,
  ].join(':')
}

/** Submit to shared Firestore board so every device sees the same top 5. */
export async function submitScore(result: GameResult): Promise<{
  boards: Boards
  weeklyBoards: Boards
  currentWeek: string
  entry: BoardEntry
  rank: number | null
  madeTop5: boolean
  weeklyRank: number | null
  madeWeeklyTop5: boolean
}> {
  const entry = resultToEntry(result)
  const key = fingerprint(result)

  if (lastSubmitKey !== key) {
    lastSubmitKey = key
    try {
      const ref = await addDoc(collection(getDb(), COLLECTION), {
        name: entry.name,
        score: entry.score,
        difficulty: entry.difficulty,
        belt: entry.belt,
        gender: entry.gender,
        isGuest: entry.isGuest,
        memberId: entry.memberId,
        createdAt: entry.createdAt,
        perfect: entry.perfect,
        good: entry.good,
        miss: entry.miss,
        maxCombo: entry.maxCombo,
        grade: entry.grade,
        weekKey: entry.weekKey ?? weekKey(entry.createdAt),
        src: getSrc(),
      })
      entry.id = ref.id
    } catch (err) {
      console.warn('submitScore write failed', err)
      throw err
    }
  }

  const { boards, weeklyBoards, currentWeek } = await loadBoardsWithWeekly()
  const matchIdx = (ranked: BoardEntry[]) => {
    let idx = ranked.findIndex((row) => row.id === entry.id)
    if (idx < 0) {
      idx = ranked.findIndex(
        (row) =>
          row.name === entry.name &&
          row.score === entry.score &&
          Math.abs(row.createdAt - entry.createdAt) < 120_000,
      )
    }
    return idx
  }

  const ranked = boards[result.settings.difficulty]
  const rankIdx = matchIdx(ranked)
  const madeTop5 = rankIdx >= 0

  const weeklyRanked = weeklyBoards[result.settings.difficulty]
  const weeklyIdx = matchIdx(weeklyRanked)
  const madeWeeklyTop5 = weeklyIdx >= 0

  return {
    boards,
    weeklyBoards,
    currentWeek,
    entry: madeTop5 ? ranked[rankIdx]! : madeWeeklyTop5 ? weeklyRanked[weeklyIdx]! : entry,
    rank: madeTop5 ? rankIdx + 1 : null,
    madeTop5,
    weeklyRank: madeWeeklyTop5 ? weeklyIdx + 1 : null,
    madeWeeklyTop5,
  }
}
