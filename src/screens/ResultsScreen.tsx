import { useEffect, useMemo, useRef, useState } from 'react'
import { Navigate, useNavigate } from 'react-router-dom'
import { BeltBadge } from '../components/BeltBadge'
import { KaratekaAvatar } from '../components/KaratekaAvatar'
import { PortraitShell } from '../components/PortraitShell'
import { Button } from '../components/ui/Button'
import { sfxFanfare } from '../lib/audio'
import { getSrc } from '../lib/district'
import { emptyBoards, submitScore, type Boards } from '../lib/leaderboard'
import { recordPersonalResult } from '../lib/personalBest'
import { useSession } from '../lib/session'
import { DIFFICULTY_LABEL, DOJO_URL, GENDER_LABEL, type BoardEntry } from '../lib/types'

const GRADE_COPY = {
  S: '出拳如風，氣勢如虹！',
  A: '扎實一課，繼續保持。',
  B: '節奏已在身上，再練一轉。',
  C: '唔緊要，呼吸定再來。',
  D: '今日起步，明日進步。',
}

type Submitted = {
  boards: Boards
  weeklyBoards: Boards
  currentWeek: string
  entry: BoardEntry
  rank: number | null
  madeTop5: boolean
  weeklyRank: number | null
  madeWeeklyTop5: boolean
}

