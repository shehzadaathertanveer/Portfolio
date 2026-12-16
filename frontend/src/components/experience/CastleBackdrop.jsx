import { useId } from 'react'

const FLOOR_Y = 746
const VP = { x: 720, y: 596 }

// Perspective flagstone joints fanning out from a vanishing point behind the window.
const FLAG_JOINTS = [-300, -20, 250, 480, 720, 960, 1190, 1460, 1740].map((bottomX) => {
  const t = (FLOOR_Y - VP.y) / (900 - VP.y)
  return { x1: VP.x + (bottomX - VP.x) * t, x2: bottomX }
})

const FLAG_ROWS = [768, 796, 834, 880]

const STONES = [
  // row 1
  { x: 2, y: 2, w: 94, h: 50, fill: '#101b2d' },
  { x: 102, y: 2, w: 102, h: 50, fill: '#0d1728' },
  // row 2 (offset bond)
  { x: -46, y: 58, w: 90, h: 50, fill: '#0c1626' },
  { x: 50, y: 58, w: 104, h: 50, fill: '#111c2f' },
  { x: 160, y: 58, w: 92, h: 50, fill: '#0d1829' },
]

const CastleBackdrop = () => {
  const uid = useId().replace(/[^a-zA-Z0-9]/g, '')
  const id = (name) => `${uid}-${name}`

  return (
    <svg
      className="castle-backdrop"
      viewBox="0 0 1440 900"
      preserveAspectRatio="xMidYMid slice"
      aria-hidden="true"
      focusable="false"
    >
      <defs>
        <linearGradient id={id('wall')} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#070c17" />
          <stop offset="0.42" stopColor="#0b1322" />
          <stop offset="1" stopColor="#070c16" />
        </linearGradient>

        <pattern id={id('stone')} width="208" height="112" patternUnits="userSpaceOnUse">
          <rect width="208" height="112" fill="#070c16" />
          {STONES.map((s, i) => (
            <g key={i}>
              <rect x={s.x} y={s.y} width={s.w} height={s.h} rx="3.5" fill={s.fill} />
              <path
                d={`M ${s.x + 3} ${s.y + 1.6} H ${s.x + s.w - 3}`}
                stroke="rgba(190, 212, 245, 0.07)"
                strokeWidth="1.2"
                fill="none"
              />
              <path
                d={`M ${s.x + 3} ${s.y + s.h - 1.4} H ${s.x + s.w - 3}`}
                stroke="rgba(2, 5, 10, 0.55)"
                strokeWidth="1.4"
                fill="none"
              />
            </g>
          ))}
        </pattern>

        <radialGradient id={id('moonpool')} cx="0.5" cy="0.5" r="0.5">
          <stop offset="0" stopColor="#6f93cc" stopOpacity="0.22" />
          <stop offset="0.5" stopColor="#43618f" stopOpacity="0.1" />
          <stop offset="1" stopColor="#43618f" stopOpacity="0" />
        </radialGradient>

        <radialGradient id={id('warmpool')} cx="0.5" cy="0.5" r="0.5">
          <stop offset="0" stopColor="#d09a55" stopOpacity="0.17" />
          <stop offset="0.55" stopColor="#9c6a3a" stopOpacity="0.07" />
          <stop offset="1" stopColor="#9c6a3a" stopOpacity="0" />
        </radialGradient>

        <radialGradient id={id('stain')} cx="0.5" cy="0.5" r="0.5">
          <stop offset="0" stopColor="#03060c" stopOpacity="0.5" />
          <stop offset="1" stopColor="#03060c" stopOpacity="0" />
        </radialGradient>

        <radialGradient id={id('vignette')} cx="0.52" cy="0.44" r="0.78">
          <stop offset="0" stopColor="#03060d" stopOpacity="0" />
          <stop offset="0.62" stopColor="#03060d" stopOpacity="0.18" />
          <stop offset="1" stopColor="#020409" stopOpacity="0.82" />
        </radialGradient>

        <linearGradient id={id('floor')} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#0e1728" />
          <stop offset="0.45" stopColor="#0a111e" />
          <stop offset="1" stopColor="#05080f" />
        </linearGradient>

        <linearGradient id={id('skirting')} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#243149" />
          <stop offset="0.35" stopColor="#131d30" />
          <stop offset="1" stopColor="#070c16" />
        </linearGradient>

        <linearGradient id={id('carpet')} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#4d1322" />
          <stop offset="0.5" stopColor="#360d19" />
          <stop offset="1" stopColor="#22070f" />
        </linearGradient>

        <linearGradient id={id('carpetShade')} x1="0" y1="0" x2="1" y2="0">
          <stop offset="0" stopColor="#000" stopOpacity="0.34" />
          <stop offset="0.3" stopColor="#000" stopOpacity="0" />
          <stop offset="0.7" stopColor="#000" stopOpacity="0" />
          <stop offset="1" stopColor="#000" stopOpacity="0.38" />
        </linearGradient>

        <linearGradient id={id('archFill')} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#0a1322" stopOpacity="0.12" />
          <stop offset="1" stopColor="#04070e" stopOpacity="0.55" />
        </linearGradient>
      </defs>

      {/* stone wall */}
      <rect width="1440" height="900" fill={`url(#${id('wall')})`} />
      <rect width="1440" height={FLOOR_Y} fill={`url(#${id('stone')})`} />

      {/* aged damp patches */}
      <ellipse cx="200" cy="250" rx="280" ry="200" fill={`url(#${id('stain')})`} />
      <ellipse cx="1240" cy="340" rx="300" ry="230" fill={`url(#${id('stain')})`} />
      <ellipse cx="760" cy="90" rx="360" ry="130" fill={`url(#${id('stain')})`} />

      {/* two blind gothic arches carved into the wall */}
      <g>
        {[190, 1250].map((cx) => (
          <g key={cx} transform={`translate(${cx - 190} 0)`}>
            <path
              d="M 16 746 V 286 C 16 176 104 104 190 62 C 276 104 364 176 364 286 V 746 Z"
              fill={`url(#${id('archFill')})`}
              stroke="rgba(160, 186, 228, 0.085)"
              strokeWidth="3"
            />
            <path
              d="M 42 746 V 292 C 42 194 120 130 190 94 C 260 130 338 194 338 292 V 746"
              fill="none"
              stroke="rgba(170, 194, 234, 0.055)"
              strokeWidth="2"
            />
            <rect
              x="8"
              y="282"
              width="38"
              height="14"
              rx="2"
              fill="#121d31"
              stroke="rgba(170, 194, 234, 0.08)"
            />
            <rect
              x="334"
              y="282"
              width="38"
              height="14"
              rx="2"
              fill="#121d31"
              stroke="rgba(170, 194, 234, 0.08)"
            />
          </g>
        ))}
      </g>

      {/* moonlight pooling around the centre, candle warmth from the left hearth */}
      <ellipse cx="742" cy="370" rx="470" ry="420" fill={`url(#${id('moonpool')})`} />
      <ellipse cx="110" cy="720" rx="540" ry="380" fill={`url(#${id('warmpool')})`} />

      {/* stone floor */}
      <rect x="0" y={FLOOR_Y} width="1440" height={900 - FLOOR_Y} fill={`url(#${id('floor')})`} />

      {/* flagstone perspective joints */}
      <g stroke="#04070e" strokeWidth="2.2" opacity="0.85">
        {FLAG_JOINTS.map((joint) => (
          <line key={joint.x2} x1={joint.x1} y1={FLOOR_Y} x2={joint.x2} y2="900" />
        ))}
        {FLAG_ROWS.map((y) => (
          <line key={y} x1="0" y1={y} x2="1440" y2={y} />
        ))}
      </g>
      <g stroke="rgba(165, 190, 230, 0.07)" strokeWidth="1">
        {FLAG_JOINTS.map((joint) => (
          <line
            key={joint.x2}
            x1={joint.x1 + 2}
            y1={FLOOR_Y}
            x2={joint.x2 + 3}
            y2="900"
          />
        ))}
        {FLAG_ROWS.map((y) => (
          <line key={y} x1="0" y1={y - 2} x2="1440" y2={y - 2} />
        ))}
      </g>

      {/* cool reflection of the window on the flagstones */}
      <ellipse cx="726" cy="788" rx="286" ry="46" fill="rgba(128, 164, 232, 0.07)" />

      {/* skirting stone + gilt inlay along the wall */}
      <rect x="0" y="726" width="1440" height="20" fill={`url(#${id('skirting')})`} />
      <line x1="0" y1="727.5" x2="1440" y2="727.5" stroke="rgba(200, 220, 250, 0.16)" strokeWidth="1.5" />
      <line x1="0" y1="735" x2="1440" y2="735" stroke="rgba(200, 169, 106, 0.32)" strokeWidth="1.2" />
      <rect x="0" y="746" width="1440" height="7" fill="#000" opacity="0.28" />

      {/* heraldic runner leading from the sill to the viewer */}
      <g>
        <path d="M 620 746 L 822 746 L 1010 900 L 430 900 Z" fill={`url(#${id('carpet')})`} />
        <path d="M 620 746 L 822 746 L 1010 900 L 430 900 Z" fill={`url(#${id('carpetShade')})`} />
        <path
          d="M 632 746 L 459 900 M 810 746 L 981 900"
          stroke="#c8a96a"
          strokeOpacity="0.55"
          strokeWidth="3"
          fill="none"
        />
        <path
          d="M 649 746 L 490 900 M 793 746 L 950 900"
          stroke="#c8a96a"
          strokeOpacity="0.24"
          strokeWidth="1.2"
          fill="none"
        />
        {/* woven gilt motifs, growing toward the viewer */}
        <g fill="none" stroke="#c8a96a" strokeLinejoin="round">
          <path
            d="M 720 762 L 743 787 L 720 813 L 697 787 Z"
            strokeOpacity="0.42"
            strokeWidth="1.7"
          />
          <circle cx="720" cy="787" r="4.2" fill="#c8a96a" fillOpacity="0.36" stroke="none" />
          <path
            d="M 720 833 L 755 866 L 720 899 L 685 866 Z"
            strokeOpacity="0.38"
            strokeWidth="2"
          />
          <path
            d="M 720 847 L 740 866 L 720 885 L 700 866 Z"
            strokeOpacity="0.26"
            strokeWidth="1.4"
          />
          <circle cx="720" cy="866" r="5" fill="#c8a96a" fillOpacity="0.3" stroke="none" />
        </g>
        {/* fringe along top edge */}
        <path
          d="M 622 748 H 820"
          stroke="#c8a96a"
          strokeOpacity="0.5"
          strokeWidth="5"
          strokeDasharray="1.4 5"
        />
      </g>

      {/* darkness gathering at the corners */}
      <rect width="1440" height="900" fill={`url(#${id('vignette')})`} />
    </svg>
  )
}

export default CastleBackdrop
