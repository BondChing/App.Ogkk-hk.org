import { addDoc, collection } from 'firebase/firestore'
import { getDb } from './member'
import type { Difficulty } from './types'

/** District challenge source tracking (?src=taipo / ?src=tst). */
export type District = 'taipo' | 'tst'
export type SrcValue = District | 'direct'

const VALID: readonly District[] = ['taipo', 'tst']
const STORAGE_KEY = 'eishinkan.src'

function normalise(raw: string | null | undefined): District | null {
  const v = String(raw || '').trim().toLowerCase()
  return (VALID as readonly string[]).includes(v) ? (v as District) : null
}

/** Read `src` from the real query string or from the hash query (#/path?src=...). */
function srcFromUrl(): District | null {
  try {
    const fromSearch = normalise(new URLSearchParams(window.location.search).get('src'))
    if (fromSearch) return fromSearch
    const hash = window.location.hash || ''
    const q = hash.indexOf('?')
    if (q >= 0) return normalise(new URLSearchParams(hash.slice(q + 1)).get('src'))
  } catch {
    /* ignore */
  }
  return null
}

let cached: District | null | undefined

/**
 * Call once at boot. Picks up `src` from the URL (if valid) and persists it in
 * sessionStorage so it survives in-app navigation. Returns the src seen in the URL
 * right now (null if none), so the caller can decide whether to skip the gate.
 */
export function initDistrictSrc(): District | null {
  const fromUrl = srcFromUrl()
  if (fromUrl) {
    try {
      sessionStorage.setItem(STORAGE_KEY, fromUrl)
    } catch {
      /* ignore */
    }
    cached = fromUrl
  }
  return fromUrl
}

/** Current district for this tab session, or 'direct'. */
export function getSrc(): SrcValue {
  if (cached === undefined) {
    let stored: District | null = null
    try {
      stored = normalise(sessionStorage.getItem(STORAGE_KEY))
    } catch {
      /* ignore */
    }
    cached = stored ?? srcFromUrl()
  }
  return cached ?? 'direct'
}

export function weekKey(ts: number): string {
  const d = new Date(ts)
  const onejan = new Date(d.getFullYear(), 0, 1)
  const week = Math.ceil(((d.getTime() - onejan.getTime()) / 86400000 + onejan.getDay() + 1) / 7)
  return `${d.getFullYear()}-W${String(week).padStart(2, '0')}`
}

/**
 * Record one game start in `rhythmPlays`. Fire-and-forget: never throws, never
 * awaited by gameplay, so a failed/blocked write cannot break the game.
 */
export function recordPlay(difficulty: Difficulty): void {
  try {
    const createdAt = Date.now()
    void addDoc(collection(getDb(), 'rhythmPlays'), {
      src: getSrc(),
      difficulty,
      createdAt,
      weekKey: weekKey(createdAt),
    }).catch((err) => console.warn('recordPlay failed', err))
  } catch (err) {
    console.warn('recordPlay failed', err)
  }
}
