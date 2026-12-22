import { useCallback, useEffect, useRef, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { KaratekaAvatar, type KaratekaPose } from '../components/KaratekaAvatar'
import { NoteGlyph } from '../components/NoteGlyph'
import { PortraitShell } from '../components/PortraitShell'
import {
  haptic,
  isMuted,
  setMuted,
  sfxBeat,
  sfxCountdown,
  sfxDodge,
  sfxEnd,
  sfxFake,
  sfxFever,
  sfxGo,
  sfxGood,
  sfxMiss,
  sfxPerfect,
  sfxSprint,
  unlockAudio,
} from '../lib/audio'
import { beatMsFor, generateChart, pickNoteToHit, visibleProgress } from '../lib/chart'
import { recordPlay } from '../lib/district'
import { buildResult, comboBonusFor, judgeTiming } from '../lib/score'
import { useSession } from '../lib/session'
import { DIFFICULTY_LABEL, PLAY_MS, WINDOWS, type Judgement, type Limb, type Note } from '../lib/types'

type Phase = 'countdown' | 'playing' | 'drain'
type FlashTone = Judgement | 'fake' | 'dodge' | 'go'
type Flash = { id: number; text: string; tone: FlashTone; sub?: string }
type Burst = { id: number; tone: 'perfect' | 'good' | 'dodge' }
type Banner = { id: number; text: string; tone: 'fever' | 'sprint' }

type LiveNote = Note & { resolved: boolean }

const FEVER_COMBO = 8
const SPARK_ANGLES = [0, 45, 90, 135, 180, 225, 270, 315]

export function PlayScreen() {
  const navigate = useNavigate()
  const { settings, setResult } = useSession()
  const [phase, setPhase] = useState<Phase>('countdown')
  const [count, setCount] = useState(3)
  const [now, setNow] = useState(0)
  const [combo, setCombo] = useState(0)
  const [score, setScore] = useState(0)
  const [accuracy, setAccuracy] = useState<number | null>(null)
  const [flashes, setFlashes] = useState<Flash[]>([])
  const [bursts, setBursts] = useState<Burst[]>([])
  const [banner, setBanner] = useState<Banner | null>(null)
  const [notes, setNotes] = useState<LiveNote[]>([])
  const [ringPulse, setRingPulse] = useState(0)
  const [beatPulse, setBeatPulse] = useState(0)
  const [shakeKey, setShakeKey] = useState(0)
  const [pose, setPose] = useState<KaratekaPose>('idle')
  const [muted, setMutedState] = useState(() => isMuted())
  const [activePad, setActivePad] = useState<Limb | 'any' | null>(null)

  const notesRef = useRef<LiveNote[]>([])
  const startRef = useRef(0)
  const rafRef = useRef(0)
  const finishedRef = useRef(false)
  const lastHitAtRef = useRef(0)
  const lastBeatRef = useRef(-1)
  const sprintAnnouncedRef = useRef(false)
  const poseTimerRef = useRef<number | null>(null)
  const padTimerRef = useRef<number | null>(null)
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
  const fxId = useRef(0)
  const playRecordedRef = useRef(false)

  const easy = settings.difficulty === 'easy'
  const windowMs = WINDOWS[settings.difficulty]
  const fever = combo >= FEVER_COMBO
  const remain = Math.max(0, (PLAY_MS - now) / 1000)
  const inSprint = phase !== 'countdown' && remain <= 10 && remain > 0

  const showPose = useCallback((next: KaratekaPose, ms = 210) => {
    setPose(next)
    if (poseTimerRef.current !== null) window.clearTimeout(poseTimerRef.current)
    poseTimerRef.current = window.setTimeout(() => setPose('idle'), ms)
  }, [])

  const pushFlash = useCallback((text: string, tone: FlashTone, sub?: string) => {
    const id = ++fxId.current
    setFlashes((prev) => [...prev.slice(-2), { id, text, tone, sub }])
    window.setTimeout(() => {
      setFlashes((prev) => prev.filter((item) => item.id !== id))
    }, 660)
  }, [])

  const pushBurst = useCallback((tone: Burst['tone']) => {
    const id = ++fxId.current
    setBursts((prev) => [...prev.slice(-3), { id, tone }])
    window.setTimeout(() => {
      setBursts((prev) => prev.filter((item) => item.id !== id))
    }, 450)
  }, [])

  const showBanner = useCallback((text: string, tone: Banner['tone']) => {
    const id = ++fxId.current
    setBanner({ id, text, tone })
    window.setTimeout(() => {
      setBanner((prev) => (prev?.id === id ? null : prev))
    }, 1200)
  }, [])

  const updateAccuracy = useCallback(() => {
    const { perfect, good, miss } = statsRef.current
    const total = perfect + good + miss
    if (total === 0) return
    setAccuracy(Math.round(((perfect + good) / total) * 100))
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
    (note: LiveNote) => {
      note.resolved = true
      const stats = statsRef.current
      stats.combo = 0
      setCombo(0)
      setShakeKey((k) => k + 1)
      showPose('miss', 320)
      if (note.fake) {
        stats.fakeHit += 1
        stats.miss += 1
        sfxFake()
        haptic([30, 30, 30])
        pushFlash('中假動作！', 'fake')
      } else {
        stats.miss += 1
        sfxMiss()
        haptic(35)
        pushFlash('失誤', 'miss')
      }
      updateAccuracy()
    },
    [pushFlash, showPose, updateAccuracy],
  )

  const bumpNotes = useCallback(() => {
    setNotes(notesRef.current.map((note) => ({ ...note })))
  }, [])

  const hit = useCallback(
    (limb: Limb | 'any') => {
      const tNow = performance.now()
      if (tNow - lastHitAtRef.current < 38) return
      lastHitAtRef.current = tNow
      void unlockAudio()
      setRingPulse((n) => n + 1)
      setActivePad(limb)
      if (padTimerRef.current !== null) window.clearTimeout(padTimerRef.current)
      padTimerRef.current = window.setTimeout(() => setActivePad(null), 130)

      if (phaseRef.current !== 'playing') return
      const elapsed = performance.now() - startRef.current
      const note = pickNoteToHit(notesRef.current, elapsed, limb, windowMs.good)
      if (!note) {
        // Still animate karateka so tapping feels super alive!
        if (limb === 'fist' || limb === 'foot') showPose(limb, 140)
        else showPose('fist', 140)
        return
      }

      if (note.fake) {
        missNote(note)
        bumpNotes()
        return
      }

      note.resolved = true
      const judgement = judgeTiming(elapsed - note.hitTime, settings.difficulty)
      const stats = statsRef.current
      if (judgement === 'miss') {
        missNote(note)
        bumpNotes()
        return
      }

      const prevCombo = stats.combo
      stats.combo += 1
      stats.maxCombo = Math.max(stats.maxCombo, stats.combo)
      const bonus = comboBonusFor(stats.combo)
      stats.comboBonus += bonus
      showPose(note.limb, 220)

      if (judgement === 'perfect') {
        stats.perfect += 1
        sfxPerfect(note.limb, stats.combo)
        haptic(14)
        pushBurst('perfect')
        pushFlash('完美！', 'perfect', stats.combo >= 2 ? `+${100 + bonus}` : '+100')
      } else {
        stats.good += 1
        sfxGood(note.limb)
        haptic(8)
        pushBurst('good')
        pushFlash('好！', 'good', bonus > 0 ? `+${50 + bonus}` : '+50')
      }

      if (prevCombo < FEVER_COMBO && stats.combo >= FEVER_COMBO) {
        sfxFever()
        haptic([20, 40, 25])
        showBanner('氣合狀態！', 'fever')
      }

      setCombo(stats.combo)
      const raw = stats.perfect * 100 + stats.good * 50 + stats.comboBonus
      setScore(Math.round(raw * (settings.difficulty === 'easy' ? 1 : settings.difficulty === 'normal' ? 1.2 : 1.5)))
      updateAccuracy()
      bumpNotes()
    },
    [bumpNotes, missNote, pushBurst, pushFlash, settings.difficulty, showBanner, showPose, updateAccuracy, windowMs.good],
  )

  useEffect(() => {
    const chart = generateChart(settings.difficulty).map((note) => ({ ...note, resolved: false }))
    notesRef.current = chart
    setNotes(chart)
    void unlockAudio()
    return () => {
      if (poseTimerRef.current !== null) window.clearTimeout(poseTimerRef.current)
      if (padTimerRef.current !== null) window.clearTimeout(padTimerRef.current)
    }
  }, [settings.difficulty])

  useEffect(() => {
    if (phase !== 'countdown') return
    if (count === 0) {
      sfxGo()
      pushFlash('始！', 'go')
      startRef.current = performance.now()
      lastBeatRef.current = -1
      setPhase('playing')
      if (!playRecordedRef.current) {
        playRecordedRef.current = true
        recordPlay(settings.difficulty)
      }
      return
    }
    sfxCountdown()
    const timer = window.setTimeout(() => setCount((c) => c - 1), 750)
    return () => window.clearTimeout(timer)
  }, [count, phase, pushFlash, settings.difficulty])

  const inCountdown = phase === 'countdown'
  useEffect(() => {
    if (inCountdown) return
    const good = windowMs.good
    const beatMs = beatMsFor(settings.difficulty)
    let alive = true

    const loop = () => {
      if (!alive) return
      const elapsed = performance.now() - startRef.current
      setNow(elapsed)

      // Taiko drum beat engine synced cleanly to elapsed time
      if (elapsed >= 0 && elapsed < PLAY_MS + 400) {
        const beatIdx = Math.floor(elapsed / beatMs)
        if (beatIdx > lastBeatRef.current) {
          lastBeatRef.current = beatIdx
          const sprintNow = elapsed >= PLAY_MS - 10_000
          sfxBeat(beatIdx % 2 === 0, sprintNow)
          setBeatPulse((p) => p + 1)
        }
      }

      // Final 10 seconds Sprint cue
      if (!sprintAnnouncedRef.current && elapsed >= PLAY_MS - 10_000 && phaseRef.current === 'playing') {
        sprintAnnouncedRef.current = true
        sfxSprint()
        haptic([25, 35, 25])
        showBanner('終盤衝刺！', 'sprint')
      }

      let changed = false
      for (const note of notesRef.current) {
        if (note.resolved) continue
        if (elapsed > note.hitTime + good) {
          if (note.fake) {
            note.resolved = true
            statsRef.current.fakeDodged += 1
            sfxDodge()
            pushBurst('dodge')
            pushFlash('閃！', 'dodge', '避開假動作')
          } else {
            missNote(note)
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
  }, [inCountdown, finish, missNote, pushBurst, pushFlash, settings.difficulty, showBanner, windowMs.good])

  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if (event.repeat) return
      if (event.key === 'Escape') {
        navigate('/drill')
        return
      }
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
  }, [easy, hit, navigate])

  const toggleMute = () => {
    const next = !muted
    setMuted(next)
    setMutedState(next)
    if (!next) void unlockAudio()
  }

  const progressPct = phase === 'countdown' ? 0 : Math.min(100, (now / PLAY_MS) * 100)
  const visible = notes.filter((note) => {
    if (note.resolved) return false
    const p = visibleProgress(note, now)
    return p > 0 && p < 1.18
  })

  // Detect if a real note is entering the hit zone to softly highlight its pad
  const fistReady = visible.some((n) => !n.fake && n.limb === 'fist' && visibleProgress(n, now) >= 0.78)
  const footReady = visible.some((n) => !n.fake && n.limb === 'foot' && visibleProgress(n, now) >= 0.78)

  return (
    <PortraitShell>
      <div
        key={shakeKey}
        className={`relative flex h-full flex-col transition-colors duration-300 ${
          fever
            ? 'bg-[linear-gradient(180deg,#FDF5DF_0%,#F6E3AF_48%,#EBD08A_100%)] fever-glow'
            : inSprint
              ? 'bg-[linear-gradient(180deg,#FCF3EC_0%,#F3DFCC_48%,#E9CAAE_100%)]'
              : 'bg-[linear-gradient(180deg,#FBF6EC_0%,#F0E6CC_45%,#E7D8B4_100%)]'
        } ${shakeKey > 0 ? 'stage-shake' : ''}`}
      >
        {/* Top 30-second progress bar */}
        <div className="h-1.5 w-full bg-ink/10">
          <div
            className={`h-full transition-[width] duration-75 ${
              inSprint ? 'bg-red-600' : fever ? 'bg-gold' : 'bg-navy'
            }`}
            style={{ width: `${100 - progressPct}%` }}
          />
        </div>

        <header className="flex items-start justify-between px-3 pt-[max(0.6rem,env(safe-area-inset-top))]">
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={() => navigate('/drill')}
              aria-label="退出"
              className="flex h-9 w-9 items-center justify-center rounded-full bg-ink/8 text-lg font-medium text-ink/70 active:scale-95"
            >
              ×
            </button>
            <button
              type="button"
              onClick={toggleMute}
              aria-label={muted ? '開啟音效' : '靜音'}
              className="flex h-9 w-9 items-center justify-center rounded-full bg-ink/8 text-base active:scale-95"
            >
              {muted ? '🔇' : '🔊'}
            </button>
          </div>

          <div className="text-center">
            <p
              className={`font-serif text-4xl font-semibold tabular-nums leading-none ${
                inSprint ? 'sprint-pulse' : 'text-ink'
              }`}
            >
              {phase === 'countdown' ? '30.0' : remain.toFixed(1)}
            </p>
            <p className="mt-0.5 text-[10px] tracking-[0.25em] text-ink/50">
              {DIFFICULTY_LABEL[settings.difficulty]} · 秒
            </p>
          </div>

          <div className="min-w-[4.75rem] text-right">
            <p className="font-serif text-2xl font-semibold leading-none tabular-nums text-navy">
              {score}
            </p>
            <p className="mt-0.5 text-[10px] text-ink/50">
              {accuracy !== null ? `準確率 ${accuracy}%` : '分數'}
            </p>
          </div>
        </header>

        {/* Combo / Kiai badge */}
        <div className="relative mx-4 mt-2 flex h-9 items-center justify-center">
          <div
            className={`rounded-full px-4 py-1 text-sm font-bold tracking-wide transition-all duration-150 ${
              fever
                ? 'scale-110 bg-gradient-to-r from-ink via-[#2d2412] to-ink text-gold-bright shadow-lg ring-2 ring-gold'
                : combo > 1
                  ? 'bg-ink/85 text-gold'
                  : 'bg-ink/10 text-ink/45'
            }`}
          >
            {fever ? `氣合連擊 ${combo}！` : combo > 1 ? `連擊 ${combo}` : '準備出招'}
          </div>
        </div>

        {/* Center dojo stage */}
        <div
          className="relative min-h-0 flex-1 touch-none overflow-hidden"
          onPointerDown={easy ? () => hit('any') : undefined}
        >
          {/* Live Karateka standing guard above the hit track */}
          <div className="pointer-events-none absolute left-1/2 top-[23%] z-10 -translate-x-1/2 -translate-y-1/2">
            <KaratekaAvatar
              gender={settings.gender}
              belt={settings.belt}
              pose={pose}
              fever={fever}
              size={140}
            />
          </div>

          {/* Left/Right lane subtle guides */}
          <div className="pointer-events-none absolute left-3 top-[66%] -translate-y-1/2 text-xs font-bold tracking-widest text-gold/65">
            拳 →
          </div>
          <div className="pointer-events-none absolute right-3 top-[66%] -translate-y-1/2 text-xs font-bold tracking-widest text-navy/60">
            ← 腳
          </div>

          {/* Track rails */}
          <div className="absolute left-0 right-1/2 top-[66%] z-0 h-1.5 -translate-y-1/2 bg-gradient-to-r from-gold/0 via-gold/40 to-gold/80" />
          <div className="absolute left-1/2 right-0 top-[66%] z-0 h-1.5 -translate-y-1/2 bg-gradient-to-l from-navy/0 via-navy/35 to-navy/70" />

          {/* Beat-synced ambient ring */}
          <div
            key={`beat-${beatPulse}`}
            className={`pointer-events-none absolute left-1/2 top-[66%] z-0 h-28 w-28 rounded-full border-2 ${
              fever ? 'border-gold/70' : inSprint ? 'border-red-500/45' : 'border-ink/15'
            } ${beatPulse > 0 ? 'beat-thump' : ''}`}
            style={{ transform: 'translate(-50%, -50%)' }}
          />

          {/* Main hit ring */}
          <div
            key={`ring-${ringPulse}`}
            className={`absolute left-1/2 top-[66%] z-10 h-24 w-24 -translate-x-1/2 -translate-y-1/2 rounded-full border-[5px] bg-white/35 transition-transform ${
              fever
                ? 'border-gold-bright hit-ring-fever'
                : 'border-gold/85 hit-ring'
            } ${ringPulse > 0 ? 'scale-105 bg-gold/20' : ''}`}
          />
          <div className="absolute left-1/2 top-[66%] z-0 h-16 w-16 -translate-x-1/2 -translate-y-1/2 rounded-full bg-gold/15" />

          {/* Impact shockwaves & burst sparks */}
          {bursts.map((burst) => (
            <div key={burst.id} className="pointer-events-none absolute left-1/2 top-[66%] z-20">
              <div
                className={`shockwave h-24 w-24 rounded-full border-4 ${
                  burst.tone === 'perfect'
                    ? 'border-gold-bright'
                    : burst.tone === 'dodge'
                      ? 'border-emerald-500'
                      : 'border-navy/70'
                }`}
              />
              {burst.tone === 'perfect' || burst.tone === 'dodge'
                ? SPARK_ANGLES.map((deg) => {
                    const rad = (deg * Math.PI) / 180
                    const dist = burst.tone === 'perfect' ? 68 : 48
                    return (
                      <span
                        key={deg}
                        className={`spark-fly absolute h-2.5 w-2.5 rounded-full ${
                          burst.tone === 'dodge' ? 'bg-emerald-500' : 'bg-gold-bright'
                        }`}
                        style={
                          {
                            '--dx': `${Math.round(Math.cos(rad) * dist)}px`,
                            '--dy': `${Math.round(Math.sin(rad) * dist)}px`,
                          } as React.CSSProperties
                        }
                      />
                    )
                  })
                : null}
            </div>
          ))}

          {/* Approaching notes */}
          {visible.map((note) => {
            const p = Math.min(1.15, visibleProgress(note, now))
            const fromLeft = note.limb === 'fist'
            const x = fromLeft ? -16 + p * 66 : 116 - p * 66
            const scale = 0.7 + Math.min(1, p) * 0.34
            return (
              <div
                key={note.id}
                className="pointer-events-none absolute top-[66%] z-20 -translate-x-1/2 -translate-y-1/2"
                style={{ left: `${x}%`, transform: `translate(-50%, -50%) scale(${scale})` }}
              >
                <NoteGlyph limb={note.limb} fake={note.fake} size={74} />
              </div>
            )
          })}

          {/* Judgement pops */}
          {flashes.map((flash) => (
            <div
              key={flash.id}
              className={`judge-pop pointer-events-none absolute left-1/2 top-[51%] z-30 flex flex-col items-center whitespace-nowrap ${
                flash.tone === 'perfect'
                  ? 'text-gold'
                  : flash.tone === 'good'
                    ? 'text-navy'
                    : flash.tone === 'dodge'
                      ? 'text-emerald-700'
                      : flash.tone === 'fake'
                        ? 'text-red-700'
                        : flash.tone === 'go'
                          ? 'text-ink'
                          : 'text-ink/55'
              }`}
            >
              <span className="font-serif text-3xl font-bold drop-shadow-[0_1px_1px_rgba(255,255,255,0.85)]">
                {flash.text}
              </span>
              {flash.sub ? (
                <span className="text-xs font-bold tabular-nums opacity-85">{flash.sub}</span>
              ) : null}
            </div>
          ))}

          {/* Fever / Sprint moment banner */}
          {banner ? (
            <div
              key={banner.id}
              className={`banner-pop pointer-events-none absolute left-1/2 top-[43%] z-30 rounded-full px-5 py-1.5 font-serif text-xl font-bold tracking-widest shadow-lg ${
                banner.tone === 'fever'
                  ? 'bg-ink text-gold-bright ring-2 ring-gold'
                  : 'bg-red-700 text-white ring-2 ring-amber-200'
              }`}
            >
              {banner.text}
            </div>
          ) : null}

          {/* Countdown overlay */}
          {phase === 'countdown' ? (
            <div className="absolute inset-0 z-40 flex flex-col items-center justify-center bg-cream/65 backdrop-blur-[2px]">
              <p key={count} className="count-pop font-serif text-8xl font-bold text-ink">
                {count === 0 ? '始' : count}
              </p>
              <p className="mt-3 text-sm font-medium tracking-widest text-ink/60">
                {easy ? '看準圓圈拍擊' : '左拳右腳，跟隨太鼓節奏'}
              </p>
            </div>
          ) : null}
        </div>

        {/* Balanced symmetric thumb pads */}
        <div className="grid grid-cols-2 gap-3 px-4 pb-[max(1rem,env(safe-area-inset-bottom))] pt-2">
          {easy ? (
            <button
              type="button"
              className={`col-span-2 min-h-28 touch-manipulation select-none rounded-3xl bg-gradient-to-b from-gold-bright to-gold text-2xl font-bold text-ink shadow-lg transition-transform ${
                activePad === 'any' ? 'scale-[0.96] brightness-95' : ''
              } ${fistReady || footReady ? 'ring-4 ring-gold/50' : ''}`}
              onPointerDown={(event) => {
                event.preventDefault()
                event.stopPropagation()
                hit('any')
              }}
            >
              拍擊
              <span className="mt-1 block text-xs font-medium text-ink/60">輕按任意位置或空白鍵</span>
            </button>
          ) : (
            <>
              <button
                type="button"
                className={`min-h-28 touch-manipulation select-none rounded-3xl bg-gradient-to-b from-gold-bright to-gold text-2xl font-bold text-ink shadow-lg transition-transform ${
                  activePad === 'fist' ? 'scale-[0.95] brightness-95' : ''
                } ${fistReady ? 'ring-4 ring-gold/60' : 'ring-2 ring-gold/30'}`}
                onPointerDown={(event) => {
                  event.preventDefault()
                  event.stopPropagation()
                  hit('fist')
                }}
              >
                拳
                <span className="mt-1 block text-[11px] font-medium text-ink/60">左邊飛入 · A</span>
              </button>
              <button
                type="button"
                className={`min-h-28 touch-manipulation select-none rounded-3xl bg-gradient-to-b from-[#253783] to-navy text-2xl font-bold text-cream shadow-lg transition-transform ${
                  activePad === 'foot' ? 'scale-[0.95] brightness-110' : ''
                } ${footReady ? 'ring-4 ring-gold/75' : 'ring-2 ring-gold/35'}`}
                onPointerDown={(event) => {
                  event.preventDefault()
                  event.stopPropagation()
                  hit('foot')
                }}
              >
                腳
                <span className="mt-1 block text-[11px] font-medium text-cream/70">右邊飛入 · D</span>
              </button>
            </>
          )}
        </div>
      </div>
    </PortraitShell>
  )
}
