import { useEffect, useState } from 'react'
import { playSfx } from '../../utils/sound'
import GingerCat from './GingerCat'

// Must match PHASE_DURATIONS[PHASE.HALLWAY] (19200ms) in useIntroSequence.
// Slow, well-defined beats so the visitor can read every scare.
const SCHEDULE = [
  { at: 0, stage: 'wander' }, // sheet ghost drifts slowly through the walls (0–3.4s)
  { at: 3400, stage: 'quiet' }, // the ghost has gone; the hall holds its breath (3.4–4.8s)
  { at: 4800, stage: 'hand' }, // bony hand grips the side window (4.8–7.2s)
  { at: 7200, stage: 'stare' }, // lightning: ghost at the far end stares out (7.2–9.6s)
  { at: 9600, stage: 'approach' }, // ghost drifts slowly down the hall (9.6–12.0s)
  { at: 12000, stage: 'rush' }, // ghost lunges closer (12.0–14.2s)
  { at: 14200, stage: 'scare' }, // Luna leaps in and chases it off (14.2–16.4s)
  { at: 16400, stage: 'door' }, // doors open, Luna walks through (16.4–18.2s)
  { at: 18200, stage: 'flash' }, // bright wash into the castle portfolio (18.2–19.2s)
]

const VIEW_W = 1440
const VIEW_H = 900

// Narrow far wall = a much longer, deeper corridor.
const FAR_LEFT = 656
const FAR_RIGHT = 784
const FAR_TOP = 300
const FAR_BOTTOM = 606

/* ---- perspective helpers for the corridor's side walls ---- */
const wallTop = (x) => (FAR_TOP / FAR_LEFT) * x
const wallBottom = (x) => VIEW_H - ((VIEW_H - FAR_BOTTOM) / FAR_LEFT) * x
const wallPoint = (x, r) => {
  const top = wallTop(x)
  const bottom = wallBottom(x)
  return [x, top + (bottom - top) * r]
}

const STONE_COURSES = [0.12, 0.24, 0.36, 0.48, 0.6, 0.72, 0.84].map((r) => {
  const [x1, y1] = wallPoint(0, r)
  const [x2, y2] = wallPoint(FAR_LEFT, r)
  return `M ${x1} ${y1} L ${x2} ${y2}`
})

const STONE_JOINTS = []
for (let row = 0; row < 8; row += 1) {
  const r0 = row / 8
  const r1 = (row + 1) / 8
  const ts =
    row % 2 === 0 ? [0.09, 0.28, 0.5, 0.72, 0.9] : [0.18, 0.4, 0.62, 0.82]
  for (const t of ts) {
    const x = FAR_LEFT * t
    const [x1, y1] = wallPoint(x, r0)
    const [x2, y2] = wallPoint(x, r1)
    STONE_JOINTS.push(`M ${x1} ${y1} L ${x2} ${y2}`)
  }
}

const lancetPath = (cx, top, bottom, width) => {
  const half = width / 2
  const spring = top + width * 1.65
  return [
    `M ${cx - half} ${bottom}`,
    `L ${cx - half} ${spring}`,
    `Q ${cx - half} ${top + width * 0.42} ${cx} ${top}`,
    `Q ${cx + half} ${top + width * 0.42} ${cx + half} ${spring}`,
    `L ${cx + half} ${bottom}`,
    'Z',
  ].join(' ')
}

const WINDOWS = [
  { cx: 74, width: 76, topR: 0.2, botR: 0.84 },
  { cx: 208, width: 56, topR: 0.215, botR: 0.84 },
  { cx: 318, width: 42, topR: 0.235, botR: 0.84 },
  { cx: 414, width: 31, topR: 0.255, botR: 0.84 },
  { cx: 496, width: 22, topR: 0.275, botR: 0.84 },
].map(({ cx, width, topR, botR }) => {
  const topMost = wallTop(cx)
  const bottomMost = wallBottom(cx)
  const top = topMost + (bottomMost - topMost) * topR
  const bottom = topMost + (bottomMost - topMost) * botR
  return {
    cx,
    width,
    half: width / 2,
    top,
    bottom,
    spring: top + width * 1.65,
    path: lancetPath(cx, top, bottom, width),
  }
})

const PILLARS = [0.24, 0.42, 0.57, 0.7, 0.83].map((t) => {
  const x = FAR_LEFT * t
  return {
    t,
    x,
    top: wallTop(x),
    bottom: wallBottom(x),
    width: 50 * (1 - t * 0.72),
    torchScale: 1 - t * 0.62,
  }
})

const FLOOR_H_LINES = [0.12, 0.26, 0.42, 0.6, 0.8].map((t) => {
  const y = FAR_BOTTOM + (VIEW_H - FAR_BOTTOM) * t
  const inset = FAR_LEFT * (1 - t)
  return `M ${inset} ${y} H ${VIEW_W - inset}`
})

