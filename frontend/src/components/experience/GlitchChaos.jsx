import { createRandom } from '../../utils/random'

const rnd = createRandom(73)

const BAR_COLORS = [
  'rgba(255, 45, 85, 0.68)',
  'rgba(57, 255, 136, 0.58)',
  'rgba(168, 85, 247, 0.68)',
  'rgba(255, 255, 255, 0.5)',
  'rgba(255, 196, 0, 0.6)',
  'rgba(92, 225, 230, 0.6)',
]

const BARS = Array.from({ length: 9 }, (_, id) => ({
  id,
  top: Number((rnd() * 102 - 1).toFixed(1)),
  height: Number((0.4 + rnd() * 2.6).toFixed(1)),
  color: BAR_COLORS[id % BAR_COLORS.length],
  dur: Number((0.2 + rnd() * 0.18).toFixed(2)),
  delay: Number((rnd() * 0.2).toFixed(2)),
}))

const LASER_COLORS = ['#ff2d55', '#39ff88', '#b45cff', '#ff2d55', '#39ff88', '#5ce1e6', '#ffcf5c']

const LASERS = Array.from({ length: 9 }, (_, id) => ({
  id,
  top: Number((4 + rnd() * 90).toFixed(1)),
  left: Number((-20 + rnd() * 40).toFixed(1)),
  angle: Number(((rnd() - 0.5) * 62).toFixed(1)),
  color: LASER_COLORS[id % LASER_COLORS.length],
  dur: Number((0.18 + rnd() * 0.14).toFixed(2)),
  delay: Number((rnd() * 0.22).toFixed(2)),
}))

const HEX_LINES = Array.from({ length: 6 }, (_, id) => ({
  id,
  top: 6 + id * 14 + rnd() * 3,
  side: id % 2,
  text: Array.from({ length: 2 }, () =>
    Math.floor(rnd() * 0xffffffff)
      .toString(16)
      .toUpperCase()
      .padStart(8, '0'),
  ).join(' '),
}))

// Layered full-screen strobes that snap on one after another across the 2s
// meltdown, getting closer together toward the white hand-off.
const STROBES = [
  { id: 0, delay: 0.04, dur: 0.3 },
  { id: 1, delay: 0.26, dur: 0.26 },
  { id: 2, delay: 0.46, dur: 0.24 },
  { id: 3, delay: 0.64, dur: 0.24 },
  { id: 4, delay: 0.82, dur: 0.22 },
  { id: 5, delay: 0.98, dur: 0.2 },
  { id: 0, delay: 1.12, dur: 0.18 },
  { id: 3, delay: 1.25, dur: 0.18 },
  { id: 1, delay: 1.36, dur: 0.16 },
  { id: 0, delay: 1.47, dur: 0.18 },
]

const SLICES = [
  { id: 0, top: 12, height: 12, delay: 0, color: 'rgba(255, 255, 255, 0.55)' },
  { id: 1, top: 31, height: 6, delay: 0.07, color: 'rgba(255, 45, 85, 0.72)' },
  { id: 2, top: 48, height: 16, delay: 0.03, color: 'rgba(92, 225, 230, 0.5)' },
  { id: 3, top: 66, height: 8, delay: 0.11, color: 'rgba(57, 255, 136, 0.6)' },
  { id: 4, top: 82, height: 14, delay: 0.05, color: 'rgba(180, 92, 255, 0.62)' },
]

// Controlled ambient pulses (kept below 3Hz for visual comfort & performance).
const FLASH_COLORS = ['violet', 'red', 'green']
const FLASHES = FLASH_COLORS.map((color, id) => ({
  id,
  color,
  dur: Number((0.45 + id * 0.08).toFixed(2)),
  delay: Number((id * 0.12).toFixed(3)),
}))

const SHOCKS = [
  { id: 0, delay: 0.05 },
  { id: 1, delay: 0.34 },
  { id: 2, delay: 0.62 },
  { id: 3, delay: 0.9 },
]

/**
 * Full-screen "the system is losing it" layer shown after the window shatters:
 * dark corrupted base, rapid neon strobes, RGB glitch slices, shock rings,
 * lasers, scanlines and corrupted typography. Flashing only — no project cards
 * or images and never a second glass shatter. The strobes come faster and
 * denser until the white bloom hands off to the multiverse flips.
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

    {/* expanding digital shock rings from the breach point */}
    <div className="chaos-shocks">
      {SHOCKS.map((shock) => (
        <span
          key={shock.id}
          className="chaos-shock"
          style={{ '--shock-delay': `${shock.delay}s` }}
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

    {/* horizontal glitch slices ripping across the frame */}
    <div className="chaos-slices">
      {SLICES.map((slice) => (
        <span
          key={slice.id}
          className="chaos-slice"
          style={{
            top: `${slice.top}%`,
            height: `${slice.height}px`,
            '--slice-color': slice.color,
            animationDelay: `${slice.delay}s`,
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
      <div className="chaos-word chaos-word--e" data-text="NO SIGNAL">
        NO SIGNAL
      </div>
      <div className="chaos-word chaos-word--f" data-text="0xDEAD // MELTDOWN">
        0xDEAD // MELTDOWN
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
            animationDuration: `${(0.16 + line.id * 0.035).toFixed(2)}s`,
            animationDelay: `${(line.id * 0.025).toFixed(3)}s`,
          }}
        >
          {line.text}
        </span>
      ))}
    </div>

    {/* layered full-screen strobes + acceleration ramps */}
    <div className="chaos-strobes">
      {STROBES.map((strobe, index) => (
        <span
          key={`${strobe.id}-${index}`}
          className={`chaos-strobe chaos-strobe--${strobe.id}`}
          style={{ animationDelay: `${strobe.delay}s`, animationDuration: `${strobe.dur}s` }}
        />
      ))}
    </div>
    <div className="chaos-ramps">
      <span className="chaos-ramp chaos-ramp--white" />
      <span className="chaos-ramp chaos-ramp--violet" />
    </div>

    <div className="chaos-scan" />
    <div className="chaos-tear" />
    <div className="chaos-pulse" />
    <div className="chaos-frame" />
    <div className="chaos-vignette" />
  </div>
)

export default GlitchChaos
