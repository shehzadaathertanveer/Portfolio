import { createRandom } from '../../utils/random'

const rnd = createRandom(73)

const BAR_COLORS = [
  'rgba(255, 45, 85, 0.62)',
  'rgba(57, 255, 136, 0.5)',
  'rgba(168, 85, 247, 0.6)',
  'rgba(255, 255, 255, 0.4)',
  'rgba(255, 196, 0, 0.52)',
  'rgba(92, 225, 230, 0.5)',
]

const BARS = Array.from({ length: 6 }, (_, id) => ({
  id,
  top: Number((rnd() * 102 - 1).toFixed(1)),
  height: Number((0.4 + rnd() * 2.2).toFixed(1)),
  color: BAR_COLORS[id % BAR_COLORS.length],
  dur: Number((0.28 + rnd() * 0.2).toFixed(2)),
  delay: Number((rnd() * 0.24).toFixed(2)),
}))

const LASER_COLORS = ['#ff2d55', '#39ff88', '#b45cff', '#ff2d55', '#39ff88', '#5ce1e6']

const LASERS = Array.from({ length: 5 }, (_, id) => ({
  id,
  top: Number((8 + rnd() * 82).toFixed(1)),
  left: Number((-16 + rnd() * 32).toFixed(1)),
  angle: Number(((rnd() - 0.5) * 54).toFixed(1)),
  color: LASER_COLORS[id % LASER_COLORS.length],
  dur: Number((0.26 + rnd() * 0.16).toFixed(2)),
  delay: Number((rnd() * 0.25).toFixed(2)),
}))

const HEX_LINES = Array.from({ length: 4 }, (_, id) => ({
  id,
  top: 8 + id * 15 + rnd() * 3,
  side: id % 2,
  text: Array.from({ length: 2 }, () =>
    Math.floor(rnd() * 0xffffffff)
      .toString(16)
      .toUpperCase()
      .padStart(8, '0'),
  ).join(' '),
}))

// Controlled ambient pulses (kept below 3Hz for visual comfort & performance).
const FLASH_COLORS = ['violet', 'red', 'cyan']
const FLASHES = FLASH_COLORS.map((color, id) => ({
  id,
  color,
  dur: Number((0.45 + id * 0.08).toFixed(2)),
  delay: Number((id * 0.12).toFixed(3)),
}))

/**
 * Full-screen "the system is losing it" layer shown after the window shatters:
 * dark corrupted base, rapid neon strobe flashes, RGB glitch slices, scanlines,
 * lasers and corrupted typography. Flashing only — no project cards or images.
 * The strobes come faster and denser until the white bloom hands off to the
 * multiverse flips.
 *
 * Every animation here sticks to transform / opacity so the whole meltdown
 * stays on the compositor and does not drag the main thread down.
 */
const GlitchChaos = () => (
  <div className="chaos-screen pointer-events-none absolute inset-0 select-none overflow-hidden font-mono" aria-hidden="true">
    {/* deep corrupted base: violet / red / green fog over black-purple */}
    <div className="chaos-base" />

    {/* subtle chromatic energy glows */}
    <div className="chaos-flashes">
      {FLASHES.map((flash) => (
        <div
          key={flash.id}
          className={`chaos-flash chaos-flash--${flash.color}`}
          style={{ animationDuration: `${flash.dur}s`, animationDelay: `${flash.delay}s` }}
        />
      ))}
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
    </div>

    <div className="chaos-hex">
      {HEX_LINES.map((line) => (
        <span
          key={line.id}
          className="chaos-hex-line"
          style={{
            top: `${line.top}%`,
            [line.side ? 'right' : 'left']: '2.2%',
            animationDuration: `${(0.18 + line.id * 0.04).toFixed(2)}s`,
            animationDelay: `${(line.id * 0.03).toFixed(2)}s`,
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
  </div>
)

export default GlitchChaos
