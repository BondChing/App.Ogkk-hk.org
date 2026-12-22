import { BELT_COLOR, BELT_LABEL, type Belt } from '../lib/types'

export function BeltBadge({ belt, className = '' }: { belt: Belt; className?: string }) {
  const color = BELT_COLOR[belt]
  const light = belt === 'white' || belt === 'yellow'
  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-semibold ${className}`}
      style={{
        background: color,
        color: light ? '#1a1a1a' : '#fff',
        boxShadow: 'inset 0 0 0 1px rgba(0,0,0,0.12)',
      }}
    >
      <span className="h-2 w-5 rounded-sm" style={{ background: light ? 'rgba(0,0,0,0.2)' : 'rgba(255,255,255,0.35)' }} />
      {BELT_LABEL[belt]}帶
    </span>
  )
}
