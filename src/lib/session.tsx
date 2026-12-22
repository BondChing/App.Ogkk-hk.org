import { createContext, useContext, useMemo, useState, type ReactNode } from 'react'
import { getSrc } from './district'
import { DEFAULT_SETTINGS, type GameResult, type Settings } from './types'

type Session = {
  settings: Settings
  setSettings: (next: Settings | ((prev: Settings) => Settings)) => void
  result: GameResult | null
  setResult: (result: GameResult | null) => void
  playNonce: number
  beginPlay: () => void
}

const SessionContext = createContext<Session | null>(null)

export function SessionProvider({ children }: { children: ReactNode }) {
  const [settings, setSettings] = useState<Settings>(() =>
    // District challenge visitors always start on 普通 (normal).
    getSrc() !== 'direct' ? { ...DEFAULT_SETTINGS, difficulty: 'normal' } : DEFAULT_SETTINGS,
  )
  const [result, setResult] = useState<GameResult | null>(null)
  const [playNonce, setPlayNonce] = useState(0)
  const beginPlay = () => setPlayNonce((n) => n + 1)
  const value = useMemo(
    () => ({ settings, setSettings, result, setResult, playNonce, beginPlay }),
    [settings, result, playNonce],
  )
  return <SessionContext.Provider value={value}>{children}</SessionContext.Provider>
}

export function useSession(): Session {
  const ctx = useContext(SessionContext)
  if (!ctx) throw new Error('useSession must be used within SessionProvider')
  return ctx
}
