/**
 * Luna — a clean, front-facing pixel-art cat (64 × 46 logical pixels).
 * The sprite is derived from an ASCII grid, rendered with
 * shapeRendering="crispEdges" so every pixel stays sharp.
 *
 * mood: 'sleeping' | 'yawning' | 'awake' | 'angry'
 * The curled-up tail from the original grid is cut away and replaced by a
 * separate hanging tail that swings gently off the stone sill.
 */
const PALETTE = {
  K: '#3a2012',
  d: '#a85a29',
  O: '#e08a45',
  o: '#f4ac60',
  H: '#ffd08a',
  W: '#fbeed7',
  c: '#e8cda2',
  P: '#e59a86',
  N: '#c96a5c',
  e: '#2b170d',
  E: '#160c07',
  G: '#f2bc45',
  w: '#fffaf0',
  x: '#f0d7ad',
  b: '#e07a6a',
  m: '#33110f',
  q: '#e88888',
  r: '#ff4242',
  z: '#1c0d08',
}

const SLEEP_ROWS = [
  '................................................................',
  '...............K................................K...............',
  '...............KK..............................KK...............',
  '...............KOK............................KOK...............',
  '..............KOOOK.....KKKKKKKK.............KOOOK..............',
  '..............KOPOOK.KKKoooodoOOKKK.........KOOPOK..............',
  '..............KPPPOoKooodooodoOOdOOKK......KOOPPPK..............',
  '..............KPPPPooooodooodoOOdOOOOKK..KKOOPPPPK..............',
  '.............KOPPPPPdoooodoodoOdOOOOdOOKKKOOPPPPPOK.............',
  '.............KOPPPPPPdooodoodoOdOOOddOOOK.KKKPPPPOK.............',
  '.............KPPPPOOOOOOOOOOOOOOOOOOOOOOOK...KKKPPK.............',
  '............KOOOOOOOOOOOOOOOOOOOOOOOOOOOOK......KWWK............',
  '.............KOOOOOOOOOOOOOOOOOOOOOOOOOOOOK.....................',
  '.............KOOOOOOOOOOOOOOOOOOOOOOOOOOOOK.....................',
  '.............KOOOOOOOOOOOOOOOOOOOOOOOOOOOOK.....................',
  '.............KOOOOOOOOOOOOOOOOOOOOOOOOOOOOK..........KKK........',
  '.............KOOOOOOOOOWWWWWWWWWWOOOOOOOOOK.........KWWWKKK.....',
  '.............KdOeOOOOWeWWWWWWWWWWWeOOOOOeOK........KWWWWWWWK....',
  '.............KOOOeOOWeWWWWWWWWWWWWWeOOOeOOK........KWWWWWWccKK..',
  '.............KOOOOeeeWWWWWWWWWWWWWWWeeeOOOK..xxxxx.KKWWWWcccoK..',
  '.......xxxxxKOOOOOOWWWWWWWWNNNWWWWWWWOOOOOOK........KKWWWccOooK.',
  '..........KKOOOObbOWWWWWWWWWNWWWWWWWWOObbOOOKK........KKKcOOOoK.',
  '........xxxxOOOOOOOcWWWWWWWWeWWWWWWWWOOOOOOOOOK..........KOOOOKK',
  '........KOOOOOOOOOOOWWWWWWWeWeWWWWWWOOOOOOOOOOOK.........KOOOOoK',
  '.......KOOOOOOOOOOOOOWWWWeeWWWeeWWWOOOOOOOOOOOOOK........KOOOOOK',
  '......KOOOOOOOOOOOOOOOWWWWWWWWWWWWOOOOOOOOOOOOOOOK.......KdddddK',
  '......KOddOOOOOOOOOOOWWWWWWWWWWWWWWOOOOOOOOOOOOKdK.......KOddddK',
  '......KOOddOOOOOOOOOWWWWWWWWWWWWWWWWOOOOOOOOOKKoKKK.....KoOOOOK.',
  '......KOOOOdOOOOOOOOWWWWWWWWWWWWWWWWOOOOOOOOOKooooKKKKKKdoOOOOK.',
  '.......KdOOOOOOOOOKKKKKKKWWWWWWKKKKKKKOOOOOOKoooodooodoooddOOK..',
  '........KOOOOOOOOKKWWWWWKKWWWWKKWWWWWKKOOOOOOKoodOOoodooOdddOK..',
  '.........KOOOOOOKKWWWWWWWKKWWKKWWWWWWWKKOOOOOKKodOOOOdOOOOddK...',
  '..........KKOOOOKWWWcWWcWWKWWKWWWcWWcWWKOOOOKKKKKOOOOdOOOOKK....',
  '............KKOOOKWWKWWKWKccccKWWKWWKWKOOOKK.....KKKddOOKK......',
  '..............KKKKKKKKKKKKKKKKKKKKKKKKKKKK..........KKKK........',
  '................................................................',
]

