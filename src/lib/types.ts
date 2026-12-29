export type Limb = 'fist' | 'foot'
export type Difficulty = 'easy' | 'normal' | 'hard'
export type Gender = 'male' | 'female'
export type Belt = 'white' | 'yellow' | 'orange' | 'green' | 'blue' | 'brown' | 'black'
export type Judgement = 'perfect' | 'good' | 'miss'
export type Grade = 'S' | 'A' | 'B' | 'C' | 'D'

export type Note = {
  id: number
  limb: Limb
  hitTime: number
  travelMs: number
  fake: boolean
}

export type Settings = {
  gender: Gender
  belt: Belt
  difficulty: Difficulty
  displayName: string
  memberId: string | null
}

export type GameResult = {
  settings: Settings
  score: number
  raw: number
  multiplier: number
  comboBonus: number
  perfect: number
  good: number
  miss: number
  maxCombo: number
  noteCount: number
  fakeDodged: number
  fakeHit: number
  grade: Grade
  isGuest: boolean
  memberId: string | null
}

export type BoardEntry = {
  id: string
  name: string
  score: number
  difficulty: Difficulty
  belt: Belt
  gender: Gender
  isGuest: boolean
  /** Stub: bind to 道場錄 member when a shared session exists. */
  memberId: string | null
  createdAt: number
  perfect: number
  good: number
  miss: number
  maxCombo: number
  grade: Grade
  weekKey?: string
}

export const DOJO_URL = '/dojo/'
export const KATA_FLOW_URL = 'https://kata-flow.ogkk-hk.org'

export const DIFFICULTY_LABEL: Record<Difficulty, string> = {
  easy: '簡單',
  normal: '普通',
  hard: '困難',
}

export const GENDER_LABEL: Record<Gender, string> = {
  male: '男',
  female: '女',
}

export const BELT_LABEL: Record<Belt, string> = {
  white: '白',
  yellow: '黃',
  orange: '橙',
  green: '綠',
  blue: '藍',
  brown: '啡',
  black: '黑',
}

export const BELT_COLOR: Record<Belt, string> = {
  white: '#F5F1E8',
  yellow: '#F0C94A',
  orange: '#E07A28',
  green: '#2E8B57',
  blue: '#2A6FBB',
  brown: '#6B4226',
  black: '#1A1A1A',
}

export const MULTIPLIER: Record<Difficulty, number> = {
  easy: 1,
  normal: 1.2,
  hard: 1.5,
}

export const WINDOWS: Record<Difficulty, { perfect: number; good: number }> = {
  easy: { perfect: 160, good: 340 },
  normal: { perfect: 120, good: 260 },
  hard: { perfect: 95, good: 200 },
}

export const PLAY_MS = 30_000

export const DEFAULT_SETTINGS: Settings = {
  gender: 'male',
  belt: 'white',
  difficulty: 'normal',
  displayName: '',
  memberId: null,
}

/** Approved 1080×1920 gate hot zones, used as percentages of the stage. */
export const GATE_ART = {
  width: 1080,
  height: 1920,
  left: { x: 0, y: 525, w: 540, h: 1028 },
  right: { x: 540, y: 525, w: 540, h: 1028 },
}