const FLOOR_V_LINES = Array.from({ length: 8 }, (_, i) => {
  const farX = FAR_LEFT + ((FAR_RIGHT - FAR_LEFT) * (i + 1)) / 9
  const nearX = (VIEW_W * (i + 1)) / 9
  return `M ${farX} ${FAR_BOTTOM} L ${nearX} ${VIEW_H}`
})

const CEILING_RIBS = [0.26, 0.46, 0.62, 0.76, 0.88, 1].map((t) => {
  const xL = FAR_LEFT * t
  const xR = VIEW_W - FAR_LEFT * t
  const y = FAR_TOP * t
  const apex = y - 96 * (1 - t)
  const controlY = 2 * apex - y
  return {
    t,
    d: `M ${xL} ${y} Q 720 ${controlY} ${xR} ${y}`,
    width: 16 * (1 - t) + 3,
  }
})

const DOOR_FRAME_PATH =
  'M 680 606 L 680 434 Q 680 372 720 326 Q 760 372 760 434 L 760 606 Z'
const DOOR_PATH =
  'M 690 606 L 690 430 Q 690 382 720 344 Q 750 382 750 430 L 750 606 Z'

const GHOST_EYES = [
  { cx: 56, cy: 88, rx: 12, ry: 16 },
  { cx: 104, cy: 88, rx: 12, ry: 16 },
]

const MOTES = [
  { cx: 300, cy: 380, r: 2.2, dur: '7.5s', delay: '0s' },
  { cx: 520, cy: 560, r: 1.6, dur: '9.2s', delay: '-2.4s' },
  { cx: 880, cy: 340, r: 2, dur: '8.1s', delay: '-1.1s' },
  { cx: 1040, cy: 590, r: 1.7, dur: '10.4s', delay: '-3.6s' },
  { cx: 640, cy: 480, r: 1.4, dur: '6.8s', delay: '-4.2s' },
  { cx: 770, cy: 420, r: 1.8, dur: '9.7s', delay: '-0.6s' },
  { cx: 430, cy: 700, r: 2.1, dur: '11.2s', delay: '-5.1s' },
  { cx: 1150, cy: 460, r: 1.5, dur: '8.6s', delay: '-2.9s' },
  { cx: 190, cy: 250, r: 1.5, dur: '9.9s', delay: '-6.3s' },
  { cx: 1250, cy: 250, r: 1.7, dur: '7.9s', delay: '-1.7s' },
]

const Cobweb = () => (
  <g fill="none" stroke="rgba(198, 220, 248, 0.17)" strokeWidth="1.15" strokeLinecap="round">
    <path d="M 0 0 L 178 128 M 0 0 L 104 172 M 0 0 L 214 62 M 0 0 L 48 194 M 0 0 L 236 12" />
    <path d="M 40 30 Q 60 21 55 7 M 57 41 Q 82 29 76 10 M 78 57 Q 110 40 102 16 M 102 74 Q 142 53 131 21 M 128 92 Q 176 67 160 26" />
    <path d="M 23 42 Q 39 48 30 64 M 45 68 Q 68 80 53 100 M 72 97 Q 102 112 82 137 M 102 124 Q 140 146 114 170" />
  </g>
)

