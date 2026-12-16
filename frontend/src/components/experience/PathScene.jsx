import { createRandom } from '../../utils/random'

const starRandom = createRandom(21)
const STARS = Array.from({ length: 40 }, (_, id) => ({
  id,
  left: starRandom() * 100,
  top: starRandom() * 72,
  size: 2 + Math.floor(starRandom() * 2) * 2,
  duration: 2.4 + starRandom() * 3.2,
  delay: starRandom() * 3.5,
  warm: starRandom() > 0.6,
}))

const DUST = Array.from({ length: 10 }, (_, id) => ({
  id,
  left: 42 + starRandom() * 16,
  size: 2 + Math.floor(starRandom() * 3) * 2,
  delay: starRandom() * 0.9,
  gold: starRandom() > 0.45,
}))

const PALETTE = {
  K: '#3a2012',
  d: '#a85a29',
  O: '#e08a45',
  o: '#f4ac60',
  W: '#fbeed7',
}

// Cat seen from behind, running toward the light (22 × 24 logical pixels).
const BACK_ROWS = [
  '......KK........KK......',
  '.....KOOK......KOOK.....',
  '.....KOOOK....KOOOK.....',
  '....KOOOOOKKKKOOOOOK....',
  '....KOOdOOOOOOOOdOOK....',
  '....KOOOdOOOOOOdOOOK....',
  '....KOOOOOdOOdOOOOOK....',
  '.....KOOOOOOOOOOOOK.....',
  '......KOOoOOOOoOOOK.....',
  '.......KOOOOOOOOK.......',
  '......KOOOOOOOOOOK......',
  '.....KOOdOOOOOOdOOK.....',
  '.....KOOdOOOOOOdOOK.....',
  '.....KOOdOOOOOOdOOK.....',
  '.....KOOdOOOOOOdOOK.....',
  '.....KOOdOOOOOOdOOK.....',
  '......KOOOOOOOOOOK......',
  '......KOOOKKKKOOOK......',
  '.....KOOOK....KOOOK.....',
  '.....KOOK......KOOK.....',
  '.....KOOK......KOOK.....',
  '....KOOOK......KOOOK....',
  '....KWWWK......KWWWK....',
  '....KKKKK......KKKKK....',
]

const BACK_RUNS = []
BACK_ROWS.forEach((row, y) => {
  let x = 0
  while (x < row.length) {
    const ch = row[x]
    if (ch === '.') {
      x += 1
      continue
    }
    let end = x + 1
    while (end < row.length && row[end] === ch) end += 1
    BACK_RUNS.push({ x, y, w: end - x, fill: PALETTE[ch] })
    x = end
  }
})

// Stepped tail curling up on the right side.
const TAIL_STEPS = [
  [18, 16],
  [20, 15],
  [21, 13],
  [21, 11],
  [21, 9],
  [20, 7],
  [19, 5],
  [17, 4],
]

const CatBack = () => (
  <svg
    viewBox="0 0 26 25"
    className="h-full w-full"
    shapeRendering="crispEdges"
    aria-hidden="true"
    xmlns="http://www.w3.org/2000/svg"
  >
    <g className="path-tail">
      {TAIL_STEPS.map(([x, y]) => (
        <g key={`${x}-${y}`}>
          <rect x={x} y={y} width="4" height="3" fill="#3a2012" />
          <rect x={x + 1} y={y + 1} width="2" height="1" fill="#f4ac60" />
          <rect x={x + 1} y={y} width="1" height="1" fill="#e08a45" />
        </g>
      ))}
      <rect x="16" y="2" width="4" height="4" fill="#3a2012" />
      <rect x="17" y="3" width="2" height="2" fill="#fbeed7" />
    </g>
    {BACK_RUNS.map((run, index) => (
      <rect key={index} x={run.x} y={run.y} width={run.w} height="1" fill={run.fill} />
    ))}
  </svg>
)

