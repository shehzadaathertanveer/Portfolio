/**
 * Luna — a clean, front-facing pixel-art cat (64 × 36 logical pixels).
 * Generated grid, rendered with shapeRendering="crispEdges" so every pixel stays sharp.
 * mood: 'sleeping' | 'awake' | 'jump'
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

const toRuns = (rows, filter) => {
  const runs = []
  rows.forEach((row, y) => {
    let x = 0
    while (x < row.length) {
      const ch = row[x]
      if (ch === '.' || (filter && filter(x, y, ch))) {
        x += 1
        continue
      }
      let end = x + 1
      while (end < row.length && row[end] === ch && !(filter && filter(end, y, ch))) {
        end += 1
      }
      runs.push({ x, y, w: end - x, fill: PALETTE[ch] ?? '#ff00ff' })
      x = end
    }
  })
  return runs
}

const differs = (x, y) => SLEEP_ROWS[y][x] !== AWAKE_ROWS[y][x]
const eyeSleepRuns = toRuns(SLEEP_ROWS, differs)
const eyeAwakeRuns = toRuns(AWAKE_ROWS, differs)
const baseRuns = toRuns(SLEEP_ROWS, (x, y) => differs(x, y))

const renderRuns = (runs, keyPrefix) =>
  runs.map((run, index) => (
    <rect
      key={`${keyPrefix}-${index}`}
      x={run.x}
      y={run.y}
      width={run.w}
      height={1}
      fill={run.fill}
    />
  ))

const PixelLuna = ({ mood = 'sleeping', className = '' }) => {
  const awake = mood !== 'sleeping'

  return (
    <g className={className} shapeRendering="crispEdges">
      <g className="cat-breathe">
        {renderRuns(baseRuns, 'base')}
        {awake ? (
          <g className="cat-eyes-open">{renderRuns(eyeAwakeRuns, 'eye')}</g>
        ) : (
          renderRuns(eyeSleepRuns, 'eye-closed')
        )}
      </g>
    </g>
  )
}

/** Static pixel Luna for banners / cards (no interactivity). */
export const PixelLunaBadge = ({ awake = true, className = '' }) => (
  <svg
    viewBox="0 0 64 36"
    className={className}
    shapeRendering="crispEdges"
    role="img"
    aria-label={awake ? 'Pixel art of Luna the ginger cat, awake' : 'Pixel art of Luna the ginger cat, asleep'}
  >
    <g className={awake ? 'cat-awake' : ''}>
      <g className="cat-stir">
        <PixelLuna mood={awake ? 'awake' : 'sleeping'} />
      </g>
    </g>
  </svg>
)

export default PixelLuna
