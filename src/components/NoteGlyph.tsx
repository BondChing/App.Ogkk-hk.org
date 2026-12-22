import type { Limb } from '../lib/types'

/** Karate-style fist (logo) / foot glyphs for flying notes. */
export function NoteGlyph({
  limb,
  fake = false,
  size = 72,
}: {
  limb: Limb
  fake?: boolean
  size?: number
}) {
  if (limb === 'fist') {
    return (
      <div className="relative" style={{ width: size, height: size }}>
        <img
          src="/jkf-gojukai-logo.png"
          alt=""
          draggable={false}
          className={`h-full w-full rounded-full object-cover ${fake ? 'opacity-45 grayscale' : ''}`}
          style={fake ? { outline: '3px dashed #B45353', outlineOffset: 2 } : undefined}
        />
        {fake ? (
          <span className="absolute -bottom-1 left-1/2 -translate-x-1/2 rounded-full bg-red-700 px-1.5 text-[10px] font-bold text-white">
            假
          </span>
        ) : null}
      </div>
    )
  }

  const ink = fake ? '#8A97B5' : '#F7F1E3'
  const disc = fake ? '#E8EEF8' : '#1C2B6B'
  const ring = fake ? '#B45353' : '#C6A03A'

  return (
    <svg width={size} height={size} viewBox="0 0 72 72" aria-hidden>
      <defs>
        <linearGradient id="footShine" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor={fake ? '#F3F6FB' : '#24357A'} />
          <stop offset="100%" stopColor={disc} />
        </linearGradient>
      </defs>
      <circle
        cx="36"
        cy="36"
        r="33"
        fill="url(#footShine)"
        stroke={ring}
        strokeWidth="3"
        strokeDasharray={fake ? '5 4' : undefined}
      />
      {/* Side-kick silhouette: heel + ball + toes */}
      <g transform="translate(12 18)" fill={ink}>
        <ellipse cx="22" cy="28" rx="16" ry="9" transform="rotate(-18 22 28)" />
        <path d="M8 30c2-10 8-18 18-22 4 2 7 8 8 14-6 2-14 6-20 12z" />
        <path d="M26 10c4-1 10 1 14 6 1 3-1 6-4 7-4-3-8-6-10-13z" opacity="0.95" />
        <circle cx="38" cy="14" r="3.2" />
        <circle cx="41" cy="20" r="2.6" />
        <circle cx="40" cy="26" r="2.2" />
      </g>
      {!fake ? (
        <text x="36" y="58" textAnchor="middle" fontSize="9" fontWeight="700" fill="#C6A03A" opacity="0.9">
          腳
        </text>
      ) : (
        <text x="36" y="58" textAnchor="middle" fontSize="11" fontWeight="700" fill="#B45353">
          假
        </text>
      )}
    </svg>
  )
}
