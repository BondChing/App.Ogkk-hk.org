import { useEffect, useState } from 'react'
import { Navigate, useNavigate } from 'react-router-dom'
import { BeltBadge } from '../components/BeltBadge'
import { PortraitShell } from '../components/PortraitShell'
import { Button } from '../components/ui/Button'
import { emptyBoards, submitScore, type Boards } from '../lib/leaderboard'
import { useSession } from '../lib/session'
import { DIFFICULTY_LABEL, DOJO_URL, GENDER_LABEL, type BoardEntry } from '../lib/types'

const GRADE_COPY = {
  S: '出拳如風，出色！',
  A: '扎實一課，繼續保持。',
  B: '節奏已在身上，再練一轉。',
  C: '唔緊要，呼吸定再來。',
  D: '今日起步，明日進步。',
}

type Submitted = {
  boards: Boards
  entry: BoardEntry
  rank: number | null
  madeTop5: boolean
}

export function ResultsScreen() {
  const navigate = useNavigate()
  const { result, setSettings, beginPlay } = useSession()
  const [submitted, setSubmitted] = useState<Submitted | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    if (!result) return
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

  if (!result) {
    return <Navigate to="/drill" replace />
  }

  const boards = submitted?.boards ?? emptyBoards()
  const top = boards[result.settings.difficulty]
  const rank = submitted?.rank ?? null
  const madeTop5 = submitted?.madeTop5 ?? false
  const entryId = submitted?.entry.id

  return (
    <PortraitShell>
      <div className="flex h-full flex-col overflow-y-auto px-5 pb-8 pt-[max(1.1rem,env(safe-area-inset-top))]">
        <header className="text-center">
          <p className="font-serif text-sm tracking-[0.3em] text-gold">30秒小修煉</p>
          <h1 className="mt-1 font-serif text-2xl font-semibold">今次成績</h1>
          <div className="mt-3 inline-flex h-20 w-20 items-center justify-center rounded-full border-4 border-gold bg-white font-serif text-4xl font-bold text-navy">
            {result.grade}
          </div>
          <p className="mt-2 text-sm text-ink/65">{GRADE_COPY[result.grade]}</p>
        </header>

        <div className="mt-4 rounded-3xl bg-white/80 p-4 shadow-sm ring-1 ring-ink/5">
          <p className="text-center font-serif text-5xl font-semibold tabular-nums text-ink">{result.score}</p>
          <p className="mt-1 text-center text-xs text-ink/45">
            （完美×100 + 好×50 + 連擊加成 {result.comboBonus}）× {result.multiplier.toFixed(1)}
          </p>
          <div className="mt-3 flex flex-wrap items-center justify-center gap-2 text-sm">
            <span>
              {result.settings.displayName || '訪客'}
              {result.isGuest ? (
                <span className="ml-1 rounded-full bg-ink/8 px-1.5 py-0.5 text-[10px] text-ink/55">訪客</span>
              ) : null}
            </span>
            <span className="text-ink/30">·</span>
            <span>{GENDER_LABEL[result.settings.gender]}</span>
            <BeltBadge belt={result.settings.belt} />
            <span className="rounded-full bg-navy/10 px-2 py-0.5 text-xs text-navy">
              {DIFFICULTY_LABEL[result.settings.difficulty]}
            </span>
          </div>
          <dl className="mt-4 grid grid-cols-4 gap-2 text-center text-sm">
            <div>
              <dt className="text-xs text-ink/45">完美</dt>
              <dd className="font-semibold text-gold">{result.perfect}</dd>
            </div>
            <div>
              <dt className="text-xs text-ink/45">好</dt>
              <dd className="font-semibold text-navy">{result.good}</dd>
            </div>
            <div>
              <dt className="text-xs text-ink/45">失誤</dt>
              <dd className="font-semibold">{result.miss}</dd>
            </div>
            <div>
              <dt className="text-xs text-ink/45">最高連擊</dt>
              <dd className="font-semibold">{result.maxCombo}</dd>
            </div>
          </dl>
          {loading ? (
            <p className="mt-3 text-center text-xs text-ink/45">正在同步共用排行榜…</p>
          ) : madeTop5 ? (
            <p className="mt-3 text-center text-sm font-medium text-gold">入咗本難度共用榜第 {rank} 名</p>
          ) : (
            <p className="mt-3 text-center text-xs text-ink/45">未入本難度頭五，再練一轉啦</p>
          )}
          {error ? <p className="mt-2 text-center text-xs text-red-700">{error}</p> : null}
        </div>

        <section className="mt-5">
          <h2 className="mb-2 font-serif text-lg">
            {DIFFICULTY_LABEL[result.settings.difficulty]} · 共用頭五名
          </h2>
          {loading ? (
            <p className="rounded-2xl bg-white/70 px-4 py-6 text-center text-sm text-ink/50">載入共用榜…</p>
          ) : top.length === 0 ? (
            <p className="rounded-2xl bg-white/70 px-4 py-6 text-center text-sm text-ink/50">暫時未有紀錄</p>
          ) : (
            <ol className="space-y-2">
              {top.map((row, index) => (
                <li
                  key={row.id}
                  className={`flex items-center justify-between rounded-2xl px-3 py-2.5 ${
                    row.id === entryId ? 'bg-gold/20 ring-1 ring-gold/50' : 'bg-white/70'
                  }`}
                >
                  <div className="flex items-center gap-3">
                    <span className="w-6 font-serif text-lg text-gold">{index + 1}</span>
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
                  <p className="font-serif text-xl tabular-nums">{row.score}</p>
                </li>
              ))}
            </ol>
          )}
        </section>

        <div className="mt-6 flex flex-col gap-3">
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
          <Button variant="navy" onClick={() => navigate('/drill')}>
            改設定再來
          </Button>
          <Button variant="ghost" onClick={() => navigate('/')}>
            返回開屏
          </Button>
          <button
            type="button"
            className="min-h-11 text-sm text-navy underline-offset-4 hover:underline"
            onClick={() => window.location.assign(DOJO_URL)}
          >
            前往道場錄
          </button>
        </div>
      </div>
    </PortraitShell>
  )
}
