import { useId } from 'react'
import { createRandom } from '../../utils/random'

const random = createRandom(57)

const GLASS_PATH =
  'M 150 612 L 150 322 C 150 222 214 156 300 104 C 386 156 450 222 450 322 L 450 612 Z'
const OUTER_ARCH =
  'M 62 706 L 62 318 C 62 168 186 82 300 42 C 414 82 538 168 538 318 L 538 706 Z'
const ARCH_BAND =
  'M 106 634 L 106 320 C 106 196 220 118 300 74 C 380 118 494 196 494 320 L 494 634'
const GLASS_REVEAL =
  'M 141 614 L 141 322 C 141 214 208 146 300 91 C 392 146 459 214 459 322 L 459 614'

const STARS = []
while (STARS.length < 32) {
  const x = 164 + random() * 272
  const y = 150 + random() * 310
  if (Math.hypot(x - 370, y - 306) < 62) continue
  if (Math.hypot(x - 300, y - 194) < 58) continue
  STARS.push({
    id: STARS.length,
    x: Number(x.toFixed(1)),
    y: Number(y.toFixed(1)),
    r: Number((0.5 + random() * 1.05).toFixed(2)),
    duration: Number((2.4 + random() * 3.2).toFixed(2)),
    delay: Number((random() * 4).toFixed(2)),
    warm: random() > 0.6,
  })
}

const FIREFLIES = Array.from({ length: 12 }, (_, id) => ({
  id,
  cx: Number((172 + random() * 256).toFixed(1)),
  cy: Number((170 + random() * 300).toFixed(1)),
  r: Number((1.4 + random() * 1.1).toFixed(2)),
  fx: Math.round((random() - 0.5) * 84),
  fy: Math.round((random() - 0.5) * 78),
  fd: Number((5 + random() * 4).toFixed(2)),
  fdelay: Number((random() * 6).toFixed(2)),
}))

const ROSE_SPOKES = [0, 60, 120, 180, 240, 300].map((deg) => {
  const rad = (deg * Math.PI) / 180
  return {
    x1: Number((300 + Math.cos(rad) * 15).toFixed(2)),
    y1: Number((194 + Math.sin(rad) * 15).toFixed(2)),
    x2: Number((300 + Math.cos(rad) * 36).toFixed(2)),
    y2: Number((194 + Math.sin(rad) * 36).toFixed(2)),
  }
})

// Stained-glass petals inside the rose wheel (sapphire, amber, garnet).
const PANE_FILLS = ['#3d63a8', '#d0a35c', '#7c2a3c', '#3d63a8', '#d0a35c', '#7c2a3c']
const ROSE_PANES = PANE_FILLS.map((fill, i) => {
  const a1 = ((i * 60 - 90) * Math.PI) / 180
  const a2 = (((i + 1) * 60 - 90) * Math.PI) / 180
  const r = 36
  const x1 = Number((300 + Math.cos(a1) * r).toFixed(2))
  const y1 = Number((194 + Math.sin(a1) * r).toFixed(2))
  const x2 = Number((300 + Math.cos(a2) * r).toFixed(2))
  const y2 = Number((194 + Math.sin(a2) * r).toFixed(2))
  return {
    fill,
    d: `M 300 194 L ${x1} ${y1} A ${r} ${r} 0 0 1 ${x2} ${y2} Z`,
  }
})

/**
 * A tall gothic castle window: stone voussoirs, carved columns, leaded glass,
 * tracery rose and twin casement sashes that swing open on click.
 */