const PathScene = () => (
    <div className="path-scene fixed inset-0 z-40 overflow-hidden bg-[#050915]">
      {/* opening bloom that fades out of the meltdown */}
      <div className="path-flash pointer-events-none absolute inset-0 z-30 bg-[#fff8ec]" aria-hidden="true" />
      {/* Moonlit night gradient with a pale gold horizon */}
    <div
      className="absolute inset-0"
      aria-hidden="true"
      style={{
        background:
          'radial-gradient(ellipse 42% 30% at 50% 32%, rgba(255, 246, 224, 0.55), rgba(242, 224, 180, 0.16) 45%, transparent 74%), radial-gradient(ellipse 46% 44% at 50% 42%, rgba(126, 152, 206, 0.16), transparent 72%), linear-gradient(180deg, #060a18 0%, #0b1326 46%, #101a30 72%, #070b14 100%)',
      }}
    />

    {/* Pixel stars */}
    <div className="absolute inset-0" aria-hidden="true">
      {STARS.map((star) => (
        <span
          key={star.id}
          className="star-twinkle absolute block"
          style={{
            left: `${star.left}%`,
            top: `${star.top}%`,
            width: star.size,
            height: star.size,
            background: star.warm ? '#efd9a4' : '#dbe6f7',
            '--twinkle-duration': `${star.duration}s`,
            '--twinkle-delay': `${star.delay}s`,
          }}
        />
      ))}
    </div>

    {/* The ivory path into the distance */}
    <svg
      className="absolute inset-0 h-full w-full"
      viewBox="0 0 1000 700"
      preserveAspectRatio="xMidYMid slice"
      aria-hidden="true"
    >
      <defs>
        <linearGradient id="path-fill" x1="0" y1="1" x2="0" y2="0">
          <stop offset="0%" stopColor="#f4efe4" />
          <stop offset="55%" stopColor="#f7f1e3" />
          <stop offset="100%" stopColor="#fffaf0" />
        </linearGradient>
        <linearGradient id="path-edge" x1="0" y1="1" x2="0" y2="0">
          <stop offset="0%" stopColor="#c8a96a" stopOpacity="0.55" />
          <stop offset="55%" stopColor="#e6d2a4" stopOpacity="0.35" />
          <stop offset="100%" stopColor="#fff8ea" stopOpacity="0.1" />
        </linearGradient>
        <radialGradient id="path-spill" cx="0.5" cy="0.5" r="0.5">
          <stop offset="0%" stopColor="#fff6e0" stopOpacity="0.34" />
          <stop offset="60%" stopColor="#e6d2a4" stopOpacity="0.08" />
          <stop offset="100%" stopColor="#e6d2a4" stopOpacity="0" />
        </radialGradient>
        <filter id="path-glow" x="-40%" y="-40%" width="180%" height="180%">
          <feGaussianBlur stdDeviation="15" result="blur" />
          <feMerge>
            <feMergeNode in="blur" />
            <feMergeNode in="SourceGraphic" />
          </feMerge>
        </filter>
      </defs>

      <ellipse cx="500" cy="290" rx="360" ry="230" fill="url(#path-spill)" />

      {/* thin golden thread along the path edge */}
      <path
        className="path-ribbon"
        d="M 286 720
           C 336 598, 506 590, 528 500
           C 544 430, 416 400, 434 340
           C 444 298, 494 280, 502 232
           L 516 232
           C 526 282, 590 296, 582 346
           C 572 416, 650 440, 632 516
           C 610 622, 650 652, 696 720 Z"
        fill="none"
        stroke="url(#path-edge)"
        strokeWidth="12"
        style={{ animationDelay: '0.08s' }}
      />

      <path
        className="path-ribbon"
        d="M 300 720
           C 348 600, 514 590, 536 500
           C 551 430, 426 400, 442 340
           C 451 298, 498 280, 506 235
           L 514 235
           C 522 280, 580 296, 574 345
           C 566 415, 640 440, 624 515
           C 604 620, 640 652, 684 720 Z"
        fill="url(#path-fill)"
        filter="url(#path-glow)"
      />

      {/* soft inner highlight */}
      <path
        className="path-ribbon"
        d="M 500 700
           C 480 610, 578 580, 568 500
           C 558 440, 462 400, 470 340
           C 476 300, 506 286, 510 240"
        fill="none"
        stroke="rgba(255, 255, 255, 0.9)"
        strokeWidth="4"
        strokeLinecap="round"
        style={{ animationDelay: '0.18s' }}
      />

      {/* gold flecks in the path */}
      {[
        [472, 636, 4],
        [548, 590, 3],
        [506, 542, 4],
        [576, 486, 3],
        [466, 458, 3],
        [532, 412, 3],
        [484, 368, 2],
        [520, 318, 2],
      ].map(([x, y, s], index) => (
        <rect
          key={index}
          className="star-twinkle"
          x={x}
          y={y}
          width={s}
          height={s}
          fill="#c8a96a"
          opacity="0.5"
          style={{ '--twinkle-duration': `${2.4 + index * 0.35}s`, '--twinkle-delay': `${index * 0.25}s` }}
        />
      ))}

      {/* vanishing point sparkle */}
      <g className="star-twinkle" style={{ '--twinkle-duration': '1.8s' }}>
        <path d="M 510 212 L 513 225 L 526 228 L 513 231 L 510 244 L 507 231 L 494 228 L 507 225 Z" fill="#fff8ea" />
      </g>
    </svg>

    {/* Gold dust pixels kicked up as Luna runs */}
    <div className="pointer-events-none absolute inset-x-0 bottom-0 h-1/2" aria-hidden="true">
      {DUST.map((dust) => (
        <span
          key={dust.id}
          className="path-dust absolute bottom-[8%] block"
          style={{
            left: `${dust.left}%`,
            width: dust.size,
            height: dust.size,
            background: dust.gold ? '#e6d2a4' : '#f4efe4',
            '--dust-delay': `${dust.delay}s`,
          }}
        />
      ))}
    </div>

    {/* Luna runs up the path */}
    <div className="path-cat-run absolute h-28 w-28 sm:h-36 sm:w-36" aria-hidden="true">
      <div className="path-cat-glow h-full w-full">
        <CatBack />
      </div>
    </div>

    <p className="absolute inset-x-0 bottom-8 text-center font-serif text-sm italic tracking-wide text-parchment/80">
      Follow Luna
    </p>
  </div>
)

export default PathScene