export function ResultsScreen() {
  const navigate = useNavigate()
  const { result, setSettings, beginPlay } = useSession()
  const [submitted, setSubmitted] = useState<Submitted | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [boardTab, setBoardTab] = useState<'weekly' | 'all'>('weekly')
  const [shareState, setShareState] = useState<'idle' | 'copied'>('idle')
  const recordedRef = useRef(false)
  const [personal, setPersonal] = useState<{ prevBest: number; isNewRecord: boolean; streak: number } | null>(null)

  useEffect(() => {
    if (!result) return
    if (!recordedRef.current) {
      recordedRef.current = true
      setPersonal(recordPersonalResult(result.settings.difficulty, result.score))
      sfxFanfare(result.grade)
    }

    let alive = true
    setLoading(true)
    setError(null)
    ;(async () => {
      try {
        const out = await submitScore(result)
        if (!alive) return
        setSubmitted(out)
      } catch (err) {
        console.warn(err)
        if (!alive) return
        setSubmitted({
          boards: emptyBoards(),
          weeklyBoards: emptyBoards(),
          currentWeek: '',
          entry: {
            id: 'local',
            name: result.settings.displayName || '訪客',
            score: result.score,
            difficulty: result.settings.difficulty,
            belt: result.settings.belt,
            gender: result.settings.gender,
            isGuest: result.isGuest,
            memberId: result.memberId,
            createdAt: Date.now(),
            perfect: result.perfect,
            good: result.good,
            miss: result.miss,
            maxCombo: result.maxCombo,
            grade: result.grade,
          },
          rank: null,
          madeTop5: false,
          weeklyRank: null,
          madeWeeklyTop5: false,
        })
        setError('共用榜暫時連唔上，已顯示本機成績')
      } finally {
        if (alive) setLoading(false)
      }
    })()
    return () => {
      alive = false
    }
  }, [result])

  const accuracy = useMemo(() => {
    if (!result) return 0
    const total = result.perfect + result.good + result.miss
    return total === 0 ? 0 : Math.round(((result.perfect + result.good) / total) * 100)
  }, [result])

  if (!result) {
    return <Navigate to="/drill" replace />
  }

  const allTop = submitted?.boards[result.settings.difficulty] ?? []
  const weeklyTop = submitted?.weeklyBoards[result.settings.difficulty] ?? []
  const top = boardTab === 'weekly' ? weeklyTop : allTop
  const activeRank = boardTab === 'weekly' ? submitted?.weeklyRank ?? null : submitted?.rank ?? null
  const activeMadeTop5 = boardTab === 'weekly' ? submitted?.madeWeeklyTop5 ?? false : submitted?.madeTop5 ?? false
  const entryId = submitted?.entry.id

  async function handleShare() {
    if (!result) return
    const src = getSrc()
    const url =
      src !== 'direct'
        ? `https://app.ogkk-hk.org/?src=${src}`
        : 'https://app.ogkk-hk.org/#/drill'
    const text = `我喺榮心館「30秒小修煉」（${DIFFICULTY_LABEL[result.settings.difficulty]}）打咗 ${result.score} 分（${result.grade} 級 · 最高連擊 ${result.maxCombo}）！你敢唔敢嚟挑戰？\n${url}`
    try {
      if (navigator.share) {
        await navigator.share({ title: '榮心館 · 30秒小修煉', text })
        return
      }
    } catch {
      /* user cancelled or share unavailable */
    }
    try {
      await navigator.clipboard.writeText(text)
      setShareState('copied')
      window.setTimeout(() => setShareState('idle'), 2000)
    } catch {
      /* ignore */
    }
  }

  return (
    <PortraitShell>
      <div className="flex h-full flex-col overflow-y-auto px-5 pb-8 pt-[max(1rem,env(safe-area-inset-top))]">
        <header className="text-center">
          <p className="font-serif text-xs tracking-[0.3em] text-gold">30秒小修煉</p>
          <div className="mt-2 flex items-center justify-center gap-3">
            <KaratekaAvatar
              gender={result.settings.gender}
              belt={result.settings.belt}
              pose={result.grade === 'S' || result.grade === 'A' ? 'fist' : 'idle'}
              fever={result.grade === 'S'}
              size={76}
            />
            <div className="inline-flex h-20 w-20 items-center justify-center rounded-full border-4 border-gold bg-white font-serif text-4xl font-bold text-navy shadow-md">
              {result.grade}
            </div>
          </div>
          {personal?.isNewRecord ? (
            <p className="mt-2 inline-block rounded-full bg-gold px-3 py-0.5 text-xs font-bold text-ink shadow-sm">
              🏆 新紀錄！（超越 {personal.prevBest} 分）
            </p>
          ) : null}
          <p className="mt-1.5 text-sm font-medium text-ink/70">{GRADE_COPY[result.grade]}</p>
        </header>

        <div className="mt-3 rounded-3xl bg-white/85 p-4 shadow-sm ring-1 ring-ink/5">
          <p className="text-center font-serif text-5xl font-semibold tabular-nums text-ink">{result.score}</p>
          <p className="mt-1 text-center text-[11px] text-ink/45">
            （完美×100 + 好×50 + 連擊加成 {result.comboBonus}）× {result.multiplier.toFixed(1)}
          </p>

          {/* Accuracy bar */}
          <div className="mx-auto mt-3 max-w-[16rem]">
            <div className="mb-1 flex justify-between text-[11px] font-medium text-ink/60">
              <span>準確率</span>
              <span className="tabular-nums font-bold text-navy">{accuracy}%</span>
            </div>
            <div className="h-2 overflow-hidden rounded-full bg-ink/10">
              <div
                className={`h-full rounded-full transition-all duration-500 ${
                  accuracy >= 85 ? 'bg-gold' : accuracy >= 60 ? 'bg-navy' : 'bg-ink/40'
                }`}
                style={{ width: `${accuracy}%` }}
              />
            </div>
          </div>

          <div className="mt-3 flex flex-wrap items-center justify-center gap-2 text-xs">
            <span className="font-medium">
              {result.settings.displayName || '訪客'}
              {result.isGuest ? (
                <span className="ml-1 rounded-full bg-ink/8 px-1.5 py-0.5 text-[10px] text-ink/55">訪客</span>
              ) : null}
            </span>
            <span className="text-ink/30">·</span>
            <span>{GENDER_LABEL[result.settings.gender]}</span>
            <BeltBadge belt={result.settings.belt} className="scale-90" />
            <span className="rounded-full bg-navy/10 px-2 py-0.5 text-[11px] text-navy">
              {DIFFICULTY_LABEL[result.settings.difficulty]}
            </span>
          </div>

          <dl className={`mt-4 grid gap-2 text-center text-sm ${result.settings.difficulty === 'hard' ? 'grid-cols-5' : 'grid-cols-4'}`}>
            <div>
              <dt className="text-[11px] text-ink/45">完美</dt>
              <dd className="font-semibold tabular-nums text-gold">{result.perfect}</dd>
            </div>
            <div>
              <dt className="text-[11px] text-ink/45">好</dt>
              <dd className="font-semibold tabular-nums text-navy">{result.good}</dd>
            </div>
            <div>
              <dt className="text-[11px] text-ink/45">失誤</dt>
              <dd className="font-semibold tabular-nums">{result.miss}</dd>
            </div>
            <div>
              <dt className="text-[11px] text-ink/45">連擊</dt>
              <dd className="font-semibold tabular-nums">{result.maxCombo}</dd>
            </div>
            {result.settings.difficulty === 'hard' ? (
              <div>
                <dt className="text-[11px] text-ink/45">閃假</dt>
                <dd className="font-semibold tabular-nums text-emerald-700">{result.fakeDodged}</dd>
              </div>
            ) : null}
          </dl>

          {loading ? (
            <p className="mt-3 text-center text-xs text-ink/45">正在同步共用排行榜…</p>
          ) : activeMadeTop5 ? (
            <p className="mt-3 text-center text-sm font-semibold text-gold">
              入咗{boardTab === 'weekly' ? '本週' : '總'}榜第 {activeRank} 名！
            </p>
          ) : (
            <p className="mt-3 text-center text-xs text-ink/45">
              未入{boardTab === 'weekly' ? '本週' : '總'}榜頭五，再練一轉啦
            </p>
          )}
          {error ? <p className="mt-2 text-center text-xs text-red-700">{error}</p> : null}
        </div>

        <section className="mt-5">
          <div className="mb-2 flex items-center justify-between gap-2">
            <h2 className="font-serif text-base font-semibold">
              {DIFFICULTY_LABEL[result.settings.difficulty]} · 頭五榜
            </h2>
            <div className="inline-flex rounded-full bg-ink/8 p-0.5 text-xs">
              <button
                type="button"
                onClick={() => setBoardTab('weekly')}
                className={`rounded-full px-3 py-1 font-semibold transition ${
                  boardTab === 'weekly' ? 'bg-navy text-cream shadow-sm' : 'text-ink/65'
                }`}
              >
                本週
              </button>
              <button
                type="button"
                onClick={() => setBoardTab('all')}
                className={`rounded-full px-3 py-1 font-semibold transition ${
                  boardTab === 'all' ? 'bg-navy text-cream shadow-sm' : 'text-ink/65'
                }`}
              >
                總榜
              </button>
            </div>
          </div>

          {loading ? (
            <p className="rounded-2xl bg-white/70 px-4 py-6 text-center text-sm text-ink/50">載入共用榜…</p>
          ) : top.length === 0 ? (
            <p className="rounded-2xl bg-white/70 px-4 py-6 text-center text-sm text-ink/50">
              {boardTab === 'weekly' ? '本週暫時未有紀錄，快啲搶第一！' : '暫時未有紀錄'}
            </p>
          ) : (
            <ol className="space-y-2">
              {top.map((row, index) => (
                <li
                  key={row.id}
                  className={`flex items-center justify-between rounded-2xl px-3 py-2.5 ${
                    row.id === entryId ? 'bg-gold/25 ring-1 ring-gold/60' : 'bg-white/75'
                  }`}
                >
                  <div className="flex items-center gap-3">
                    <span className="w-6 text-center font-serif text-lg font-bold text-gold">
                      {index === 0 ? '🥇' : index === 1 ? '🥈' : index === 2 ? '🥉' : index + 1}
                    </span>
                    <div>
                      <p className="font-medium">
                        {row.name}
                        {row.isGuest ? (
                          <span className="ml-1 text-[10px] font-normal text-ink/45">訪客</span>
                        ) : null}
                      </p>
                      <p className="flex items-center gap-1.5 text-[11px] text-ink/45">
                        <BeltBadge belt={row.belt} className="scale-90" />
                        {row.grade} · 連擊 {row.maxCombo}
                      </p>
                    </div>
                  </div>
                  <p className="font-serif text-xl font-semibold tabular-nums">{row.score}</p>
                </li>
              ))}
            </ol>
          )}
        </section>

        <div className="mt-5 flex flex-col gap-2.5">
          <Button
            size="xl"
            onClick={() => {
              setSettings((s) => ({
                ...s,
                displayName: result.settings.displayName === '訪客' ? '' : result.settings.displayName,
                memberId: result.memberId,
              }))
              beginPlay()
              navigate('/drill/play')
            }}
          >
            再修煉一次
          </Button>
          <div className="grid grid-cols-2 gap-2.5">
            <Button variant="navy" onClick={() => void handleShare()}>
              {shareState === 'copied' ? '已複製戰績 ✓' : '分享戰績'}
            </Button>
            <Button variant="ghost" onClick={() => navigate('/drill')}>
              改設定再來
            </Button>
          </div>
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
