import { useCallback, useEffect, useRef, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { NoteGlyph } from '../components/NoteGlyph'
import { PortraitShell } from '../components/PortraitShell'
import { generateChart, pickNoteToHit, visibleProgress } from '../lib/chart'
import {
  sfxCountdown,
  sfxEnd,
  sfxFake,
  sfxGo,
  sfxGood,
  sfxMiss,
  sfxPerfect,
  unlockAudio,
} from '../lib/audio'
import { buildResult, comboBonusFor, judgeTiming } from '../lib/score'
import { recordPlay } from '../lib/district'
import { useSession } from '../lib/session'
import { DIFFICULTY_LABEL, PLAY_MS, WINDOWS, type Judgement, type Limb, type Note } from '../lib/types'

type Phase = 'countdown' | 'playing' | 'drain'
type Flash = { id: number; text: string; tone: Judgement | 'fake' | 'go' }

type LiveNote = Note & { resolved: boolean }

export function PlayScreen() {
  const navigate = useNavigate()
  const { settings, setResult } = useSession()
  const [phase, setPhase] = useState<Phase>('countdown')
  const [count, setCount] = useState(3)
  const [now, setNow] = useState(0)
  const [combo, setCombo] = useState(0)
  const [score, setScore] = useState(0)
  const [flashes, setFlashes] = useState<Flash[]>([])
  const [notes, setNotes] = useState<LiveNote[]>([])
  const [ringPulse, setRingPulse] = useState(0)

  const notesRef = useRef<LiveNote[]>([])
  const startRef = useRef(0)
  const rafRef = useRef(0)
  const finishedRef = useRef(false)
  const lastHitAtRef = useRef(0)
  const phaseRef = useRef<Phase>(phase)
  phaseRef.current = phase
  const statsRef = useRef({
    perfect: 0,
    good: 0,
    miss: 0,
    combo: 0,
    maxCombo: 0,
    comboBonus: 0,
    fakeDodged: 0,
    fakeHit: 0,
  })
  const flashId = useRef(0)
  const playRecordedRef = useRef(false)

  const easy = settings.difficulty === 'easy'
  const windowMs = WINDOWS[settings.difficulty]

  const pushFlash = useCallback((text: string, tone: Flash['tone']) => {
    const id = ++flashId.current
    setFlashes((prev) => [...prev.slice(-3), { id, text, tone }])
    window.setTimeout(() => {
      setFlashes((prev) => prev.filter((item) => item.id !== id))
    }, 640)
  }, [])

  const finish = useCallback(() => {
    if (finishedRef.current) return
    finishedRef.current = true
    sfxEnd()
    const stats = statsRef.current
    const realNotes = notesRef.current.filter((n) => !n.fake)
    const result = buildResult({
      settings,
      perfect: stats.perfect,
      good: stats.good,
      miss: stats.miss,
      maxCombo: stats.maxCombo,
      comboBonus: stats.comboBonus,
      noteCount: realNotes.length,
      fakeDodged: stats.fakeDodged,
      fakeHit: stats.fakeHit,
    })
    setResult(result)
    navigate('/drill/result', { replace: true })
  }, [navigate, setResult, settings])

  const missNote = useCallback(
    (note: LiveNote, reason: 'late' | 'fake') => {
      note.resolved = true
      const stats = statsRef.current
      stats.combo = 0
      setCombo(0)
      if (note.fake) {
        stats.fakeHit += 1
        stats.miss += 1
        sfxFake()
        pushFlash('假動作', 'fake')
      } else {
        stats.miss += 1
        sfxMiss()
        pushFlash(reason === 'late' ? '失誤' : '失誤', 'miss')
      }
    },
    [pushFlash],
  )

  const bumpNotes = useCallback(() => {
    setNotes(notesRef.current.map((note) => ({ ...note })))
  }, [])

  const hit = useCallback(
    (limb: Limb | 'any') => {
      const now = performance.now()
      if (now - lastHitAtRef.current < 45) return
      lastHitAtRef.current = now
      void unlockAudio()
      setRingPulse((n) => n + 1)
      if (phaseRef.current !== 'playing') return
      const elapsed = performance.now() - startRef.current
      const note = pickNoteToHit(notesRef.current, elapsed, limb, windowMs.good)
      if (!note) return

      if (note.fake) {
        missNote(note, 'fake')
        bumpNotes()
        return
      }

      note.resolved = true
      const judgement = judgeTiming(elapsed - note.hitTime, settings.difficulty)
      const stats = statsRef.current
      if (judgement === 'miss') {
        missNote(note, 'late')
        bumpNotes()
        return
      }

      stats.combo += 1
      stats.maxCombo = Math.max(stats.maxCombo, stats.combo)
      stats.comboBonus += comboBonusFor(stats.combo)
      if (judgement === 'perfect') {
        stats.perfect += 1
        sfxPerfect()
        pushFlash('完美', 'perfect')
      } else {
        stats.good += 1
        sfxGood()
        pushFlash('好', 'good')
      }
      setCombo(stats.combo)
      const raw = stats.perfect * 100 + stats.good * 50 + stats.comboBonus
      setScore(Math.round(raw * (settings.difficulty === 'easy' ? 1 : settings.difficulty === 'normal' ? 1.2 : 1.5)))
      bumpNotes()
    },
    [bumpNotes, missNote, pushFlash, settings.difficulty, windowMs.good],
  )

  useEffect(() => {
    const chart = generateChart(settings.difficulty).map((note) => ({ ...note, resolved: false }))
    notesRef.current = chart
    setNotes(chart)
    void unlockAudio()
  }, [settings.difficulty])

  useEffect(() => {
    if (phase !== 'countdown') return
    if (count === 0) {
      sfxGo()
      pushFlash('開始', 'go')
      startRef.current = performance.now()
      setPhase('playing')
      if (!playRecordedRef.current) {
        playRecordedRef.current = true
        recordPlay(settings.difficulty)
      }
      return
    }
    sfxCountdown()
    const timer = window.setTimeout(() => setCount((c) => c - 1), 800)
    return () => window.clearTimeout(timer)
  }, [count, phase, pushFlash, settings.difficulty])

  const inCountdown = phase === 'countdown'
  useEffect(() => {
    if (inCountdown) return
    const good = windowMs.good
    let alive = true

    const loop = () => {
      if (!alive) return
      const elapsed = performance.now() - startRef.current
      setNow(elapsed)

      let changed = false
      for (const note of notesRef.current) {
        if (note.resolved) continue
        if (elapsed > note.hitTime + good) {
          if (note.fake) {
            note.resolved = true
            statsRef.current.fakeDodged += 1
          } else {
            missNote(note, 'late')
          }
          changed = true
        }
      }
      if (changed) setNotes(notesRef.current.map((note) => ({ ...note })))

      if (phaseRef.current === 'playing' && elapsed >= PLAY_MS) {
        setPhase('drain')
      }

      const draining = phaseRef.current === 'drain'
      const drainDone =
        draining &&
        notesRef.current.every((note) => note.resolved || elapsed > note.hitTime + good + 80)

      if (drainDone || (draining && elapsed >= PLAY_MS + 1400)) {
        finish()
        return
      }

      rafRef.current = requestAnimationFrame(loop)
    }

    rafRef.current = requestAnimationFrame(loop)
    return () => {
      alive = false
      cancelAnimationFrame(rafRef.current)
    }
  }, [inCountdown, finish, missNote, windowMs.good])

  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if (event.repeat) return
      if (easy && (event.code === 'Space' || event.key === ' ')) {
        event.preventDefault()
        hit('any')
        return
      }
      if (event.key === 'ArrowLeft' || event.key === 'a' || event.key === 'A' || event.key === 'f' || event.key === 'F') {
        hit(easy ? 'any' : 'fist')
      }
      if (event.key === 'ArrowRight' || event.key === 'd' || event.key === 'D' || event.key === 'j' || event.key === 'J') {
        hit(easy ? 'any' : 'foot')
      }
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [easy, hit])

  const remain = Math.max(0, (PLAY_MS - now) / 1000)
  const visible = notes.filter((note) => {
    if (note.resolved) return false
    const p = visibleProgress(note, now)
    return p > 0 && p < 1.18
  })

  return (
    <PortraitShell>
      <div className="flex h-full flex-col bg-[linear-gradient(180deg,#FBF6EC_0%,#F0E6CC_45%,#E7D8B4_100%)]">
        <header className="flex items-start justify-between px-4 pt-[max(0.75rem,env(safe-area-inset-top))]">
          <div>
            <p className="font-serif text-xs tracking-[0.25em] text-gold">30秒小修煉</p>
            <p className="text-xs text-ink/55">{DIFFICULTY_LABEL[settings.difficulty]}</p>
          </div>
          <div className="text-center">
            <p className="font-serif text-4xl font-semibold tabular-nums text-ink">
              {phase === 'countdown' ? '30.0' : remain.toFixed(1)}
            </p>
            <p className="text-[11px] tracking-widest text-ink/45">秒</p>
          </div>
          <div className="text-right">
            <p className="font-serif text-2xl tabular-nums text-navy">{score}</p>
            <p className="text-[11px] text-ink/45">分數</p>
          </div>
        </header>

        <div className="relative mx-4 mt-2 flex h-10 items-center justify-center">
          <div className="rounded-full bg-ink/80 px-4 py-1 text-sm font-semibold text-gold">
            {combo > 1 ? `連擊 ${combo}` : '連擊 —'}
          </div>
        </div>

        <div
          className="relative min-h-0 flex-1 touch-none"
          onPointerDown={easy ? () => hit('any') : undefined}
        >
          <div className="absolute left-0 right-1/2 top-[46%] z-0 h-1 -translate-y-1/2 bg-gradient-to-r from-gold/0 via-gold/35 to-gold/70" />
          <div className="absolute left-1/2 right-0 top-[46%] z-0 h-1 -translate-y-1/2 bg-gradient-to-l from-navy/0 via-navy/25 to-navy/55" />
          <div
            key={ringPulse}
            className={`absolute left-1/2 top-[46%] z-10 h-28 w-28 -translate-x-1/2 -translate-y-1/2 rounded-full border-[6px] border-gold/80 bg-white/30 hit-ring ${
              ringPulse > 0 ? 'scale-105 bg-gold/25' : ''
            }`}
          />
          <div className="absolute left-1/2 top-[46%] z-0 h-20 w-20 -translate-x-1/2 -translate-y-1/2 rounded-full bg-gold/15" />

          {visible.map((note) => {
            const p = Math.min(1.15, visibleProgress(note, now))
            const fromLeft = note.limb === 'fist'
            const x = fromLeft ? -18 + p * 68 : 118 - p * 68
            const scale = 0.72 + Math.min(1, p) * 0.28
            return (
              <div
                key={note.id}
                className="absolute top-[46%] z-20 -translate-x-1/2 -translate-y-1/2"
                style={{ left: `${x}%`, transform: `translate(-50%, -50%) scale(${scale})` }}
              >
                <NoteGlyph limb={note.limb} fake={note.fake} size={76} />
              </div>
            )
          })}

          {flashes.map((flash) => (
            <div
              key={flash.id}
              className={`judge-pop absolute left-1/2 top-[38%] z-30 font-serif text-3xl font-bold ${
                flash.tone === 'perfect'
                  ? 'text-gold'
                  : flash.tone === 'good'
                    ? 'text-navy'
                    : flash.tone === 'fake'
                      ? 'text-red-700'
                      : flash.tone === 'go'
                        ? 'text-ink'
                        : 'text-ink/50'
              }`}
            >
              {flash.text}
            </div>
          ))}

          {phase === 'countdown' && (
            <div className="absolute inset-0 z-40 flex items-center justify-center bg-cream/40">
              <p className="font-serif text-8xl font-semibold text-ink">{count === 0 ? '始' : count}</p>
            </div>
          )}
        </div>

        <div className="grid grid-cols-2 gap-3 px-4 pb-[max(1rem,env(safe-area-inset-bottom))] pt-2">
          {easy ? (
            <button
              type="button"
              className="col-span-2 min-h-24 touch-manipulation select-none rounded-3xl bg-gold text-2xl font-bold text-ink shadow-md active:scale-[0.98]"
              onPointerDown={(event) => {
                event.preventDefault()
                event.stopPropagation()
                hit('any')
              }}
            >
              拍擊
            </button>
          ) : (
            <>
              <button
                type="button"
                className="min-h-24 touch-manipulation select-none rounded-3xl bg-gold text-2xl font-bold text-ink shadow-md active:scale-[0.98]"
                onPointerDown={(event) => {
                  event.preventDefault()
                  event.stopPropagation()
                  hit('fist')
                }}
              >
                拳
              </button>
              <button
                type="button"
                className="min-h-28 touch-manipulation select-none rounded-3xl bg-navy text-2xl font-bold text-cream shadow-lg ring-2 ring-gold/40 active:scale-[0.97]"
                onPointerDown={(event) => {
                  event.preventDefault()
                  event.stopPropagation()
                  hit('foot')
                }}
              >
                腳
              </button>
            </>
          )}
        </div>
      </div>
    </PortraitShell>
  )
}
