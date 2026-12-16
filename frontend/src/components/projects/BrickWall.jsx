import { useId } from 'react'
import { createRandom } from '../../utils/random'

const random = createRandom(11)

const TONES = [
  '#5a2f26',
  '#4c2721',
  '#633329',
  '#42221e',
  '#562b24',
  '#6a382c',
  '#3e211d',
  '#5f3027',
  '#4a2620',
  '#573029',
  '#512a22',
  '#3b1e1b',
]

const BRICKS = [
  ...[0, 92, 184, 276].map((x) => ({ x, y: 0 })),
  ...[-46, 46, 138, 230, 322].map((x) => ({ x, y: 48 })),
].map((brick, index) => ({
  ...brick,
  key: index,
  fill: TONES[Math.floor(random() * TONES.length)],
  light: Number((0.035 + random() * 0.045).toFixed(3)),
  shade: Number((0.16 + random() * 0.16).toFixed(3)),
}))

const BRICK_W = 86
const BRICK_H = 42

/**
 * Running-bond brick wall. Rendered as a full-bleed SVG pattern (368 × 96 px tile).
 */
const BrickWall = () => {
  const uid = useId().replace(/[^a-zA-Z0-9]/g, '')
  const patternId = `${uid}-bricks`

  return (
    <svg className="brick-wall" preserveAspectRatio="none" aria-hidden="true">
      <defs>
        <pattern id={patternId} width="368" height="96" patternUnits="userSpaceOnUse">
          <rect width="368" height="96" fill="#1b110f" />
          {BRICKS.map((brick) => (
            <g key={brick.key}>
              <rect x={brick.x} y={brick.y} width={BRICK_W} height={BRICK_H} rx="1.5" fill={brick.fill} />
              <rect
                x={brick.x + 1}
                y={brick.y + 1}
                width={BRICK_W - 2}
                height="2"
                fill="#ffe2c4"
                opacity={brick.light}
              />
              <rect
                x={brick.x + 1}
                y={brick.y + BRICK_H - 4}
                width={BRICK_W - 2}
                height="3"
                fill="#000"
                opacity={brick.shade}
              />
              {/* soften each brick's lower edge into the mortar */}
              <rect x={brick.x + 2} y={brick.y + BRICK_H - 1} width={BRICK_W - 4} height="1" fill="#120a09" opacity="0.6" />
            </g>
          ))}
        </pattern>
      </defs>
      <rect width="100%" height="100%" fill={`url(#${patternId})`} />
    </svg>
  )
}

export default BrickWall
