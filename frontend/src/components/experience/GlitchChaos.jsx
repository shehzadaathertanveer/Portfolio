import { createRandom } from '../../utils/random'

const rnd = createRandom(73)

const BAR_COLORS = [
  'rgba(255, 45, 85, 0.8)',
  'rgba(57, 255, 136, 0.7)',
  'rgba(168, 85, 247, 0.8)',
  'rgba(255, 255, 255, 0.6)',
  'rgba(255, 196, 0, 0.7)',
  'rgba(92, 225, 230, 0.68)',
]

const BARS = Array.from({ length: 10 }, (_, id) => ({
  id,
  top: Number((rnd() * 102 - 1).toFixed(1)),
  height: Number((0.8 + rnd() * 3.6).toFixed(1)),
  color: BAR_COLORS[id % BAR_COLORS.length],
  dur: Number((0.34 + rnd() * 0.42).toFixed(2)),
  delay: Number((rnd() * 0.36).toFixed(2)),
}))

const LASER_COLORS = ['#ff2d55', '#39ff88', '#b45cff', '#ff2d55', '#39ff88', '#5ce1e6']

const LASERS = Array.from({ length: 6 }, (_, id) => ({
  id,
  top: Number((6 + rnd() * 84).toFixed(1)),
  left: Number((-16 + rnd() * 34).toFixed(1)),
  angle: Number(((rnd() - 0.5) * 56).toFixed(1)),
  color: LASER_COLORS[id % LASER_COLORS.length],
  dur: Number((0.24 + rnd() * 0.24).toFixed(2)),
  delay: Number((rnd() * 0.6).toFixed(2)),
}))

const HEX_LINES = Array.from({ length: 6 }, (_, id) => ({
  id,
  top: 9 + id * 15.5 + rnd() * 3,
  side: id % 2,
  text: Array.from({ length: 3 }, () =>
    Math.floor(rnd() * 0xffffffff)
      .toString(16)
      .toUpperCase()
      .padStart(8, '0'),
  ).join(' '),
}))

/**
 * Full-screen "the system is losing it" layer shown while the screen breaks:
 * purple / red / green washes, RGB glitch slices, scanlines, jagged frame,
 * sweeping lasers and corrupted typography. Purely decorative.
 *
 * Every animation here sticks to transform / opacity so the whole meltdown
 * stays on the compositor and does not drag the main thread down.
 */
const GlitchChaos = () => (
  <div className="chaos-screen pointer-events-none absolute inset-0 select-none overflow-hidden font-mono" aria-hidden="true">
    {/* base colour wash: purple, red, green blobs bleeding into each other */}
    <div className="chaos-base" />
    {/* rotating flat colour flashes, screen-blended so darks stay inky */}
    <div className="chaos-flashes">
      <div className="chaos-flash chaos-flash--violet" />
      <div className="chaos-flash chaos-flash--red" />
      <div className="chaos-flash chaos-flash--green" />
    </div>
    {/* red / green chromatic edge bleed */}
    <div className="chaos-bleed chaos-bleed--left" />
    <div className="chaos-bleed chaos-bleed--right" />

    <div className="chaos-bars">
      {BARS.map((bar) => (
        <span
          key={bar.id}
          className="chaos-bar"
          style={{
            top: `${bar.top}%`,
            height: `${bar.height}%`,
            '--bar-color': bar.color,
            animationDuration: `${bar.dur}s`,
            animationDelay: `${bar.delay}s`,
          }}
        />
      ))}
    </div>

    <div className="chaos-lasers">
      {LASERS.map((laser) => (
        <span
          key={laser.id}
          className="chaos-laser"
          style={{
            top: `${laser.top}%`,
            left: `${laser.left}%`,
            '--laser-color': laser.color,
            '--laser-angle': `${laser.angle}deg`,
            animationDuration: `${laser.dur}s`,
            animationDelay: `${laser.delay}s`,
          }}
        />
      ))}
    </div>

    <div className="chaos-words">
      <div className="chaos-word chaos-word--a" data-text="BREACH">
        BREACH
      </div>
      <div className="chaos-word chaos-word--d" data-text="REALITY.EXE">
        REALITY.EXE
      </div>
      <div className="chaos-word chaos-word--b" data-text="SYSTEM FAILURE">
        SYSTEM FAILURE
      </div>
      <div className="chaos-word chaos-word--c" data-text="ERROR // 0x7F3A">
        ERROR // 0x7F3A
      </div>
      <div className="chaos-word chaos-word--e" data-text="MULTIVERSE">
        MULTIVERSE
      </div>
    </div>

    <div className="chaos-hex">
      {HEX_LINES.map((line) => (
        <span
          key={line.id}
          className="chaos-hex-line"
          style={{
            top: `${line.top}%`,
            [line.side ? 'right' : 'left']: '2.2%',
            animationDuration: `${(0.34 + line.id * 0.07).toFixed(2)}s`,
            animationDelay: `${(line.id * 0.05).toFixed(2)}s`,
          }}
        >
          {line.text}
        </span>
      ))}
    </div>

    <div className="chaos-scan" />
    <div className="chaos-tear" />
    <div className="chaos-pulse" />
    <div className="chaos-vignette" />
    <div className="chaos-frame" />
  </div>
)

export default GlitchChaos