const AWAKE_ROWS = [
  '................................................................',
  '...............K................................K...............',
  '...............KK..............................KK...............',
  '...............KOK............................KOK...............',
  '..............KOOOK.....KKKKKKKK.............KOOOK..............',
  '..............KOPOOK.KKKoooodoOOKKK.........KOOPOK..............',
  '..............KPPPOoKooodooodoOOdOOKK......KOOPPPK..............',
  '..............KPPPPooooodooodoOOdOOOOKK..KKOOPPPPK..............',
  '.............KOPPPPPdoooodoodoOdOOOOdOOKKKOOPPPPPOK.............',
  '.............KOPPPPPPdooodoodoOdOOOddOOOK.KKKPPPPOK.............',
  '.............KPPPPOOOOOOOOOOOOOOOOOOOOOOOK...KKKPPK.............',
  '............KOOOOOOOOOOOOOOOOOOOOOOOOOOOOK......KWWK............',
  '.............KOOOOOOOOOOOOOOOOOOOOOOOOOOOOK.....................',
  '.............KOOOOOOOOOOOOOOOOOOOOOOOOOOOOK.....................',
  '.............KOOOOeeeOOOOOOOOOOOOOOeeeOOOOK.....................',
  '.............KOOOeGEGeOOOOOOOOOOOOeGEGeOOOK..........KKK........',
  '.............KOOeGGEGGeWWWWWWWWWWeGGEGGeOOK.........KWWWKKK.....',
  '.............KdOeGEEEGeWWWWWWWWWWeGEEEGeOOK........KWWWWWWWK....',
  '.............KOOeGEEEGeWWWWWWWWWWeGEEEGeOOK........KWWWWWWccKK..',
  '.............KOOeGEEEGeWWWWWWWWWWeGEEEGeOOK..xxxxx.KKWWWWcccoK..',
  '.......xxxxxKOOOeGGEGGeWWWWNNNWWWeGGEGGeOOOK........KKWWWccOooK.',
  '..........KKOOOObeGGGeWWWWWWNWWWWWeGGGebbOOOKK........KKKcOOOoK.',
  '........xxxxOOOOOOeeeWWWWWWWeWWWWWWeeeOOOOOOOOK..........KOOOOKK',
  '........KOOOOOOOOOOOWWWWWWWeWeWWWWWWOOOOOOOOOOOK.........KOOOOoK',
  '.......KOOOOOOOOOOOOOWWWWeeWWWeeWWWOOOOOOOOOOOOOK........KOOOOOK',
  '......KOOOOOOOOOOOOOOOWWWWWWWWWWWWOOOOOOOOOOOOOOOK.......KdddddK',
  '......KOddOOOOOOOOOOOWWWWWWWWWWWWWWOOOOOOOOOOOOKdK.......KOddddK',
  '......KOOddOOOOOOOOOWWWWWWWWWWWWWWWWOOOOOOOOOKKoKKK.....KoOOOOK.',
  '......KOOOOdOOOOOOOOWWWWWWWWWWWWWWWWOOOOOOOOOKooooKKKKKKdoOOOOK.',
  '.......KdOOOOOOOOOKKKKKKKWWWWWWKKKKKKKOOOOOOKoooodooodoooddOOK..',
  '........KOOOOOOOOKKWWWWWKKWWWWKKWWWWWKKOOOOOOKoodOOoodooOdddOK..',
  '.........KOOOOOOKKWWWWWWWKKWWKKWWWWWWWKKOOOOOKKodOOOOdOOOOddK...',
  '..........KKOOOOKWWWcWWcWWKWWKWWWcWWcWWKOOOOKKKKKOOOOdOOOOKK....',
  '............KKOOOKWWKWWKWKccccKWWKWWKWKOOOKK.....KKKddOOKK......',
  '..............KKKKKKKKKKKKKKKKKKKKKKKKKKKK..........KKKK........',
  '................................................................',
]

// The original curled tail lived on the right flank of the grid.
const isTail = (x, y) => (y >= 15 && y <= 27 && x >= 50) || (y >= 28 && x >= 46)

const toRuns = (rows, skip) => {
  const runs = []
  rows.forEach((row, y) => {
    let x = 0
    while (x < row.length) {
      const ch = row[x]
      if (ch === '.' || (skip && skip(x, y, ch))) {
        x += 1
        continue
      }
      let end = x + 1
      while (end < row.length && row[end] === ch && !(skip && skip(end, y, ch))) {
        end += 1
      }
      runs.push({ x, y, w: end - x, fill: PALETTE[ch] ?? '#ff00ff' })
      x = end
    }
  })
  return runs
}

const differs = (x, y) => SLEEP_ROWS[y][x] !== AWAKE_ROWS[y][x]

// Body pixels: everything that is not a tail pixel and not an eye pixel.
const baseRuns = toRuns(SLEEP_ROWS, (x, y) => isTail(x, y) || differs(x, y))
// Detailed open eyes are the pixels where AWAKE_ROWS differs from SLEEP_ROWS.
const awakeEyeRuns = toRuns(AWAKE_ROWS, (x, y) => isTail(x, y) || !differs(x, y))

