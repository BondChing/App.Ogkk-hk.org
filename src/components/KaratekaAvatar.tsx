import { BELT_COLOR, type Belt, type Gender } from '../lib/types'

export type KaratekaPose = 'idle' | 'fist' | 'foot' | 'miss'

/**
 * Clean dojo-style SVG Karateka reflecting the player's chosen gender and belt color.
 * Reacts live to left punches (`fist`), right kicks (`foot`), misses, and Fever aura.
 */
export function KaratekaAvatar({
  gender,
  belt,
  pose = 'idle',
  fever = false,
  size = 132,
}: {
  gender: Gender
  belt: Belt
  pose?: KaratekaPose
  fever?: boolean
  size?: number
}) {
  const obi = BELT_COLOR[belt]
  const obiEdge = belt === 'white' ? '#B9B1A0' : belt === 'black' ? '#C6A03A' : 'rgba(0,0,0,0.22)'
  const giFill = '#FBF8F1'
  const giShade = '#E6DEC9'
  const skin = '#F2C9A5'
  const ink = '#1A1A1A'

  const punchActive = pose === 'fist'
  const kickActive = pose === 'foot'
  const missActive = pose === 'miss'

  return (
    <div
      className="relative flex items-center justify-center"
      style={{ width: size, height: size }}
      aria-hidden
    >
      {fever ? (
        <svg
          className="kiai-spin pointer-events-none absolute inset-[-18%] h-[136%] w-[136%] opacity-45"
          viewBox="0 0 120 120"
        >
          {Array.from({ length: 12 }).map((_, i) => (
            <polygon
              key={i}
              points="60,60 56,4 64,4"
              fill="#E0C15A"
              transform={`rotate(${i * 30} 60 60)`}
            />
          ))}
        </svg>
      ) : null}

      <svg
        width={size}
        height={size}
        viewBox="0 0 140 140"
        className={`relative z-10 overflow-visible transition-transform duration-100 ${
          pose === 'idle' ? 'karateka-breathe' : ''
        }`}
        style={{
          transform: punchActive
            ? 'translateX(-6px) rotate(-3deg)'
            : kickActive
              ? 'translateX(6px) rotate(4deg)'
              : missActive
                ? 'translateY(3px) rotate(-5deg)'
                : undefined,
        }}
      >
        {/* Floor tatami shadow */}
        <ellipse cx="70" cy="126" rx="34" ry="7" fill="rgba(20,20,20,0.14)" />

        {/* Gold motion streak on punch (left) */}
        {punchActive ? (
          <g stroke="#C6A03A" strokeWidth="3.5" strokeLinecap="round" opacity="0.9">
            <line x1="6" y1="62" x2="26" y2="62" />
            <line x1="12" y1="53" x2="30" y2="56" opacity="0.65" />
            <line x1="14" y1="71" x2="32" y2="68" opacity="0.65" />
          </g>
        ) : null}

        {/* Navy motion streak on kick (right) */}
        {kickActive ? (
          <g stroke="#1C2B6B" strokeWidth="3.5" strokeLinecap="round" opacity="0.9">
            <line x1="112" y1="92" x2="134" y2="86" />
            <line x1="108" y1="102" x2="128" y2="99" opacity="0.65" />
            <line x1="110" y1="82" x2="128" y2="75" opacity="0.65" />
          </g>
        ) : null}

        {/* Back leg / stance */}
        <g>
          <path
            d="M52 94 L46 122 L60 122 L64 94 Z"
            fill={giFill}
            stroke={ink}
            strokeWidth="2.5"
            strokeLinejoin="round"
          />
          <rect x="44" y="120" width="16" height="5.5" rx="2.5" fill={skin} stroke={ink} strokeWidth="2" />
        </g>

        {/* Right leg (kicks out on foot pose!) */}
        {kickActive ? (
          <g>
            <path
              d="M72 92 L116 84 L118 96 L74 103 Z"
              fill={giFill}
              stroke={ink}
              strokeWidth="2.5"
              strokeLinejoin="round"
            />
            <ellipse
              cx="121"
              cy="89"
              rx="8"
              ry="5"
              transform="rotate(-12 121 89)"
              fill={skin}
              stroke={ink}
              strokeWidth="2.2"
            />
          </g>
        ) : (
          <g>
            <path
              d="M76 94 L80 122 L94 122 L88 94 Z"
              fill={giFill}
              stroke={ink}
              strokeWidth="2.5"
              strokeLinejoin="round"
            />
            <rect x="80" y="120" width="16" height="5.5" rx="2.5" fill={skin} stroke={ink} strokeWidth="2" />
          </g>
        )}

        {/* Karate Gi torso */}
        <path
          d="M48 54 L92 54 L90 95 L50 95 Z"
          fill={giFill}
          stroke={ink}
          strokeWidth="2.8"
          strokeLinejoin="round"
        />
        {/* Subtle gi fold shade */}
        <path d="M51 56 L68 82 L50 93 Z" fill={giShade} opacity="0.55" />
        {/* Traditional left-over-right collar */}
        <path d="M58 54 L76 80" stroke={ink} strokeWidth="2.8" strokeLinecap="round" />
        <path d="M82 54 L70 72" stroke={ink} strokeWidth="2.8" strokeLinecap="round" />
        {/* Tiny OGKK crest dot */}
        <circle cx="80" cy="64" r="3" fill="#C6A03A" />

        {/* Obi (belt) matching player's selected belt color */}
        <rect
          x="47"
          y="78"
          width="46"
          height="9"
          rx="2.5"
          fill={obi}
          stroke={obiEdge}
          strokeWidth="1.8"
        />
        {/* Dangling belt ends */}
        <path
          d={
            punchActive
              ? 'M67 86 L58 106 L65 107 L71 87 Z'
              : kickActive
                ? 'M73 86 L84 105 L77 107 L69 87 Z'
                : 'M66 86 L61 106 L68 106 L71 87 Z'
          }
          fill={obi}
          stroke={obiEdge}
          strokeWidth="1.6"
          strokeLinejoin="round"
        />
        <path
          d={
            punchActive
              ? 'M72 86 L76 105 L82 103 L75 86 Z'
              : kickActive
                ? 'M68 86 L62 104 L68 105 L72 86 Z'
                : 'M71 86 L75 106 L81 104 L75 86 Z'
          }
          fill={obi}
          stroke={obiEdge}
          strokeWidth="1.6"
          strokeLinejoin="round"
        />
        {/* Belt knot */}
        <rect x="65" y="77" width="10" height="11" rx="2.5" fill={obi} stroke={obiEdge} strokeWidth="1.8" />

        {/* Left arm (punches out left on fist pose!) */}
        {punchActive ? (
          <g>
            <path
              d="M52 57 L20 58 L20 70 L52 70 Z"
              fill={giFill}
              stroke={ink}
              strokeWidth="2.5"
              strokeLinejoin="round"
            />
            <circle cx="17" cy="64" r="6.5" fill={skin} stroke={ink} strokeWidth="2.2" />
            <circle cx="15" cy="64" r="10" fill="none" stroke="#C6A03A" strokeWidth="2.5" opacity="0.7" />
          </g>
        ) : (
          <g>
            <path
              d="M49 56 L36 72 L46 77 L54 66 Z"
              fill={giFill}
              stroke={ink}
              strokeWidth="2.4"
              strokeLinejoin="round"
            />
            <circle cx="38" cy="75" r="5.5" fill={skin} stroke={ink} strokeWidth="2" />
          </g>
        )}

        {/* Right arm (guard chamber) */}
        <g>
          <path
            d={kickActive ? 'M91 56 L104 66 L98 75 L86 67 Z' : 'M91 56 L102 72 L92 78 L86 66 Z'}
            fill={giFill}
            stroke={ink}
            strokeWidth="2.4"
            strokeLinejoin="round"
          />
          <circle cx={kickActive ? 102 : 99} cy={kickActive ? 71 : 76} r="5.5" fill={skin} stroke={ink} strokeWidth="2" />
        </g>

        {/* Female ponytail behind head */}
        {gender === 'female' ? (
          <g>
            <path
              d={
                punchActive
                  ? 'M86 30 Q104 28 106 46 Q98 44 88 38 Z'
                  : 'M84 28 Q102 32 98 52 Q92 48 86 36 Z'
              }
              fill="#231D1A"
              stroke={ink}
              strokeWidth="2"
            />
            <circle cx="88" cy="30" r="3.5" fill="#C6A03A" stroke={ink} strokeWidth="1.2" />
          </g>
        ) : null}

        {/* Head */}
        <circle cx="70" cy="35" r="19" fill={skin} stroke={ink} strokeWidth="2.6" />

        {/* Hair */}
        {gender === 'male' ? (
          <path
            d="M51 34 C51 20, 62 14, 70 14 C79 14, 89 20, 89 34 C86 27, 80 24, 74 24 C66 24, 58 26, 51 34 Z"
            fill="#231D1A"
          />
        ) : (
          <path
            d="M51 36 C51 19, 62 14, 71 14 C81 14, 89 21, 89 36 C85 28, 79 23, 72 23 C63 23, 56 27, 51 36 Z"
            fill="#231D1A"
          />
        )}

        {/* Hachimaki (gold/navy headband) during Fever! */}
        {fever ? (
          <g>
            <path d="M51.5 29 Q70 25 88.5 29 L88.5 34 Q70 30 51.5 34 Z" fill="#C6A03A" stroke={ink} strokeWidth="1.3" />
            <path d="M88 31 L101 26 L98 36 Z" fill="#C6A03A" stroke={ink} strokeWidth="1.2" />
          </g>
        ) : null}

        {/* Facial expressions */}
        {missActive ? (
          <g stroke={ink} strokeWidth="2.4" strokeLinecap="round" fill="none">
            <path d="M59 34 L65 39 M65 34 L59 39" />
            <path d="M75 34 L81 39 M81 34 L75 39" />
            <circle cx="70" cy="45" r="2.6" fill="#7B2D26" stroke="none" />
            {/* Sweat drop */}
            <path d="M90 22 Q94 28 90 31 Q86 28 90 22 Z" fill="#60A5FA" stroke="#1E40AF" strokeWidth="1" />
          </g>
        ) : (
          <g>
            {/* Determined eyebrows */}
            <path d="M58 32 L66 34.5" stroke={ink} strokeWidth="2.4" strokeLinecap="round" />
            <path d="M82 32 L74 34.5" stroke={ink} strokeWidth="2.4" strokeLinecap="round" />
            {/* Eyes */}
            <circle cx="62.5" cy="38" r={fever ? 2.6 : 2.2} fill={ink} />
            <circle cx="77.5" cy="38" r={fever ? 2.6 : 2.2} fill={ink} />
            {/* Blush cheeks */}
            <ellipse cx="57" cy="42" rx="3" ry="1.6" fill="#E8998D" opacity="0.55" />
            <ellipse cx="83" cy="42" rx="3" ry="1.6" fill="#E8998D" opacity="0.55" />
            {/* Kiai mouth on punch/kick/fever, focused smile on idle */}
            {punchActive || kickActive || fever ? (
              <ellipse cx="70" cy="45.5" rx="4.2" ry="3.2" fill="#8E2A22" stroke={ink} strokeWidth="1.5" />
            ) : (
              <path d="M66 45 Q70 48 74 45" stroke={ink} strokeWidth="2" strokeLinecap="round" fill="none" />
            )}
          </g>
        )}
      </svg>
    </div>
  )
}