const SideWall = () => (
  <g>
    <polygon
      points={`0,0 ${FAR_LEFT},${FAR_TOP} ${FAR_LEFT},${FAR_BOTTOM} 0,${VIEW_H}`}
      fill="url(#hallWall)"
    />
    <g fill="none" stroke="rgba(2,5,11,0.62)" strokeWidth="2">
      {STONE_COURSES.map((d, i) => (
        <path key={i} d={d} />
      ))}
    </g>
    <g fill="none" stroke="rgba(150,180,228,0.055)" strokeWidth="1">
      {STONE_COURSES.map((d, i) => (
        <path key={i} d={d} transform="translate(0 2)" />
      ))}
    </g>
    <g fill="none" stroke="rgba(2,5,11,0.55)" strokeWidth="1.6">
      {STONE_JOINTS.map((d, i) => (
        <path key={i} d={d} />
      ))}
    </g>
    {/* damp stains creeping up from the floor */}
    <g fill="rgba(12, 34, 40, 0.28)">
      <ellipse cx="188" cy="742" rx="84" ry="42" />
      <ellipse cx="322" cy="612" rx="42" ry="24" />
      <ellipse cx="470" cy="520" rx="20" ry="12" />
    </g>
    {/* hairline cracks in the masonry */}
    <g fill="none" stroke="rgba(2,5,10,0.62)" strokeWidth="2.1" strokeLinecap="round" strokeLinejoin="round">
      <path d="M 152 512 L 168 544 L 153 578 L 174 612" />
      <path d="M 306 356 L 292 396 L 312 422 L 298 456" />
      <path d="M 336 676 L 354 712 L 340 748 L 360 776" />
      <path d="M 60 300 L 72 330 L 62 352" />
    </g>

    {/* tall gothic windows */}
    {WINDOWS.map((win, i) => {
      const inner = lancetPath(win.cx, win.top + 7, win.bottom - 6, win.width - 14)
      const transom = win.top + (win.bottom - win.top) * 0.56
      const frameStroke = Math.max(1.6, win.width * 0.05)
      return (
        <g key={i}>
          <path
            d={win.path}
            fill="rgba(3,6,12,0.9)"
            stroke="rgba(136,166,214,0.18)"
            strokeWidth={win.width * 0.1}
          />
          <path d={win.path} fill="url(#hallWindow)" />
          <path d={win.path} fill="url(#hallWindowGlow)" opacity="0.5" />
          <path
            d={inner}
            fill="none"
            stroke="rgba(4,7,13,0.92)"
            strokeWidth={frameStroke}
          />
          <path
            d={`M ${win.cx} ${win.top + win.width * 0.7} V ${win.bottom - 2}`}
            stroke="rgba(4,7,13,0.88)"
            strokeWidth={frameStroke}
          />
          <path
            d={`M ${win.cx - win.half + 4} ${transom} H ${win.cx + win.half - 4}`}
            stroke="rgba(4,7,13,0.88)"
            strokeWidth={frameStroke}
          />
          <path
            d={`M ${win.cx - win.half} ${transom} L ${win.cx} ${win.top + win.width * 0.42} L ${win.cx + win.half} ${transom}`}
            fill="none"
            stroke="rgba(6,10,19,0.58)"
            strokeWidth="1.4"
          />
          <path
            d={`M ${win.cx - win.half} ${(transom + win.bottom) / 2} L ${win.cx + win.half} ${transom + (win.bottom - transom) * 0.3} M ${win.cx + win.half} ${(transom + win.bottom) / 2} L ${win.cx - win.half} ${transom + (win.bottom - transom) * 0.3}`}
            fill="none"
            stroke="rgba(6,10,19,0.4)"
            strokeWidth="1.2"
          />
        </g>
      )
    })}

    {/* stone pilasters with wall torches */}
    {PILLARS.map((pillar, i) => {
      const half = pillar.width / 2
      const torchY = pillar.top + (pillar.bottom - pillar.top) * 0.37
      const flameDelay = `${(-i * 0.47).toFixed(2)}s`
      const glowDelay = `${(-i * 0.71).toFixed(2)}s`
      return (
        <g key={i}>
          <polygon
            points={`${pillar.x - half},${pillar.top} ${pillar.x + half},${pillar.top} ${pillar.x + half},${pillar.bottom} ${pillar.x - half},${pillar.bottom}`}
            fill="url(#hallPillar)"
          />
          <line
            x1={pillar.x - half}
            y1={pillar.top}
            x2={pillar.x - half}
            y2={pillar.bottom}
            stroke="rgba(170,198,240,0.12)"
            strokeWidth="1.5"
          />
          <line
            x1={pillar.x + half}
            y1={pillar.top}
            x2={pillar.x + half}
            y2={pillar.bottom}
            stroke="rgba(0,0,0,0.6)"
            strokeWidth="1.6"
          />
          {[0.14, 0.5, 0.86].map((r) => {
            const y = pillar.top + (pillar.bottom - pillar.top) * r
            return (
              <rect
                key={r}
                x={pillar.x - half - 5}
                y={y - 4}
                width={pillar.width + 10}
                height="8"
                rx="1.5"
                fill="#0d1524"
                stroke="rgba(160,190,235,0.14)"
                strokeWidth="1"
              />
            )
          })}
          <g transform={`translate(${pillar.x} ${torchY}) scale(${pillar.torchScale.toFixed(3)})`}>
            <circle
              className="hall-torch-glow"
              style={{ animationDelay: glowDelay }}
              cx="0"
              cy="-22"
              r="92"
              fill="url(#hallTorchGlow)"
            />
            <path d="M -4 8 L -2.5 46 H 2.5 L 4 8 Z" fill="#0a0705" />
            <path
              d="M -15 8 H 15 L 9 -2 H -9 Z"
              fill="#4a3519"
              stroke="#160e06"
              strokeWidth="1.5"
            />
            <g className="hall-torch-flame" style={{ animationDelay: flameDelay }}>
              <path
                d="M 0 -34 C -10 -18 -7 -2 0 3 C 7 -2 10 -18 0 -34 Z"
                fill="url(#hallFlame)"
              />
              <path
                d="M 0 -22 C -4 -12 -4 -3 0 1 C 4 -3 4 -12 0 -22 Z"
                fill="#fff3d0"
                opacity="0.9"
              />
            </g>
          </g>
        </g>
      )
    })}

    {/* moonlight pouring through the windows */}
    {WINDOWS.map((win, i) => (
      <path
        key={`beam-${i}`}
        className="hall-beam"
        style={{ animationDelay: `${(-i * 1.3).toFixed(1)}s` }}
        d={`M ${win.cx - win.half} ${win.top + win.width * 1.9} L ${win.cx + win.half} ${win.top + win.width * 1.1} L ${win.cx + win.width + 320} ${VIEW_H} L ${win.cx + 60} ${VIEW_H} Z`}
        fill="url(#hallBeam)"
      />
    ))}
  </g>
)

