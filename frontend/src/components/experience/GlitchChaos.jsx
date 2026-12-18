import { createRandom } from '../../utils/random'

const rnd = createRandom(73)

const BAR_COLORS = [
  'rgba(255, 45, 85, 0.62)',
  'rgba(57, 255, 136, 0.5)',
  'rgba(168, 85, 247, 0.62)',
  'rgba(255, 255, 255, 0.34)',
  'rgba(255, 196, 0, 0.46)',
  'rgba(92, 225, 230, 0.5)',
]

// A tidy set of moving corruption bands keeps the meltdown intense without
// drowning the typography or loading dozens of full-screen animations.
const BARS = Array.from({ length: 5 }, (_, id) => ({
  id,
  top: Number((4 + rnd() * 88).toFixed(1)),
  height: Number((0.5 + rnd() * 2.2).toFixed(1)),
  color: BAR_COLORS[id % BAR_COLORS.length],
  dur: Number((0.36 + rnd() * 0.22).toFixed(2)),
  delay: Number((rnd() * 0.24).toFixed(2)),
}))

const SLICES = [
  { id: 0, top: 15, height: 10, delay: 0, color: 'rgba(255, 255, 255, 0.36)' },
  { id: 1, top: 39, height: 6, delay: 0.11, color: 'rgba(255, 45, 85, 0.62)' },
  { id: 2, top: 58, height: 13, delay: 0.05, color: 'rgba(92, 225, 230, 0.42)' },
  { id: 3, top: 80, height: 7, delay: 0.17, color: 'rgba(57, 255, 136, 0.5)' },
]

const BLOCK_COLORS = [
  'rgba(255, 45, 85, 0.5)',
  'rgba(180, 92, 255, 0.5)',
  'rgba(92, 225, 230, 0.42)',
  'rgba(57, 255, 136, 0.36)',
  'rgba(255, 196, 0, 0.38)',
]

// Flat corrupted macro-blocks that snap in and out like a broken video feed.
const BLOCKS = Array.from({ length: 6 }, (_, id) => ({
  id,
  top: Number((8 + rnd() * 76).toFixed(1)),
  left: Number((4 + rnd() * 76).toFixed(1)),
  width: Number((10 + rnd() * 18).toFixed(1)),
  height: Number((2.4 + rnd() * 6).toFixed(1)),
  color: BLOCK_COLORS[id % BLOCK_COLORS.length],
  dur: Number((0.52 + rnd() * 0.34).toFixed(2)),
  delay: Number((rnd() * 0.3).toFixed(2)),
}))

const STREAKS = [
  { id: 0, top: 22, angle: -24, delay: 0.02, dur: 0.72, color: '255, 45, 85' },
  { id: 1, top: 66, angle: 18, delay: 0.16, dur: 0.62, color: '92, 225, 230' },
  { id: 2, top: 44, angle: -58, delay: 0.3, dur: 0.55, color: '180, 92, 255' },
]

const SHOCKS = [0.04, 0.42, 0.8]

const HEX_LINES = Array.from({ length: 4 }, (_, id) => ({
  id,
  top: 8 + id * 25 + rnd() * 4,
  side: id % 2,
  text: Array.from({ length: 2 }, () =>
    Math.floor(rnd() * 0xffffffff)
      .toString(16)
      .toUpperCase()
      .padStart(8, '0'),
  ).join(' '),
}))

/**
 * System meltdown after the window shatters: a dark corrupted signal with
 * restrained color, crisp glitch typography, shock rings from the breach,
 * scanlines, corrupted macro-blocks and a warm bloom that hands off to the
 * world-cycle montage. No full-screen strobe storm and no second shatter.
 *
 * Only transform/opacity animations are used, layers are minimal and there
 * are no full-screen blend modes, so the meltdown stays smooth on the
 * compositor.
 */
const GlitchChaos = () => (
  <div className="melt-screen pointer-events-none absolute inset-0 select-none overflow-hidden" aria-hidden="true">
    <div className="melt-base" />
    <div className="melt-aura" />

    <div className="melt-shocks">
      {SHOCKS.map((delay, i) => (
        <span
          key={i}
          className="melt-shock"
          style={{ animationDelay: `${delay}s` }}
        />
      ))}
    </div>

    <div className="melt-bars">
      {BARS.map((bar) => (
        <span
          key={bar.id}
          className="melt-bar"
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

    <div className="melt-slices">
      {SLICES.map((slice) => (
        <span
          key={slice.id}
          className="melt-slice"
          style={{
            top: `${slice.top}%`,
            height: `${slice.height}px`,
            '--slice-color': slice.color,
            animationDelay: `${slice.delay}s`,
          }}
        />
      ))}
    </div>

    <div className="melt-blocks">
      {BLOCKS.map((block) => (
        <span
          key={block.id}
          className="melt-block"
          style={{
            top: `${block.top}%`,
            left: `${block.left}%`,
            width: `${block.width}%`,
            height: `${block.height}%`,
            '--block-color': block.color,
            animationDuration: `${block.dur}s`,
            animationDelay: `${block.delay}s`,
          }}
        />
      ))}
    </div>

    <div className="melt-streaks">
      {STREAKS.map((streak) => (
        <span
          key={streak.id}
          className="melt-streak"
          style={{
            top: `${streak.top}%`,
            '--streak-angle': `${streak.angle}deg`,
            '--streak-color': streak.color,
            animationDuration: `${streak.dur}s`,
            animationDelay: `${streak.delay}s`,
          }}
        />
      ))}
    </div>

    <div className="melt-hex">
      {HEX_LINES.map((line) => (
        <span
          key={line.id}
          className="melt-hex-line"
          style={{
            top: `${line.top}%`,
            [line.side ? 'right' : 'left']: '3%',
            animationDelay: `${(line.id * 0.09).toFixed(2)}s`,
          }}
        >
          {line.text}
        </span>
      ))}
    </div>

    <div className="melt-words">
      <div className="melt-word melt-word--breach" data-text="BREACH">
        BREACH
      </div>
      <div className="melt-word melt-word--reality" data-text="REALITY.EXE">
        REALITY.EXE
      </div>
      <div className="melt-word melt-word--system" data-text="SYSTEM FAILURE">
        SYSTEM FAILURE
      </div>
      <div className="melt-status melt-status--top">ERR // 0x7F3A</div>
      <div className="melt-status melt-status--bottom">SIGNAL LOST</div>
    </div>

    <div className="melt-frame" />
    <div className="melt-bloom" />
  </div>
)

export default GlitchChaos