const WindowScene = ({ open, onToggle }) => {
  const uid = useId().replace(/[^a-zA-Z0-9]/g, '')
  const id = (name) => `${uid}-${name}`

  const handleKeyDown = (event) => {
    if (event.key === 'Enter' || event.key === ' ') {
      event.preventDefault()
      onToggle()
    }
  }

  return (
    <svg
      className="scene-svg window-svg"
      viewBox="0 0 600 780"
      aria-label="A gothic castle window looking out at the moonlit night"
      xmlns="http://www.w3.org/2000/svg"
    >
      <defs>
        <linearGradient id={id('sky')} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#040919" />
          <stop offset="0.42" stopColor="#0b1c3a" />
          <stop offset="0.8" stopColor="#1b375f" />
          <stop offset="1" stopColor="#2d4d76" />
        </linearGradient>
        <radialGradient id={id('moonGlow')} cx="0.5" cy="0.5" r="0.5">
          <stop offset="0" stopColor="#f8ecd2" stopOpacity="0.55" />
          <stop offset="0.35" stopColor="#cfd9ea" stopOpacity="0.2" />
          <stop offset="1" stopColor="#cfd9ea" stopOpacity="0" />
        </radialGradient>
        <radialGradient id={id('moon')} cx="0.36" cy="0.34" r="0.8">
          <stop offset="0" stopColor="#fffaf0" />
          <stop offset="0.55" stopColor="#f0e1c0" />
          <stop offset="1" stopColor="#c7ad7e" />
        </radialGradient>
        <linearGradient id={id('haze')} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#9cb8de" stopOpacity="0" />
          <stop offset="1" stopColor="#9cb8de" stopOpacity="0.26" />
        </linearGradient>
        <radialGradient id={id('openGlow')} cx="0.5" cy="0.5" r="0.5">
          <stop offset="0" stopColor="#b9d0f5" stopOpacity="0.26" />
          <stop offset="0.6" stopColor="#6f93c8" stopOpacity="0.1" />
          <stop offset="1" stopColor="#6f93c8" stopOpacity="0" />
        </radialGradient>

        {/* castle stone */}
        <linearGradient id={id('stoneOuter')} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#2c3c58" />
          <stop offset="0.45" stopColor="#19253d" />
          <stop offset="1" stopColor="#0c1424" />
        </linearGradient>
        <linearGradient id={id('stoneArch')} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#3a4c6b" />
          <stop offset="0.5" stopColor="#22314b" />
          <stop offset="1" stopColor="#131d31" />
        </linearGradient>
        <linearGradient id={id('stoneColumn')} x1="0" y1="0" x2="1" y2="0">
          <stop offset="0" stopColor="#0b1220" />
          <stop offset="0.28" stopColor="#2b3a56" />
          <stop offset="0.55" stopColor="#25334e" />
          <stop offset="0.82" stopColor="#131d31" />
          <stop offset="1" stopColor="#070c17" />
        </linearGradient>
        <linearGradient id={id('stoneCap')} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#42567a" />
          <stop offset="0.45" stopColor="#26354f" />
          <stop offset="1" stopColor="#121b2e" />
        </linearGradient>
        <linearGradient id={id('sillTop')} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#4a5f82" />
          <stop offset="0.55" stopColor="#2c3d5a" />
          <stop offset="1" stopColor="#1a2740" />
        </linearGradient>
        <linearGradient id={id('sillFront')} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#22314c" />
          <stop offset="0.5" stopColor="#141f35" />
          <stop offset="1" stopColor="#080e1b" />
        </linearGradient>
        <linearGradient id={id('tracery')} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#41567a" />
          <stop offset="0.5" stopColor="#273753" />
          <stop offset="1" stopColor="#162238" />
        </linearGradient>
        <linearGradient id={id('rod')} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#f0d9a6" />
          <stop offset="0.45" stopColor="#b28c50" />
          <stop offset="1" stopColor="#5c431f" />
        </linearGradient>
        <linearGradient id={id('handle')} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#f0dcae" />
          <stop offset="0.5" stopColor="#c8a96a" />
          <stop offset="1" stopColor="#7c6134" />
        </linearGradient>
        <linearGradient id={id('sashSheen')} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#ffffff" stopOpacity="0.1" />
          <stop offset="0.6" stopColor="#ffffff" stopOpacity="0.02" />
          <stop offset="1" stopColor="#ffffff" stopOpacity="0" />
        </linearGradient>

        <radialGradient id={id('roseGlass')} cx="0.5" cy="0.5" r="0.5">
          <stop offset="0" stopColor="#ffe9bf" stopOpacity="0.95" />
          <stop offset="0.55" stopColor="#d2a35a" stopOpacity="0.82" />
          <stop offset="1" stopColor="#6f4a27" stopOpacity="0.9" />
        </radialGradient>
        <clipPath id={id('roseClip')}>
          <circle cx="300" cy="194" r="37" />
        </clipPath>
        <clipPath id={id('glassClip')}>
          <path d={GLASS_PATH} />
        </clipPath>

        {/* leaded diamond panes */}
        <pattern id={id('lead')} width="34" height="34" patternUnits="userSpaceOnUse">
          <path
            d="M 17 1 L 33 17 L 17 33 L 1 17 Z"
            fill="none"
            stroke="rgba(188, 212, 248, 0.34)"
            strokeWidth="0.9"
          />
        </pattern>

        <filter id={id('soft')} x="-30%" y="-30%" width="160%" height="160%">
          <feGaussianBlur stdDeviation="8" />
        </filter>
        <filter id={id('blur2')} x="-40%" y="-40%" width="180%" height="180%">
          <feGaussianBlur stdDeviation="2.2" />
        </filter>
        <filter id={id('blur5')} x="-30%" y="-30%" width="160%" height="160%">
          <feGaussianBlur stdDeviation="5" />
        </filter>
      </defs>

      {/* rod above the arch */}
      <rect x="24" y="25" width="552" height="9" rx="4.5" fill={`url(#${id('rod')})`} />
      <rect x="24" y="27" width="552" height="2" rx="1" fill="#fff3d4" opacity="0.35" />
      <circle cx="21" cy="29.5" r="8.5" fill={`url(#${id('rod')})`} />
      <circle cx="579" cy="29.5" r="8.5" fill={`url(#${id('rod')})`} />
      <circle cx="21" cy="29.5" r="3" fill="#6b5127" opacity="0.6" />
      <circle cx="579" cy="29.5" r="3" fill="#6b5127" opacity="0.6" />

      {/* stone surround drop shadow */}
      <path d={OUTER_ARCH} fill="#02050b" opacity="0.85" filter={`url(#${id('soft')})`} transform="translate(0 8)" />

      {/* stone surround */}
      <path d={OUTER_ARCH} fill={`url(#${id('stoneOuter')})`} />

      {/* carved voussoir band following the arch */}
      <path d={ARCH_BAND} fill="none" stroke={`url(#${id('stoneArch')})`} strokeWidth="46" />
      <path
        d={ARCH_BAND}
        fill="none"
        stroke="#050912"
        strokeWidth="46"
        strokeDasharray="2.6 41"
        opacity="0.55"
      />
      {/* outer rim light */}
      <path d={OUTER_ARCH} fill="none" stroke="rgba(200, 220, 250, 0.16)" strokeWidth="1.6" />
      <path
        d="M 82 706 L 82 320 C 82 184 196 104 300 62 C 404 104 518 184 518 320 L 518 706"
        fill="none"
        stroke="rgba(4, 8, 16, 0.55)"
        strokeWidth="2"
      />

      {/* masonry joints on the flat jambs */}
      <g stroke="rgba(4, 8, 16, 0.5)" strokeWidth="2.4">
        {[388, 452, 516, 580].map((y) => (
          <g key={y}>
            <line x1="112" y1={y} x2="148" y2={y} />
            <line x1="452" y1={y} x2="488" y2={y} />
          </g>
        ))}
      </g>

      {/* dark reveal around the glass */}
      <path d={GLASS_REVEAL} fill="none" stroke="#050912" strokeWidth="11" />

      {/* ---------------- night seen through the glass ---------------- */}
      <g clipPath={`url(#${id('glassClip')})`}>
        <rect x="140" y="90" width="320" height="530" fill={`url(#${id('sky')})`} />
        <rect
          className={`sky-bloom ${open ? 'is-on' : ''}`}
          x="140"
          y="90"
          width="320"
          height="530"
          fill={`url(#${id('openGlow')})`}
        />

        {STARS.map((star) => (
          <circle
            key={star.id}
            cx={star.x}
            cy={star.y}
            r={star.r}
            fill={star.warm ? '#f1d9a6' : '#dbe6f7'}
            className="star-twinkle"
            style={{ '--twinkle-duration': `${star.duration}s`, '--twinkle-delay': `${star.delay}s` }}
          />
        ))}

        {/* moon in the right-hand light */}
        <circle cx="370" cy="302" r="98" fill={`url(#${id('moonGlow')})`} />
        <circle cx="370" cy="302" r="30" fill={`url(#${id('moon')})`} />
        <circle cx="360" cy="295" r="4.6" fill="#c7ad7e" opacity="0.3" />
        <circle cx="379" cy="309" r="6.4" fill="#c7ad7e" opacity="0.24" />
        <circle cx="374" cy="288" r="2.8" fill="#c7ad7e" opacity="0.26" />
        <circle cx="382" cy="296" r="2.2" fill="#c7ad7e" opacity="0.2" />

        {/* drifting clouds */}
        <g className="cloud-drift" style={{ '--cloud-duration': '24s' }}>
          <ellipse cx="248" cy="288" rx="76" ry="11" fill="#a9bfe0" opacity="0.15" filter={`url(#${id('blur2')})`} />
          <ellipse cx="292" cy="300" rx="52" ry="7" fill="#a9bfe0" opacity="0.11" filter={`url(#${id('blur2')})`} />
        </g>
        <g className="cloud-drift" style={{ '--cloud-duration': '31s', '--cloud-delay': '-7s' }}>
          <ellipse cx="366" cy="392" rx="66" ry="9" fill="#a9bfe0" opacity="0.14" filter={`url(#${id('blur2')})`} />
          <ellipse cx="200" cy="418" rx="58" ry="8" fill="#a9bfe0" opacity="0.09" filter={`url(#${id('blur2')})`} />
        </g>

        {/* distant ridge + a far castle silhouette */}
        <path
          d="M 140 512 L 162 486 L 182 498 L 204 468 L 226 490 L 246 476 L 268 492 L 290 470 L 316 490 L 342 462 L 362 480 L 386 456 L 408 478 L 430 464 L 460 486 L 460 620 L 140 620 Z"
          fill="#081429"
        />
        <path
          d="M 132 548 L 156 524 L 180 538 L 198 514 L 222 534 L 250 512 L 272 530 L 302 506 L 334 528 L 356 512 L 380 532 L 404 510 L 432 530 L 462 508 L 462 620 L 132 620 Z"
          fill="#050c1b"
        />
        <g fill="#071022">
          <rect x="196" y="486" width="14" height="34" />
          <polygon points="193,486 203,470 213,486" />
          <rect x="208" y="498" width="22" height="22" />
          <rect x="226" y="490" width="10" height="30" />
          <polygon points="224,490 231,478 238,490" />
        </g>
        <g fill="#e9bf76">
          <rect x="201" y="494" width="2.2" height="3.4" opacity="0.8" />
          <rect x="216" y="505" width="2.2" height="3.4" opacity="0.65" />
          <rect x="230" y="498" width="2" height="3.2" opacity="0.7" />
        </g>

        <rect x="140" y="420" width="320" height="192" fill={`url(#${id('haze')})`} />

        {/* leading came lines */}
        <rect
          x="140"
          y="90"
          width="320"
          height="530"
          fill={`url(#${id('lead')})`}
          opacity="0.62"
        />

        {/* fireflies wake when the sashes open */}
        <g className={`fireflies ${open ? 'is-on' : ''}`}>
          {FIREFLIES.map((fly) => (
            <g
              key={fly.id}
              className="firefly"
              style={{
                '--fx': `${fly.fx}px`,
                '--fy': `${fly.fy}px`,
                '--fd': `${fly.fd}s`,
                '--fdelay': `${fly.fdelay}s`,
              }}
            >
              <circle cx={fly.cx} cy={fly.cy} r={fly.r * 3.4} fill="#ffe08a" opacity="0.18" />
              <circle cx={fly.cx} cy={fly.cy} r={fly.r} fill="#ffe08a" />
            </g>
          ))}
        </g>
      </g>

      {/* ---------------- fixed stone tracery ---------------- */}
      <g fill="none" stroke={`url(#${id('tracery')})`} strokeLinejoin="round">
        {/* rose wheel: jewelled stained glass under stone tracery */}
        <g clipPath={`url(#${id('roseClip')})`}>
          <circle cx="300" cy="194" r="37" fill={`url(#${id('roseGlass')})`} />
          {ROSE_PANES.map((pane, i) => (
            <path key={i} d={pane.d} fill={pane.fill} opacity="0.62" />
          ))}
          <circle cx="300" cy="194" r="37" fill="none" stroke="rgba(6, 10, 20, 0.55)" strokeWidth="7" />
        </g>

        {/* two pointed lancet lights */}
        <path
          d="M 150 346 C 150 286 182 254 222 244 C 262 254 294 286 294 346"
          strokeWidth="13"
        />
        <path
          d="M 450 346 C 450 286 418 254 378 244 C 338 254 306 286 306 346"
          strokeWidth="13"
        />
        {/* rose wheel frame */}
        <circle cx="300" cy="194" r="43" strokeWidth="12" />
        <circle cx="300" cy="194" r="17" strokeWidth="4.6" />
        {ROSE_SPOKES.map((s, i) => (
          <line
            key={i}
            x1={s.x1}
            y1={s.y1}
            x2={s.x2}
            y2={s.y2}
            strokeWidth="4.4"
            strokeLinecap="round"
          />
        ))}
      </g>
      {/* crisp highlight along the upper-left of the tracery */}
      <g fill="none" stroke="rgba(226, 238, 255, 0.14)" strokeWidth="1.3">
        <path d="M 150 346 C 150 286 182 254 222 244" />
        <path d="M 306 346 C 306 286 338 254 378 244" />
        <circle cx="300" cy="194" r="49" strokeDasharray="122 240" transform="rotate(-140 300 194)" />
      </g>

      {/* central mullion (revealed as the casements swing open) */}
      <rect x="291" y="326" width="18" height="288" fill={`url(#${id('tracery')})`} />
      <rect x="291.5" y="330" width="3" height="280" fill="rgba(226, 238, 255, 0.12)" />
      <rect x="282" y="560" width="36" height="16" rx="2.5" fill={`url(#${id('tracery')})`} />
      <rect x="282" y="576" width="36" height="8" rx="2" fill="#131d31" />
      <rect x="285" y="318" width="30" height="12" rx="2.5" fill={`url(#${id('tracery')})`} />

      {/* carvings where the tracery meets the glass edge */}
      <g fill={`url(#${id('tracery')})`}>
        <rect x="142" y="340" width="18" height="14" rx="2" />
        <rect x="440" y="340" width="18" height="14" rx="2" />
      </g>

      {/* ---------------- casement sashes (the two lower lights) ---------------- */}
      <g className={`window-sash sash-left ${open ? 'is-open' : ''}`}>
        <path
          d="M 150 612 L 150 346 C 150 286 182 254 222 244 C 262 254 294 286 294 346 L 294 612 Z"
          fill="rgba(150, 190, 255, 0.085)"
          stroke="#22314c"
          strokeWidth="7"
          strokeLinejoin="round"
        />
        <path
          d="M 154 606 L 154 348 C 154 292 184 262 222 252"
          fill="none"
          stroke="rgba(222, 236, 255, 0.18)"
          strokeWidth="1.4"
        />
        {/* transom bar */}
        <rect x="153" y="446" width="138" height="7" fill="#22314c" />
        <rect x="153" y="446" width="138" height="1.6" fill="rgba(220, 234, 255, 0.16)" />
        {/* glass sheen */}
        <path
          d="M 164 604 L 176 336 L 206 300 L 194 604 Z"
          fill={`url(#${id('sashSheen')})`}
        />
        <path d="M 218 604 L 230 316 L 246 286 L 234 604 Z" fill={`url(#${id('sashSheen')})`} opacity="0.7" />
        {/* gilt latch */}
        <rect x="281" y="414" width="7" height="24" rx="3.5" fill={`url(#${id('handle')})`} />
        <circle cx="284.5" cy="419" r="2.6" fill="#f6e5bd" opacity="0.6" />
      </g>

      <g className={`window-sash sash-right ${open ? 'is-open' : ''}`}>
        <path
          d="M 450 612 L 450 346 C 450 286 418 254 378 244 C 338 254 306 286 306 346 L 306 612 Z"
          fill="rgba(150, 190, 255, 0.085)"
          stroke="#22314c"
          strokeWidth="7"
          strokeLinejoin="round"
        />
        <path
          d="M 446 606 L 446 348 C 446 292 416 262 378 252"
          fill="none"
          stroke="rgba(222, 236, 255, 0.18)"
          strokeWidth="1.4"
        />
        <rect x="309" y="446" width="138" height="7" fill="#22314c" />
        <rect x="309" y="446" width="138" height="1.6" fill="rgba(220, 234, 255, 0.16)" />
        <path
          d="M 436 604 L 424 336 L 394 300 L 406 604 Z"
          fill={`url(#${id('sashSheen')})`}
        />
        <path d="M 382 604 L 370 316 L 354 286 L 366 604 Z" fill={`url(#${id('sashSheen')})`} opacity="0.7" />
        <rect x="312" y="414" width="7" height="24" rx="3.5" fill={`url(#${id('handle')})`} />
        <circle cx="315.5" cy="419" r="2.6" fill="#f6e5bd" opacity="0.6" />
      </g>

      {/* ---------------- carved columns ---------------- */}
      {/* left */}
      <g>
        <rect x="38" y="326" width="88" height="16" rx="2.5" fill={`url(#${id('stoneCap')})`} />
        <rect x="38" y="326" width="88" height="2" rx="1" fill="rgba(226, 238, 255, 0.22)" />
        <rect x="46" y="342" width="72" height="10" rx="2" fill="#1b2840" />
        <rect x="54" y="352" width="56" height="326" fill={`url(#${id('stoneColumn')})`} />
        <line x1="70" y1="358" x2="70" y2="672" stroke="rgba(3, 6, 12, 0.5)" strokeWidth="2.4" />
        <line x1="85" y1="358" x2="85" y2="672" stroke="rgba(3, 6, 12, 0.45)" strokeWidth="2.4" />
        <line x1="100" y1="358" x2="100" y2="672" stroke="rgba(3, 6, 12, 0.5)" strokeWidth="2.4" />
        <line x1="60" y1="358" x2="60" y2="672" stroke="rgba(220, 234, 255, 0.12)" strokeWidth="1.6" />
        <rect x="46" y="678" width="72" height="12" rx="2" fill={`url(#${id('stoneCap')})`} />
        <rect x="38" y="690" width="88" height="18" rx="2.5" fill="#121c2f" />
        <rect x="38" y="690" width="88" height="2" rx="1" fill="rgba(226, 238, 255, 0.14)" />
      </g>
      {/* right */}
      <g>
        <rect x="474" y="326" width="88" height="16" rx="2.5" fill={`url(#${id('stoneCap')})`} />
        <rect x="474" y="326" width="88" height="2" rx="1" fill="rgba(226, 238, 255, 0.22)" />
        <rect x="482" y="342" width="72" height="10" rx="2" fill="#1b2840" />
        <rect x="490" y="352" width="56" height="326" fill={`url(#${id('stoneColumn')})`} />
        <line x1="506" y1="358" x2="506" y2="672" stroke="rgba(3, 6, 12, 0.5)" strokeWidth="2.4" />
        <line x1="521" y1="358" x2="521" y2="672" stroke="rgba(3, 6, 12, 0.45)" strokeWidth="2.4" />
        <line x1="536" y1="358" x2="536" y2="672" stroke="rgba(3, 6, 12, 0.5)" strokeWidth="2.4" />
        <line x1="496" y1="358" x2="496" y2="672" stroke="rgba(220, 234, 255, 0.12)" strokeWidth="1.6" />
        <rect x="482" y="678" width="72" height="12" rx="2" fill={`url(#${id('stoneCap')})`} />
        <rect x="474" y="690" width="88" height="18" rx="2.5" fill="#121c2f" />
        <rect x="474" y="690" width="88" height="2" rx="1" fill="rgba(226, 238, 255, 0.14)" />
      </g>

      {/* keystone with a gilt star */}
      <g>
        <path d="M 285 34 L 315 34 L 311 88 L 289 88 Z" fill="#34465f" stroke="#0a111f" strokeWidth="1.6" />
        <path d="M 300 48 L 304 60 L 315 64 L 304 68 L 300 80 L 296 68 L 285 64 L 296 60 Z" fill="#c8a96a" opacity="0.7" />
      </g>

      {/* deep stone sill */}
      <g>
        <path
          d="M 142 696 L 142 730 C 142 746 172 746 180 730 L 190 696 Z"
          fill="#0c1424"
          stroke="rgba(180, 202, 238, 0.1)"
          strokeWidth="1.2"
        />
        <path
          d="M 458 696 L 458 730 C 458 746 428 746 420 730 L 410 696 Z"
          fill="#0c1424"
          stroke="rgba(180, 202, 238, 0.1)"
          strokeWidth="1.2"
        />
        <path d="M 16 696 H 584 V 742 H 16 Z" fill="#050912" opacity="0.45" filter={`url(#${id('blur5')})`} />
        <rect x="16" y="674" width="568" height="24" rx="2" fill={`url(#${id('sillFront')})`} />
        <path d="M 34 650 H 566 L 584 674 H 16 Z" fill={`url(#${id('sillTop')})`} />
        <line x1="34" y1="650.8" x2="566" y2="650.8" stroke="rgba(230, 240, 255, 0.32)" strokeWidth="1.4" />
        <line x1="16" y1="674.8" x2="584" y2="674.8" stroke="rgba(230, 240, 255, 0.16)" strokeWidth="1.2" />
        <line x1="92" y1="686" x2="508" y2="686" stroke="rgba(200, 169, 106, 0.28)" strokeWidth="1.2" />
        <path d="M 16 698 H 584 V 716 H 16 Z" fill="#000" opacity="0.35" filter={`url(#${id('blur5')})`} />
      </g>

      {/* entire glass is the toggle target */}
      <path
        className="window-hit"
        d={GLASS_PATH}
        fill="transparent"
        role="button"
        tabIndex={0}
        aria-label={open ? 'Close the window' : 'Open the window'}
        onClick={onToggle}
        onKeyDown={handleKeyDown}
      />
    </svg>
  )
}

export default WindowScene