// Hand-drawn expression patches (x/y are the top-left grid cell).
const PATCHES = {
  sleepEyesLeft: {
    x: 15,
    y: 17,
    rows: ['..KKKKKK..', '.K......K.'],
  },
  sleepEyesRight: {
    x: 32,
    y: 17,
    rows: ['..KKKKKK..', '.K......K.'],
  },
  yawnMouth: {
    x: 23,
    y: 22,
    rows: [
      '....KKKKK...',
      '...KmmmmmK..',
      '..KmmqqqmmK.',
      '..KmqmmqmmK.',
      '..KmmqqqmmK.',
      '...KmqmmmK..',
      '....KmmmK...',
      '.....KKK....',
    ],
  },
  browLeft: {
    x: 15,
    y: 12,
    rows: ['KKKKK....', '..KKKKK..', '....KKKKK'],
  },
  browRight: {
    x: 32,
    y: 12,
    rows: ['....KKKKK', '..KKKKK..', 'KKKKK....'],
  },
  snarl: {
    x: 23,
    y: 22,
    rows: [
      '...KKKKKK...',
      '..KzWWWWzK..',
      '..KzzWWzzK..',
      '...KzzzzK...',
      '....KKKK....',
    ],
  },
}

// Hanging tail: a gentle S-curve dropping off the right haunch, past the sill.
const TAIL_CENTERS = [45, 45, 46, 46, 47, 47, 48, 48, 48, 47, 47, 46, 46, 46, 45, 45, 45]
const TAIL_RUNS = TAIL_CENTERS.flatMap((cx, index) => {
  const y = 30 + index
  const tip = index >= TAIL_CENTERS.length - 4
  const fill = tip ? '#fbeed7' : index % 4 < 2 ? '#e08a45' : '#a85a29'
  const shade = tip ? '#f0d7ad' : index % 4 < 2 ? '#a85a29' : '#7f3f1c'
  return [
    { x: cx - 2, y, w: 5, h: 1, fill: '#3a2012' },
    { x: cx - 1, y, w: 3, h: 1, fill },
    { x: cx, y, w: 1, h: 1, fill: shade },
  ]
})

const renderRuns = (runs, keyPrefix) =>
  runs.map((run, index) => (
    <rect
      key={`${keyPrefix}-${index}`}
      x={run.x}
      y={run.y}
      width={run.w}
      height={run.h ?? 1}
      fill={run.fill}
    />
  ))

const renderPatchRows = (patch, keyPrefix) => {
  const { x, y, rows } = patch
  const runs = []
  rows.forEach((row, rowIndex) => {
    let col = 0
    while (col < row.length) {
      const ch = row[col]
      if (ch === '.') {
        col += 1
        continue
      }
      let end = col + 1
      while (end < row.length && row[end] === ch) end += 1
      runs.push({ x: x + col, y: y + rowIndex, w: end - col, fill: PALETTE[ch] })
      col = end
    }
  })
  return renderRuns(runs, keyPrefix)
}

const PixelLuna = ({ mood = 'sleeping', className = '' }) => {
  const sleepy = mood === 'sleeping' || mood === 'yawning'
  const angry = mood === 'angry'

  return (
    <g className={className} shapeRendering="crispEdges">
      <g className="cat-tail-hang">{renderRuns(TAIL_RUNS, 'tail')}</g>
      <g className="cat-breathe">
        {renderRuns(baseRuns, 'base')}
        {sleepy ? (
          <g className="cat-eyes-closed">
            {renderPatchRows(PATCHES.sleepEyesLeft, 'sleep-eye-l')}
            {renderPatchRows(PATCHES.sleepEyesRight, 'sleep-eye-r')}
          </g>
        ) : (
          <g className="cat-eyes-open">{renderRuns(awakeEyeRuns, 'eye')}</g>
        )}
        {mood === 'yawning' && (
          <g className="cat-yawn-mouth">{renderPatchRows(PATCHES.yawnMouth, 'yawn')}</g>
        )}
        {angry && (
          <>
            {renderPatchRows(PATCHES.browLeft, 'brow-l')}
            {renderPatchRows(PATCHES.browRight, 'brow-r')}
            {renderPatchRows(PATCHES.snarl, 'snarl')}
            <g className="cat-eyes-rage">
              <rect x="18" y="17" width="3" height="3" fill={PALETTE.r} />
              <rect x="19" y="18" width="1" height="1" fill={PALETTE.z} />
              <rect x="35" y="17" width="3" height="3" fill={PALETTE.r} />
              <rect x="36" y="18" width="1" height="1" fill={PALETTE.z} />
            </g>
          </>
        )}
      </g>
    </g>
  )
}

/** Static pixel Luna for banners / cards (no interactivity). */
export const PixelLunaBadge = ({ awake = true, className = '' }) => (
  <svg
    viewBox="0 0 64 48"
    className={className}
    shapeRendering="crispEdges"
    role="img"
    aria-label={awake ? 'Pixel art of Luna the ginger cat, awake' : 'Pixel art of Luna the ginger cat, asleep'}
  >
    <g className={awake ? 'cat-awake' : ''}>
      <PixelLuna mood={awake ? 'awake' : 'sleeping'} />
    </g>
  </svg>
)

export default PixelLuna
