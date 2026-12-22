import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { BeltBadge } from '../components/BeltBadge'
import { PortraitShell } from '../components/PortraitShell'
import { Button } from '../components/ui/Button'
import { Input } from '../components/ui/Input'
import { unlockAudio } from '../lib/audio'
import { bindMember, loadConfirmedMembers, type ConfirmedMember } from '../lib/member'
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
      className={`min-h-12 min-w-16 flex-1 rounded-2xl px-3 text-base font-semibold transition ${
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
    }
  }, [])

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

  function start() {
    void unlockAudio()
    bindMember(settings.memberId, settings.displayName)
    beginPlay()
    navigate('/drill/play')
  }

  return (
    <PortraitShell>
      <div className="flex h-full flex-col overflow-y-auto px-5 pb-8 pt-[max(1.25rem,env(safe-area-inset-top))]">
        <header className="mb-5 text-center">
          <p className="font-serif text-sm tracking-[0.3em] text-gold">榮心館</p>
          <h1 className="mt-1 font-serif text-3xl font-semibold text-ink">30秒小修煉</h1>
          <p className="mt-2 text-sm leading-relaxed text-ink/65">
            先揀好身分同難度，再開始。拳從左邊飛入，腳從右邊飛入。
          </p>
        </header>

        <section className="mb-4">
          <p className="mb-2 text-sm font-medium text-ink/70">道場錄門人（已確認）</p>
          <select
            className="min-h-12 w-full rounded-2xl border border-ink/10 bg-white px-3 text-base text-ink"
            value={settings.memberId ?? ''}
            onChange={(e) => pickMember(e.target.value)}
            disabled={loadingMembers}
          >
            <option value="">
              {loadingMembers ? '載入門人名單…' : '訪客（可自行填名）'}
            </option>
            {members.map((m) => (
              <option key={m.id} value={m.id}>
                {m.name}
                {m.rank ? ` · ${m.rank}` : ''}
              </option>
            ))}
          </select>
          <p className="mt-1.5 text-xs text-ink/50">揀已確認門人後，成績會綁定該門人。</p>
        </section>

        <section className="mb-4">
          <p className="mb-2 text-sm font-medium text-ink/70">性別</p>
          <div className="flex gap-2">
            {(['male', 'female'] as Gender[]).map((gender) => (
              <Chip
                key={gender}
                selected={settings.gender === gender}
                onClick={() => setSettings((s) => ({ ...s, gender }))}
              >
                {gender === 'male' ? '男' : '女'}
              </Chip>
            ))}
          </div>
        </section>

        <section className="mb-4">
          <p className="mb-2 text-sm font-medium text-ink/70">帶別</p>
          <div className="grid grid-cols-4 gap-2">
            {BELTS.map((belt) => (
              <button
                key={belt}
                type="button"
                onClick={() => setSettings((s) => ({ ...s, belt }))}
                className={`min-h-12 rounded-2xl ring-offset-2 ring-offset-cream ${
                  settings.belt === belt ? 'ring-2 ring-gold' : 'ring-1 ring-ink/10'
                }`}
                aria-label={`${BELT_LABEL[belt]}帶`}
              >
                <BeltBadge belt={belt} className="w-full justify-center rounded-2xl py-2.5" />
              </button>
            ))}
          </div>
        </section>

        <section className="mb-4">
          <p className="mb-2 text-sm font-medium text-ink/70">難度</p>
          <div className="flex gap-2">
            {DIFFS.map((difficulty) => (
              <Chip
                key={difficulty}
                selected={settings.difficulty === difficulty}
                onClick={() => setSettings((s) => ({ ...s, difficulty }))}
              >
                {DIFFICULTY_LABEL[difficulty]}
              </Chip>
            ))}
          </div>
        </section>

        <div className="mb-5">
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

        <div className="mt-auto flex flex-col gap-3">
          <Button onClick={start} size="xl">
            開始修煉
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