const CorridorScene = () => (
  <svg
    className="hallway-art"
    viewBox={`0 0 ${VIEW_W} ${VIEW_H}`}
    preserveAspectRatio="xMidYMid slice"
    xmlns="http://www.w3.org/2000/svg"
    aria-hidden="true"
    focusable="false"
  >
    <defs>
      <linearGradient id="hallCeiling" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0" stopColor="#010307" />
        <stop offset="0.6" stopColor="#060c17" />
        <stop offset="1" stopColor="#0b1424" />
      </linearGradient>
      <linearGradient id="hallFloor" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0" stopColor="#0b1422" />
        <stop offset="0.45" stopColor="#070d18" />
        <stop offset="1" stopColor="#03060b" />
      </linearGradient>
      <linearGradient id="hallWall" x1="0" y1="0" x2="1" y2="0.2">
        <stop offset="0" stopColor="#101b2f" />
        <stop offset="0.55" stopColor="#0a1322" />
        <stop offset="1" stopColor="#070d18" />
      </linearGradient>
      <linearGradient id="hallPillar" x1="0" y1="0" x2="1" y2="0">
        <stop offset="0" stopColor="#18243c" />
        <stop offset="0.45" stopColor="#0f182a" />
        <stop offset="1" stopColor="#070c16" />
      </linearGradient>
      <linearGradient id="hallWindow" x1="0" y1="0" x2="0.3" y2="1">
        <stop offset="0" stopColor="#9cbcf0" />
        <stop offset="0.35" stopColor="#5278bb" />
        <stop offset="0.75" stopColor="#253f75" />
        <stop offset="1" stopColor="#11203c" />
      </linearGradient>
      <radialGradient id="hallWindowGlow" cx="0.5" cy="0.42" r="0.6">
        <stop offset="0" stopColor="#e8f2ff" stopOpacity="0.52" />
        <stop offset="0.55" stopColor="#a9c8ff" stopOpacity="0.16" />
        <stop offset="1" stopColor="#a9c8ff" stopOpacity="0" />
      </radialGradient>
      <linearGradient id="hallBeam" x1="0.1" y1="0" x2="0.6" y2="1">
        <stop offset="0" stopColor="#b8d2ff" stopOpacity="0.22" />
        <stop offset="0.55" stopColor="#9fc0ff" stopOpacity="0.085" />
        <stop offset="1" stopColor="#9fc0ff" stopOpacity="0" />
      </linearGradient>
      <linearGradient id="hallBackWall" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0" stopColor="#0b1322" />
        <stop offset="1" stopColor="#050912" />
      </linearGradient>
      <linearGradient id="hallRunner" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0" stopColor="#24080e" />
        <stop offset="0.6" stopColor="#3f0d16" />
        <stop offset="1" stopColor="#2a090f" />
      </linearGradient>
      <radialGradient id="hallTorchGlow" cx="0.5" cy="0.5" r="0.5">
        <stop offset="0" stopColor="#ffc273" stopOpacity="0.5" />
        <stop offset="0.4" stopColor="#e58a38" stopOpacity="0.16" />
        <stop offset="1" stopColor="#e58a38" stopOpacity="0" />
      </radialGradient>
      <linearGradient id="hallFlame" x1="0" y1="1" x2="0" y2="0">
        <stop offset="0" stopColor="#ff8d2c" />
        <stop offset="0.5" stopColor="#ffc15c" />
        <stop offset="1" stopColor="#fff0c2" />
      </linearGradient>
      <radialGradient id="hallFloorMist" cx="0.5" cy="0.5" r="0.5">
        <stop offset="0" stopColor="#9cbbe8" stopOpacity="0.2" />
        <stop offset="0.55" stopColor="#89a8d8" stopOpacity="0.07" />
        <stop offset="1" stopColor="#89a8d8" stopOpacity="0" />
      </radialGradient>
      <linearGradient id="doorWood" x1="0" y1="0" x2="1" y2="0">
        <stop offset="0" stopColor="#24150c" />
        <stop offset="0.5" stopColor="#452815" />
        <stop offset="1" stopColor="#25150c" />
      </linearGradient>
      <linearGradient id="portalCore" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0" stopColor="#fff9e9" />
        <stop offset="1" stopColor="#f3d9a2" />
      </linearGradient>
      <radialGradient id="portalGlow" cx="0.5" cy="0.5" r="0.5">
        <stop offset="0" stopColor="#fff4d6" stopOpacity="0.85" />
        <stop offset="0.35" stopColor="#f2ce8e" stopOpacity="0.38" />
        <stop offset="1" stopColor="#f2ce8e" stopOpacity="0" />
      </radialGradient>
      <radialGradient id="hallHandFrost" cx="0.5" cy="0.5" r="0.5">
        <stop offset="0" stopColor="#d6e8ff" stopOpacity="0.34" />
        <stop offset="0.55" stopColor="#9bbde8" stopOpacity="0.12" />
        <stop offset="1" stopColor="#9bbde8" stopOpacity="0" />
      </radialGradient>
      <clipPath id="hallDoorClip">
        <path d={DOOR_PATH} />
      </clipPath>
    </defs>

    <rect width={VIEW_W} height={VIEW_H} fill="#02050a" />

    {/* vaulted ceiling */}
    <polygon
      points={`0,0 ${VIEW_W},0 ${FAR_RIGHT},${FAR_TOP} ${FAR_LEFT},${FAR_TOP}`}
      fill="url(#hallCeiling)"
    />
    {CEILING_RIBS.map((rib, i) => (
      <g key={i} fill="none" strokeLinecap="round">
        <path d={rib.d} stroke="#03060c" strokeWidth={rib.width} />
        <path
          d={rib.d}
          stroke="rgba(154,184,232,0.13)"
          strokeWidth={Math.max(1, rib.width * 0.16)}
          transform="translate(0 2)"
        />
      </g>
    ))}
    <path d={`M 720 ${FAR_TOP} L 720 0`} stroke="rgba(3,6,12,0.72)" strokeWidth="8" />

    {/* cobwebs drooping from the upper corners */}
    <Cobweb />
    <g transform={`translate(${VIEW_W} 0) scale(-1 1)`}>
      <Cobweb />
    </g>

    {/* stone floor + worn runner */}
    <polygon
      points={`0,${VIEW_H} ${FAR_LEFT},${FAR_BOTTOM} ${FAR_RIGHT},${FAR_BOTTOM} ${VIEW_W},${VIEW_H}`}
      fill="url(#hallFloor)"
    />
    <g fill="none" stroke="rgba(150,180,230,0.075)" strokeWidth="1.4">
      {FLOOR_H_LINES.map((d, i) => (
        <path key={i} d={d} />
      ))}
      {FLOOR_V_LINES.map((d, i) => (
        <path key={i} d={d} />
      ))}
    </g>
    <polygon
      points={`700,${FAR_BOTTOM} 740,${FAR_BOTTOM} 944,${VIEW_H} 496,${VIEW_H}`}
      fill="url(#hallRunner)"
      opacity="0.94"
    />
    <g fill="none" stroke="rgba(200,169,106,0.32)" strokeWidth="2">
      <path d={`M 698 ${FAR_BOTTOM} L 524 ${VIEW_H}`} />
      <path d={`M 742 ${FAR_BOTTOM} L 916 ${VIEW_H}`} />
    </g>
    <g fill="none" stroke="rgba(200,169,106,0.2)" strokeWidth="1.6">
      {[
        [652, 8],
        [700, 13],
        [768, 21],
        [852, 33],
      ].map(([y, s]) => (
        <polygon
          key={y}
          points={`720,${y - s} ${720 + s * 0.62},${y} 720,${y + s} ${720 - s * 0.62},${y}`}
        />
      ))}
    </g>
    {/* low mist pooling on the flagstones */}
    <ellipse cx="720" cy="568" rx="290" ry="72" fill="url(#hallFloorMist)" />

    {/* perspective side walls */}
    <SideWall />
    <g transform={`translate(${VIEW_W} 0) scale(-1 1)`}>
      <SideWall />
    </g>

    {/* far wall and arched double door */}
    <rect
      x={FAR_LEFT}
      y={FAR_TOP}
      width={FAR_RIGHT - FAR_LEFT}
      height={FAR_BOTTOM - FAR_TOP}
      fill="url(#hallBackWall)"
    />
    <path
      d={`M ${FAR_LEFT} ${FAR_TOP + 26} H ${FAR_RIGHT} M ${FAR_LEFT} ${FAR_TOP + 128} H ${FAR_RIGHT} M ${FAR_LEFT} ${FAR_TOP + 236} H ${FAR_RIGHT}`}
      stroke="rgba(2,5,11,0.6)"
      strokeWidth="2"
    />
    {/* faint far-wall cracks */}
    <path
      d="M 664 330 L 672 356 L 662 374 M 776 388 L 768 410 L 778 426"
      fill="none"
      stroke="rgba(2,5,10,0.55)"
      strokeWidth="1.8"
      strokeLinecap="round"
    />
    <path
      d={DOOR_FRAME_PATH}
      fill="rgba(4,7,14,0.92)"
      stroke="rgba(140,172,224,0.22)"
      strokeWidth="2"
    />
    <path d={DOOR_PATH} fill="#04060c" stroke="#0e182a" strokeWidth="4" />

    {/* tiny sconces flanking the far door */}
    {[
      { x: 666, d: '-0.6s' },
      { x: 774, d: '-1.9s' },
    ].map((sconce) => (
      <g key={sconce.x} transform={`translate(${sconce.x} 430) scale(0.5)`}>
        <circle cx="0" cy="-22" r="80" fill="url(#hallTorchGlow)" opacity="0.8" />
        <path d="M -4 8 L -2.5 44 H 2.5 L 4 8 Z" fill="#0a0705" />
        <path d="M -13 8 H 13 L 8 -1 H -8 Z" fill="#4a3519" />
        <g className="hall-torch-flame" style={{ animationDelay: sconce.d }}>
          <path d="M 0 -32 C -9 -17 -6 -2 0 3 C 6 -2 9 -17 0 -32 Z" fill="url(#hallFlame)" />
        </g>
      </g>
    ))}

    <circle
      className="door-portal-glow"
      cx="720"
      cy="470"
      r="290"
      fill="url(#portalGlow)"
    />
    <g clipPath="url(#hallDoorClip)">
      <rect
        className="door-portal-core"
        x="686"
        y="336"
        width="68"
        height="278"
        fill="url(#portalCore)"
      />

      <g className="door-leaf door-leaf--left">
        <rect x="690" y="338" width="30" height="272" fill="url(#doorWood)" />
        <path
          d="M 700 342 V 606 M 710 342 V 606"
          stroke="rgba(12,7,3,0.64)"
          strokeWidth="1.6"
        />
        <rect x="690" y="388" width="30" height="6" fill="#18263a" opacity="0.85" />
        <rect x="690" y="468" width="30" height="6" fill="#18263a" opacity="0.85" />
        <rect x="690" y="548" width="30" height="6" fill="#18263a" opacity="0.85" />
        {[696, 705, 714].map((x) => (
          <g key={x}>
            <circle cx={x} cy="385" r="1.4" fill="rgba(200,169,106,0.5)" />
            <circle cx={x} cy="472" r="1.4" fill="rgba(200,169,106,0.5)" />
            <circle cx={x} cy="552" r="1.4" fill="rgba(200,169,106,0.5)" />
          </g>
        ))}
        <circle
          cx="716"
          cy="496"
          r="4"
          fill="none"
          stroke="rgba(200,169,106,0.78)"
          strokeWidth="1.8"
        />
      </g>

      <g className="door-leaf door-leaf--right">
        <rect x="720" y="338" width="30" height="272" fill="url(#doorWood)" />
        <path
          d="M 730 342 V 606 M 740 342 V 606"
          stroke="rgba(12,7,3,0.64)"
          strokeWidth="1.6"
        />
        <rect x="720" y="388" width="30" height="6" fill="#18263a" opacity="0.85" />
        <rect x="720" y="468" width="30" height="6" fill="#18263a" opacity="0.85" />
        <rect x="720" y="548" width="30" height="6" fill="#18263a" opacity="0.85" />
        {[726, 735, 744].map((x) => (
          <g key={x}>
            <circle cx={x} cy="385" r="1.4" fill="rgba(200,169,106,0.5)" />
            <circle cx={x} cy="472" r="1.4" fill="rgba(200,169,106,0.5)" />
            <circle cx={x} cy="552" r="1.4" fill="rgba(200,169,106,0.5)" />
          </g>
        ))}
        <circle
          cx="724"
          cy="496"
          r="4"
          fill="none"
          stroke="rgba(200,169,106,0.78)"
          strokeWidth="1.8"
        />
      </g>
    </g>

    {/* a gaunt, bony hand pressing out of the dark right-hand window */}
    <g className="hall-hand">
      <ellipse cx="1135" cy="435" rx="128" ry="118" fill="url(#hallHandFrost)" />
      {/* cold shadow smeared on the glass behind the hand */}
      <path
        d="M 1156 356 C 1172 378 1182 420 1180 468 C 1178 494 1168 512 1154 524 C 1168 528 1196 516 1208 492 C 1220 462 1216 402 1188 364 Z"
        fill="#03060c"
        opacity="0.72"
      />
      {/* wrist and forearm swallowed by the dark frame */}
      <path
        d="M 1204 388 C 1224 396 1232 426 1228 462 C 1225 490 1214 510 1196 520 L 1174 498 C 1190 486 1198 462 1196 432 C 1194 414 1188 402 1174 394 Z"
        fill="#49565e"
        opacity="0.88"
      />
      {/* narrow back of the hand */}
      <path
        d="M 1200 388 C 1182 380 1160 384 1146 396 C 1134 407 1132 428 1141 446 C 1150 462 1170 472 1190 468 C 1204 464 1210 448 1206 426 C 1203 410 1203 398 1200 388 Z"
        fill="#c5d0d4"
        stroke="#58666e"
        strokeWidth="2"
      />
      {/* stretched tendons */}
      <g fill="none" stroke="rgba(72,86,94,0.55)" strokeWidth="1.7" strokeLinecap="round">
        <path d="M 1196 400 C 1178 400 1160 406 1146 416" />
        <path d="M 1198 418 C 1180 420 1162 426 1148 436" />
        <path d="M 1198 438 C 1180 440 1164 448 1152 456" />
      </g>

      {/* long bony fingers curled around the window frame */}
      <g fill="none" strokeLinecap="round" strokeLinejoin="round">
        <path d="M 1154 398 Q 1130 382 1102 374 Q 1082 368 1068 376 Q 1060 382 1066 390" stroke="#3f4c54" strokeWidth="12.5" />
        <path d="M 1152 416 Q 1124 404 1094 402 Q 1070 401 1058 410 Q 1050 417 1056 425" stroke="#3f4c54" strokeWidth="12.5" />
        <path d="M 1152 436 Q 1126 430 1100 434 Q 1078 438 1066 448 Q 1058 455 1064 463" stroke="#3f4c54" strokeWidth="12.5" />
        <path d="M 1166 458 Q 1142 468 1120 478 Q 1104 485 1094 496" stroke="#3f4c54" strokeWidth="13" />

        <path d="M 1154 398 Q 1130 382 1102 374 Q 1082 368 1068 376 Q 1060 382 1066 390" stroke="#c8d3d7" strokeWidth="8.4" />
        <path d="M 1152 416 Q 1124 404 1094 402 Q 1070 401 1058 410 Q 1050 417 1056 425" stroke="#c2cdd1" strokeWidth="8.4" />
        <path d="M 1152 436 Q 1126 430 1100 434 Q 1078 438 1066 448 Q 1058 455 1064 463" stroke="#bcc7cb" strokeWidth="8" />
        <path d="M 1166 458 Q 1142 468 1120 478 Q 1104 485 1094 496" stroke="#b8c3c7" strokeWidth="8.8" />

        <path d="M 1154 395 Q 1130 379 1102 371 Q 1082 365 1068 373" stroke="rgba(240,248,250,0.32)" strokeWidth="2" />
        <path d="M 1152 413 Q 1124 401 1094 399 Q 1070 398 1058 407" stroke="rgba(240,248,250,0.26)" strokeWidth="2" />
      </g>

      {/* knuckles */}
      <g fill="#9aa9b0" stroke="#55646c" strokeWidth="1.3">
        <ellipse cx="1136" cy="385" rx="4.6" ry="3.8" transform="rotate(-14 1136 385)" />
        <ellipse cx="1098" cy="373" rx="4.4" ry="3.7" transform="rotate(-8 1098 373)" />
        <ellipse cx="1118" cy="405" rx="4.5" ry="3.8" transform="rotate(4 1118 405)" />
        <ellipse cx="1084" cy="402" rx="4.2" ry="3.6" />
        <ellipse cx="1124" cy="431" rx="4.4" ry="3.7" transform="rotate(6 1124 431)" />
        <ellipse cx="1088" cy="438" rx="4.1" ry="3.5" />
        <ellipse cx="1150" cy="464" rx="4.3" ry="3.6" />
        <ellipse cx="1116" cy="480" rx="4" ry="3.4" />
      </g>

      {/* dark nails at the finger tips */}
      <g fill="#3c474e">
        <ellipse cx="1067" cy="384" rx="3.4" ry="4.4" transform="rotate(-32 1067 384)" />
        <ellipse cx="1057" cy="420" rx="3.4" ry="4.4" transform="rotate(-38 1057 420)" />
        <ellipse cx="1064" cy="457" rx="3.3" ry="4.3" transform="rotate(-34 1064 457)" />
        <ellipse cx="1097" cy="493" rx="3.3" ry="4.2" transform="rotate(-18 1097 493)" />
      </g>
      {/* scratches scraped across the glass beside the fingers */}
      <g fill="none" stroke="rgba(220,238,255,0.32)" strokeWidth="1.3" strokeLinecap="round">
        <path d="M 1186 388 Q 1156 402 1110 392" />
        <path d="M 1188 402 Q 1158 420 1114 412" />
        <path d="M 1184 452 Q 1156 466 1124 470" />
      </g>
    </g>

    {/* drifting dust in the cold air */}
    <g>
      {MOTES.map((mote, i) => (
        <circle
          key={i}
          className="hall-mote"
          cx={mote.cx}
          cy={mote.cy}
          r={mote.r}
          fill="#cfe0ff"
          style={{ animationDuration: mote.dur, animationDelay: mote.delay }}
        />
      ))}
    </g>

    {/* lightning bolts ripping across the vault */}
    <g
      className="hall-bolt hall-bolt--a"
      fill="none"
      stroke="#eef5ff"
      strokeWidth="3.2"
      strokeLinejoin="round"
      strokeLinecap="round"
    >
      <path d="M 1012 -8 L 952 118 L 1004 134 L 906 266 L 954 274 L 834 452" />
      <path d="M 952 118 L 1024 158 L 996 216 L 1072 258" strokeWidth="1.5" opacity="0.62" />
    </g>
    <g
      className="hall-bolt hall-bolt--b"
      fill="none"
      stroke="#eef5ff"
      strokeWidth="3.2"
      strokeLinejoin="round"
      strokeLinecap="round"
    >
      <path d="M 452 -8 L 506 126 L 458 142 L 544 276 L 498 284 L 604 470" />
      <path d="M 506 126 L 434 168 L 466 224 L 388 262" strokeWidth="1.5" opacity="0.62" />
    </g>
  </svg>
)

