import { useEffect, useRef, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { BeltBadge } from '../components/BeltBadge'
import { KaratekaAvatar, type KaratekaPose } from '../components/KaratekaAvatar'
import { PortraitShell } from '../components/PortraitShell'
import { Button } from '../components/ui/Button'
import { Input } from '../components/ui/Input'
import { isMuted, setMuted, sfxTap, unlockAudio } from '../lib/audio'
import { BPM } from '../lib/chart'
import { bindMember, loadConfirmedMembers, type ConfirmedMember } from '../lib/member'
import { getBestScore, getStreak } from '../lib/personalBest'
import { useSession } from '../lib/session'
import {
  BELT_LABEL,
  DIFFICULTY_LABEL,
  DOJO_URL,
  type Belt,
  type Difficulty,
  type Gender,
} from '../lib/types'

const BELTS: Belt[] = ['white', 'yellow', 'orange', 'green', 'blue', 'brown', 'black']
const DIFFS: Difficulty[] = ['easy', 'normal', 'hard']
const DIFF_HINT: Record<Difficulty, string> = {
  easy: '單鍵拍擊',
  normal: '左拳右腳',
  hard: '變速＋假動作',
}

function Chip({
  selected,
  onClick,
  children,
}: {
  selected: boolean
  onClick: () => void
  children: string
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={`min-h-11 min-w-16 flex-1 rounded-2xl px-3 text-base font-semibold transition ${
        selected ? 'bg-navy text-cream shadow-md' : 'bg-white text-ink/80 ring-1 ring-ink/10'
      }`}
    >
      {children}
    </button>
  )
}

export function SettingsScreen() {
  const navigate = useNavigate()
  const { settings, setSettings, beginPlay } = useSession()
  const [members, setMembers] = useState<ConfirmedMember[]>([])
  const [loadingMembers, setLoadingMembers] = useState(true)
  const [previewPose, setPreviewPose] = useState<KaratekaPose>('idle')
  const [muted, setMutedState] = useState(() => isMuted())
  const poseTimerRef = useRef<number | null>(null)
  const nextStrikeRef = useRef<'fist' | 'foot'>('fist')
  const streak = getStreak()

  useEffect(() => {
    let alive = true
    ;(async () => {
      setLoadingMembers(true)
      const list = await loadConfirmedMembers()
      if (!alive) return
      setMembers(list)
      setLoadingMembers(false)
    })()
    return () => {
      alive = false
      if (poseTimerRef.current !== null) window.clearTimeout(poseTimerRef.current)
    }
  }, [])

  function triggerPreview(next?: KaratekaPose) {
    void unlockAudio()
    sfxTap()
    const strike = next ?? nextStrikeRef.current
    nextStrikeRef.current = strike === 'fist' ? 'foot' : 'fist'
    setPreviewPose(strike)
    if (poseTimerRef.current !== null) window.clearTimeout(poseTimerRef.current)
    poseTimerRef.current = window.setTimeout(() => setPreviewPose('idle'), 340)
  }

  function pickMember(id: string) {
    if (!id) {
      bindMember(null, settings.displayName)
      setSettings((s) => ({ ...s, memberId: null }))
      return
    }
    const m = members.find((x) => x.id === id)
    if (!m) return
    bindMember(m.id, m.name)
    setSettings((s) => ({ ...s, memberId: m.id, displayName: m.name }))
  }

  function toggleMute() {
    const next = !muted
    setMuted(next)
    setMutedState(next)
    if (!next) void unlockAudio()
  }

  function start() {
    void unlockAudio()
    bindMember(settings.memberId, settings.displayName)
    beginPlay()
    navigate('/drill/play')
  }

  return (
    <PortraitShell>
      <div className="flex h-full flex-col overflow-y-auto px-5 pb-6 pt-[max(1rem,env(safe-area-inset-top))]">
        <div className="flex items-center justify-between">
          <button
            type="button"
            onClick={() => navigate('/')}
            className="min-h-9 rounded-full bg-ink/6 px-3 text-xs font-medium text-ink/70"
          >
            ← 返回開屏
          </button>
          <div className="flex items-center gap-2">
            {streak > 0 ? (
              <span className="rounded-full bg-gold/20 px-2.5 py-1 text-[11px] font-bold text-ink">
                🔥 連續 {streak} 天
              </span>
            ) : null}
            <button
              type="button"
              onClick={toggleMute}
              aria-label={muted ? '開啟音效' : '靜音'}
              className="flex h-9 w-9 items-center justify-center rounded-full bg-ink/6 text-base"
            >
              {muted ? '🔇' : '🔊'}
            </button>
          </div>
        </div>

        <header className="mt-2 flex items-center justify-between gap-3 rounded-3xl bg-[linear-gradient(135deg,#FBF6EC_0%,#EFE2C4_100%)] p-3.5 shadow-sm ring-1 ring-gold/25">
          <div className="min-w-0 flex-1">
            <p className="font-serif text-xs tracking-[0.25em] text-gold">榮心館</p>
            <h1 className="mt-0.5 font-serif text-2xl font-bold text-ink">30秒小修煉</h1>
            <p className="mt-1 text-xs leading-relaxed text-ink/60">
              跟住太鼓節奏出拳踢腳，連中 8 擊進入「氣合狀態」！
            </p>
          </div>
          <button
            type="button"
            onClick={() => triggerPreview()}
            className="shrink-0 rounded-2xl bg-white/60 p-1 ring-1 ring-gold/25 active:scale-95"
            aria-label="試出招"
          >
            <KaratekaAvatar gender={settings.gender} belt={settings.belt} pose={previewPose} size={96} />
          </button>
        </header>

        <section className="mt-4">
          <p className="mb-1.5 text-xs font-semibold text-ink/65">道場錄門人（已確認）</p>
          <select
            className="min-h-11 w-full rounded-2xl border border-ink/10 bg-white px-3 text-sm text-ink"
            value={settings.memberId ?? ''}
            onChange={(e) => pickMember(e.target.value)}
            disabled={loadingMembers}
          >
            <option value="">{loadingMembers ? '載入門人名單…' : '訪客（可自行填名）'}</option>
            {members.map((m) => (
              <option key={m.id} value={m.id}>
                {m.name}
                {m.rank ? ` · ${m.rank}` : ''}
              </option>
            ))}
          </select>
        </section>

        <section className="mt-3.5">
          <p className="mb-1.5 text-xs font-semibold text-ink/65">角色性別</p>
          <div className="flex gap-2">
            {(['male', 'female'] as Gender[]).map((gender) => (
              <Chip
                key={gender}
                selected={settings.gender === gender}
                onClick={() => {
                  setSettings((s) => ({ ...s, gender }))
                  triggerPreview('fist')
                }}
              >
                {gender === 'male' ? '男' : '女'}
              </Chip>
            ))}
          </div>
        </section>

        <section className="mt-3.5">
          <p className="mb-1.5 text-xs font-semibold text-ink/65">帶別</p>
          <div className="grid grid-cols-4 gap-2">
            {BELTS.map((belt) => (
              <button
                key={belt}
                type="button"
                onClick={() => {
                  setSettings((s) => ({ ...s, belt }))
                  triggerPreview('foot')
                }}
                className={`min-h-11 rounded-2xl ring-offset-2 ring-offset-cream transition active:scale-95 ${
                  settings.belt === belt ? 'ring-2 ring-gold' : 'ring-1 ring-ink/10'
                }`}
                aria-label={`${BELT_LABEL[belt]}帶`}
              >
                <BeltBadge belt={belt} className="w-full justify-center rounded-2xl py-2" />
              </button>
            ))}
          </div>
        </section>

        <section className="mt-3.5">
          <p className="mb-1.5 text-xs font-semibold text-ink/65">難度</p>
          <div className="grid grid-cols-3 gap-2">
            {DIFFS.map((difficulty) => {
              const best = getBestScore(difficulty)
              const selected = settings.difficulty === difficulty
              return (
                <button
                  key={difficulty}
                  type="button"
                  onClick={() => {
                    setSettings((s) => ({ ...s, difficulty }))
                    sfxTap()
                  }}
                  className={`flex flex-col items-center rounded-2xl px-2 py-2.5 text-center transition active:scale-95 ${
                    selected ? 'bg-navy text-cream shadow-md ring-2 ring-gold/60' : 'bg-white text-ink/85 ring-1 ring-ink/10'
                  }`}
                >
                  <span className="text-base font-bold">{DIFFICULTY_LABEL[difficulty]}</span>
                  <span className={`text-[10px] ${selected ? 'text-cream/75' : 'text-ink/50'}`}>
                    {DIFF_HINT[difficulty]}
                  </span>
                  <span className={`mt-1 text-[10px] tabular-nums ${selected ? 'text-gold-bright' : 'text-gold'}`}>
                    {best > 0 ? `最佳 ${best}` : `${BPM[difficulty]} BPM`}
                  </span>
                </button>
              )
            })}
          </div>
        </section>

        <div className="mt-3.5 mb-4">
          <Input
            label="顯示名稱（訪客可填）"
            name="displayName"
            maxLength={12}
            placeholder="訪客"
            autoComplete="nickname"
            value={settings.displayName}
            onChange={(event) =>
              setSettings((s) => ({ ...s, displayName: event.target.value, memberId: null }))
            }
            disabled={!!settings.memberId}
          />
        </div>

        <div className="mt-auto flex flex-col gap-2.5">
          <Button onClick={start} size="xl">
            開始修煉（30 秒）
          </Button>
          <button
            type="button"
            className="min-h-10 text-sm text-navy underline-offset-4 hover:underline"
            onClick={() => window.location.assign(DOJO_URL)}
          >
            前往道場錄
          </button>
        </div>
      </div>
    </PortraitShell>
  )
}