/**
 * The East Wing: after the castle shatters, the visitor lands in a long, old
 * castle corridor. A tiny sheet ghost drifts along the far wall, a hand grips
 * one of the side windows, lightning reveals the ghost staring back — then it
 * rushes the screen. Luna leaps in and chases it off, the far doors swing open,
 * and she walks through while the camera follows her into the light.
 */
const playStageSfx = (stage) => {
  switch (stage) {
    case 'wander':
      playSfx('ghostBoo', { volume: 0.55, delay: 0.1 })
      break
    case 'hand':
      playSfx('handScrape')
      break
    case 'stare':
      playSfx('lightning', { volume: 0.85 })
      playSfx('ghostBoo', { volume: 0.48, delay: 0.35 })
      break
    case 'approach':
      playSfx('whisper')
      playSfx('lightning', { volume: 0.55, delay: 0.04 })
      break
    case 'rush':
      playSfx('ghostBoo', { volume: 0.95 })
      playSfx('lightning', { volume: 0.8, delay: 0.04 })
      break
    case 'scare':
      playSfx('catAttack')
      break
    case 'door':
      playSfx('doorOpen')
      break
    case 'flash':
      playSfx('reveal')
      break
    default:
      break
  }
}

const HauntedHallway = () => {
  const [stage, setStage] = useState('wander')

  useEffect(() => {
    let cancelled = false
    const timers = SCHEDULE.map(({ at, stage: next }) =>
      setTimeout(() => {
        if (cancelled) return
        setStage(next)
        playStageSfx(next)
      }, at),
    )
    return () => {
      cancelled = true
      timers.forEach((id) => clearTimeout(id))
    }
  }, [])

  const catVisible = stage === 'scare' || stage === 'door'
  const catMood = stage === 'scare' ? 'leaping' : 'walk'

  return (
    <div className="hallway-root fixed inset-0 z-[47] overflow-hidden" aria-hidden="true">
      <div className="hallway-scene" data-stage={stage}>
        <div className="hallway-world">
          <CorridorScene />

          {/* the little sheet ghost */}
          <div className="hallway-ghost-wrap">
            <span className="hallway-ghost-glow" />
            <div className="hallway-ghost">
              <svg viewBox="0 0 160 220" xmlns="http://www.w3.org/2000/svg">
                <path
                  d="M80 18 C44 18 26 48 26 88 V164 C26 176 34 184 43 179 C49 175 53 179 56 185 C63 196 74 192 78 182 C82 174 88 174 92 184 C97 198 112 196 117 180 C120 170 127 172 134 179 C145 188 154 176 154 162 V88 C154 48 116 18 80 18 Z"
                  fill="#f6f4ec"
                  opacity="0.88"
                />
                <path
                  d="M80 24 C50 24 34 52 34 88 V152 C34 164 42 170 48 168 C44 120 56 62 82 30 Z"
                  fill="#ffffff"
                  opacity="0.5"
                />
                <path
                  d="M122 74 C136 84 142 104 140 126 C148 122 154 112 154 98 V88 C154 78 148 68 140 62 Z"
                  fill="#dedbd0"
                  opacity="0.6"
                />
                {GHOST_EYES.map((eye) => (
                  <ellipse
                    key={eye.cx}
                    cx={eye.cx}
                    cy={eye.cy}
                    rx={eye.rx}
                    ry={eye.ry}
                    fill="#030409"
                  />
                ))}
              </svg>
            </div>
          </div>

        </div>

        {/* Luna leaps in to chase the ghost away, then walks through the door.
            Kept outside the zooming world so the camera push never balloons or
            crops her. */}
        {catVisible && (
          <div className="hallway-cat-wrap">
            {stage === 'scare' && <span className="hallway-cat-bubble">HSSSS!</span>}
            <div className="hallway-cat">
              <GingerCat mood={catMood} className="hallway-cat-canvas" />
            </div>
          </div>
        )}

        {/* drifting fog */}
        <div className="hallway-fog hallway-fog--a" />
        <div className="hallway-fog hallway-fog--b" />
        <div className="hallway-fog hallway-fog--c" />

        {/* lightning washes */}
        <div className="hallway-lightning hallway-lightning--a" />
        <div className="hallway-lightning hallway-lightning--b" />
        <div className="hallway-lightning hallway-lightning--c" />

        <div className="hallway-enter-flash" />
        <div className="hallway-flash" />
        <div className="hallway-vignette" />
        <p className="hallway-caption">
          <span className="hallway-caption-dot" /> The East Wing
        </p>
      </div>
    </div>
  )
}

export default HauntedHallway
