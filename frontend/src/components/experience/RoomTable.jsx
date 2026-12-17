import { useCallback, useEffect, useId, useRef, useState } from 'react'

const CORD_MAX = 76
const CORD_TOGGLE = 34
const VIEW_H = 306

/**
 * A carved gothic side table holding a brass castle lantern and a stack of
 * well-worn books. Clicking the table (or the pull cord) toggles the lantern.
 * The cord can also be dragged down — it stretches, springs back, and a proper
 * pull toggles the lamp just like a real lantern chain.
 */
const RoomTable = ({ on, onToggle }) => {
  const uid = useId().replace(/[^a-zA-Z0-9]/g, '')
  const id = (name) => `${uid}-${name}`

  const svgRef = useRef(null)
  const dragRef = useRef(null)
  const pullRef = useRef(0)
  const springRef = useRef(0)
  const justToggledRef = useRef(false)
  const suppressTimerRef = useRef(0)
  const [pull, setPull] = useState(0)
  const [dragging, setDragging] = useState(false)

  const stopSpring = useCallback(() => {
    if (springRef.current) {
      cancelAnimationFrame(springRef.current)
      springRef.current = 0
    }
  }, [])

  useEffect(
    () => () => {
      stopSpring()
      clearTimeout(suppressTimerRef.current)
    },
    [stopSpring],
  )

  const springBack = useCallback(
    (from) => {
      stopSpring()
      if (from <= 0.5) {
        pullRef.current = 0
        setPull(0)
        return
      }
      const startedAt = performance.now()
      const run = (now) => {
        const t = Math.min(1, (now - startedAt) / 640)
        // Damped spring: falls quickly, gives a tiny bounce, then settles.
        const value = Math.max(0, from * Math.exp(-6.4 * t) * Math.cos(11 * t))
        pullRef.current = value
        setPull(value)
        if (t < 1) {
          springRef.current = requestAnimationFrame(run)
        } else {
          springRef.current = 0
          pullRef.current = 0
          setPull(0)
        }
      }
      springRef.current = requestAnimationFrame(run)
    },
    [stopSpring],
  )

  const handleCordPointerDown = (event) => {
    if (event.pointerType === 'mouse' && event.button !== 0) return
    event.stopPropagation()
    const svg = svgRef.current
    const rect = svg?.getBoundingClientRect()
    if (!rect || rect.height === 0) return
    stopSpring()
    const drag = {
      pointerId: event.pointerId,
      startY: event.clientY,
      perPx: VIEW_H / rect.height,
    }
    dragRef.current = drag
    setDragging(true)

    const onMove = (moveEvent) => {
      if (drag.pointerId !== undefined && moveEvent.pointerId !== drag.pointerId) return
      const delta = Math.max(0, Math.min(CORD_MAX, (moveEvent.clientY - drag.startY) * drag.perPx))
      pullRef.current = delta
      setPull(delta)
    }

    const onEnd = (endEvent) => {
      window.removeEventListener('pointermove', onMove)
      window.removeEventListener('pointerup', onEnd)
      window.removeEventListener('pointercancel', onEnd)
      if (
        endEvent?.pointerId !== undefined &&
        drag.pointerId !== undefined &&
        endEvent.pointerId !== drag.pointerId
      ) {
        return
      }
      if (dragRef.current !== drag) return
      dragRef.current = null
      setDragging(false)
      const pulled = pullRef.current
      if (pulled >= CORD_TOGGLE) {
        justToggledRef.current = true
        clearTimeout(suppressTimerRef.current)
        suppressTimerRef.current = setTimeout(() => {
          justToggledRef.current = false
        }, 160)
        onToggle?.()
      }
      springBack(pulled)
    }

    window.addEventListener('pointermove', onMove)
    window.addEventListener('pointerup', onEnd)
    window.addEventListener('pointercancel', onEnd)
  }

  const handleCordClick = (event) => {
    event.stopPropagation()
    if (justToggledRef.current) {
      justToggledRef.current = false
      clearTimeout(suppressTimerRef.current)
      return
    }
    onToggle?.()
  }

  const beadY = 242 + pull

  return (
    <div className="room-table-wrap">
      <button
        type="button"
        className="room-table"
        onClick={onToggle}
        aria-pressed={on}
        aria-label={on ? 'Turn the lantern off' : 'Turn the lantern on'}
        title={on ? 'Turn the lantern off' : 'Turn the lantern on'}
      >
        <svg viewBox="0 -26 240 306" aria-hidden="true" xmlns="http://www.w3.org/2000/svg">
          <defs>
            <linearGradient id={id('woodTop')} x1="0" y1="0" x2="0" y2="1">
              <stop offset="0" stopColor="#8a6038" />
              <stop offset="0.5" stopColor="#5d3d20" />
              <stop offset="1" stopColor="#3a2513" />
            </linearGradient>
            <linearGradient id={id('woodFront')} x1="0" y1="0" x2="0" y2="1">
              <stop offset="0" stopColor="#4a3019" />
              <stop offset="0.55" stopColor="#2e1c0e" />
              <stop offset="1" stopColor="#1a0f07" />
            </linearGradient>
            <linearGradient id={id('woodLeg')} x1="0" y1="0" x2="1" y2="0">
              <stop offset="0" stopColor="#1c1008" />
              <stop offset="0.4" stopColor="#4a3019" />
              <stop offset="0.72" stopColor="#33200f" />
              <stop offset="1" stopColor="#140c06" />
            </linearGradient>
            <linearGradient id={id('woodApron')} x1="0" y1="0" x2="0" y2="1">
              <stop offset="0" stopColor="#3b2613" />
              <stop offset="1" stopColor="#1d1108" />
            </linearGradient>
            <linearGradient id={id('brass')} x1="0" y1="0" x2="1" y2="0">
              <stop offset="0" stopColor="#6f5328" />
              <stop offset="0.3" stopColor="#d9bd84" />
              <stop offset="0.52" stopColor="#f0dcae" />
              <stop offset="0.78" stopColor="#a17d45" />
              <stop offset="1" stopColor="#5a421e" />
            </linearGradient>
            <linearGradient id={id('roof')} x1="0" y1="0" x2="0" y2="1">
              <stop offset="0" stopColor="#e6cf9d" />
              <stop offset="0.35" stopColor="#a58147" />
              <stop offset="1" stopColor="#5c421f" />
            </linearGradient>
            <linearGradient id={id('glassOn')} x1="0" y1="0" x2="0" y2="1">
              <stop offset="0" stopColor="#fff6dc" />
              <stop offset="0.5" stopColor="#ffd98d" />
              <stop offset="1" stopColor="#e8a94b" />
            </linearGradient>
            <linearGradient id={id('glassOff')} x1="0" y1="0" x2="0" y2="1">
              <stop offset="0" stopColor="#3d4c65" />
              <stop offset="1" stopColor="#1b2538" />
            </linearGradient>
            <radialGradient id={id('halo')} cx="0.5" cy="0.5" r="0.5">
              <stop offset="0" stopColor="#ffe6b0" stopOpacity="0.9" />
              <stop offset="0.4" stopColor="#ffcf80" stopOpacity="0.34" />
              <stop offset="1" stopColor="#ffcf80" stopOpacity="0" />
            </radialGradient>
            <radialGradient id={id('pool')} cx="0.5" cy="0.5" r="0.5">
              <stop offset="0" stopColor="#ffd897" stopOpacity="0.55" />
              <stop offset="1" stopColor="#ffd897" stopOpacity="0" />
            </radialGradient>
            <radialGradient id={id('flame')} cx="0.5" cy="0.65" r="0.6">
              <stop offset="0" stopColor="#fffbe8" />
              <stop offset="0.5" stopColor="#ffd27a" />
              <stop offset="1" stopColor="#ff9d3c" />
            </radialGradient>
            <radialGradient id={id('bead')} cx="0.36" cy="0.32" r="0.72">
              <stop offset="0" stopColor="#fff3cf" />
              <stop offset="0.45" stopColor="#d9b877" />
              <stop offset="1" stopColor="#6f5328" />
            </radialGradient>
          </defs>

          {/* floor shadow */}
          <ellipse cx="120" cy="266" rx="104" ry="8" fill="#000" opacity="0.5" />

          {/* back stretcher + legs */}
          <path d="M 54 238 H 186" stroke="#1c1008" strokeWidth="7" opacity="0.85" />
          <path d="M 54 236.5 H 186" stroke="rgba(220, 180, 120, 0.18)" strokeWidth="1.2" />

          {/* carved legs */}
          <path d="M 36 206 H 58 L 55 242 L 48 262 H 37 Z" fill={`url(#${id('woodLeg')})`} />
          <path d="M 204 206 H 182 L 185 242 L 192 262 H 203 Z" fill={`url(#${id('woodLeg')})`} />
          <path d="M 42 214 V 254 M 198 214 V 254" stroke="rgba(220, 180, 120, 0.12)" strokeWidth="1.4" />

          {/* gothic apron */}
          <rect x="16" y="200" width="208" height="24" rx="1.5" fill={`url(#${id('woodApron')})`} />
          <rect x="16" y="200" width="208" height="2.4" fill="rgba(0, 0, 0, 0.4)" />
          <g fill="none" stroke="rgba(200, 169, 106, 0.5)" strokeWidth="1.4">
            <path d="M 42 214 V 211 Q 52 201 62 211 V 214" />
            <path d="M 78 214 V 211 Q 88 201 98 211 V 214" />
            <path d="M 142 214 V 211 Q 152 201 162 211 V 214" />
            <path d="M 178 214 V 211 Q 188 201 198 211 V 214" />
            <path d="M 120 202 L 128 212 L 120 222 L 112 212 Z" />
          </g>
          <circle cx="120" cy="212" r="2.6" fill="#c8a96a" opacity="0.8" />

          {/* table top */}
          <polygon points="16,176 224,176 234,190 6,190" fill={`url(#${id('woodTop')})`} />
          <polygon points="16,176 224,176 226,179 14,179" fill="rgba(240, 210, 160, 0.28)" />
          <rect x="6" y="190" width="228" height="11" rx="1.5" fill="#24150b" />
          <rect x="6" y="190" width="228" height="2.4" fill="rgba(0, 0, 0, 0.45)" />
          <line x1="18" y1="195" x2="222" y2="195" stroke="rgba(200, 169, 106, 0.24)" strokeWidth="1.2" />

          {/* warm pool on the table top */}
          <ellipse
            className="lamp-bulb-glow"
            cx="138"
            cy="182"
            rx="78"
            ry="9"
            fill={`url(#${id('pool')})`}
            style={{ opacity: on ? 1 : 0 }}
          />

          {/* stack of old books */}
          <g>
            <rect x="24" y="163" width="68" height="13" rx="2" fill="#471220" />
            <rect x="24" y="163" width="7" height="13" rx="2" fill="#2a0a13" />
            <rect x="88" y="165" width="4" height="9" rx="1" fill="#e6d2a4" opacity="0.55" />
            <line x1="36" y1="166" x2="78" y2="166" stroke="#c8a96a" strokeOpacity="0.6" strokeWidth="1.2" />
            <line x1="36" y1="172" x2="66" y2="172" stroke="#c8a96a" strokeOpacity="0.38" strokeWidth="1.2" />

            <rect x="30" y="151" width="58" height="12" rx="2" fill="#1d3a35" />
            <rect x="30" y="151" width="6" height="12" rx="2" fill="#122622" />
            <rect x="84" y="153" width="4" height="8" rx="1" fill="#e6d2a4" opacity="0.5" />
            <line x1="42" y1="157" x2="74" y2="157" stroke="#c8a96a" strokeOpacity="0.5" strokeWidth="1.2" />

            <rect x="38" y="141" width="44" height="10" rx="2" fill="#3c2a17" />
            <rect x="38" y="141" width="5" height="10" rx="2" fill="#22170b" />
            <circle cx="62" cy="146" r="2.6" fill="none" stroke="#c8a96a" strokeOpacity="0.65" strokeWidth="1.1" />
          </g>

          {/* enlarged lantern */}
          <g transform="translate(138 176) scale(1.3) translate(-138 -176)">
            {/* lantern halo */}
            <circle
              className="lamp-bulb-glow"
              cx="138"
              cy="108"
              r="88"
              fill={`url(#${id('halo')})`}
              style={{ opacity: on ? 1 : 0 }}
            />

            {/* lantern handle + finial */}
            <path
              d="M 122 64 C 122 30 154 30 154 64"
              fill="none"
              stroke={`url(#${id('brass')})`}
              strokeWidth="3.6"
              strokeLinecap="round"
            />
            <circle cx="138" cy="36" r="4" fill={`url(#${id('brass')})`} />

            {/* lantern roof */}
            <path d="M 100 88 L 138 60 L 176 88 Z" fill={`url(#${id('roof')})`} />
            <path d="M 138 61 L 138 88" stroke="rgba(255, 244, 214, 0.35)" strokeWidth="1.6" />
            <path d="M 100 88 L 138 60" stroke="rgba(255, 244, 214, 0.4)" strokeWidth="1.4" />
            <rect x="102" y="85" width="72" height="6" rx="2.5" fill={`url(#${id('brass')})`} />
            <circle cx="100" cy="88" r="4" fill={`url(#${id('brass')})`} />
            <circle cx="176" cy="88" r="4" fill={`url(#${id('brass')})`} />

            {/* glass housing */}
            <path
              d="M 106 91 H 170 L 162 136 H 114 Z"
              fill={on ? `url(#${id('glassOn')})` : `url(#${id('glassOff')})`}
              style={{ transition: 'fill 0.5s ease' }}
            />

            {/* candle flame */}
            <g className={`lantern-flame ${on ? 'is-on' : ''}`}>
              <path
                d="M 138 94 C 129 105 131 119 138 127 C 145 119 147 105 138 94 Z"
                fill={`url(#${id('flame')})`}
              />
              <path
                d="M 138 104 C 134 110 135 118 138 122 C 141 118 142 110 138 104 Z"
                fill="#fff8e2"
                opacity="0.9"
              />
            </g>

            {/* metal cage */}
            <path
              d="M 125 91 L 130 136 M 151 91 L 146 136"
              stroke="#6d5329"
              strokeWidth="2.6"
              opacity="0.85"
            />
            <rect x="135.5" y="91" width="5" height="46" fill="#7a5d2e" />
            <rect x="137" y="91" width="1.6" height="46" fill="rgba(255, 236, 190, 0.4)" />
            <rect x="105" y="92" width="66" height="2.2" fill="rgba(255, 240, 205, 0.25)" />
            <rect x="111" y="133" width="54" height="6" rx="2" fill={`url(#${id('brass')})`} />

            {/* lantern base + stem */}
            <rect x="133" y="139" width="10" height="22" fill={`url(#${id('brass')})`} />
            <circle cx="138" cy="153" r="6.4" fill={`url(#${id('brass')})`} />
            <circle cx="136.4" cy="151.4" r="2" fill="rgba(255, 244, 214, 0.55)" />
            <path d="M 120 165 H 156 L 166 176 H 110 Z" fill={`url(#${id('brass')})`} />
            <rect x="108" y="175" width="60" height="5" rx="2.5" fill="#5a421e" />
            <rect x="122" y="166" width="32" height="2" rx="1" fill="rgba(255, 244, 214, 0.35)" />
          </g>
        </svg>
      </button>

      {/* pull cord: draggable chain on the right side of the lantern, springing back after a pull */}
      <button
        type="button"
        className={`lamp-cord ${dragging ? 'is-pulling' : ''} ${on ? 'is-on' : 'is-off'}`}
        aria-label={`Pull the lantern cord to turn the lantern ${on ? 'off' : 'on'}`}
        aria-pressed={on}
        title={`Pull the cord — lantern ${on ? 'on' : 'off'}`}
        onClick={handleCordClick}
        onPointerDown={handleCordPointerDown}
      >
        <svg
          ref={svgRef}
          viewBox="0 -26 240 306"
          aria-hidden="true"
          xmlns="http://www.w3.org/2000/svg"
        >
          <defs>
            <linearGradient id={id('cordGold')} x1="0" y1="0" x2="1" y2="0">
              <stop offset="0" stopColor="#6b5028" />
              <stop offset="0.45" stopColor="#e6d2a4" />
              <stop offset="1" stopColor="#8a6a37" />
            </linearGradient>
          </defs>

          {/* anchor ring under the lantern base */}
          <circle cx="166" cy="178" r="2.3" fill="#7a5d2e" />
          <circle cx="165.4" cy="177.4" r="0.9" fill="rgba(255, 244, 214, 0.6)" />

          {/* stretched string + bead */}
          <line
            x1="166"
            y1="178"
            x2="166"
            y2={beadY - 4}
            stroke={`url(#${id('cordGold')})`}
            strokeWidth="2.3"
            strokeLinecap="round"
          />
          <line
            x1="166"
            y1="182"
            x2="166"
            y2={Math.max(184, beadY - 12)}
            stroke="rgba(255, 244, 214, 0.32)"
            strokeWidth="0.7"
            strokeDasharray="2.2 3.4"
            strokeLinecap="round"
          />
          <circle
            className="lamp-cord-glow"
            cx="166"
            cy={beadY}
            r="9"
            fill="rgba(255, 214, 130, 0.28)"
            style={{ opacity: on && !dragging ? 1 : 0 }}
          />
          <circle className="lamp-cord-bead" cx="166" cy={beadY} r="5.1" fill={`url(#${id('bead')})`} />
          <circle cx="164.3" cy={beadY - 1.7} r="1.35" fill="rgba(255, 248, 226, 0.75)" />
          <path
            d={`M 161.6 ${beadY + 4.4} H 170.4 L 172.2 ${beadY + 13.5} Q 166 ${beadY + 16.4} 159.8 ${beadY + 13.5} Z`}
            fill="#b28a4e"
          />
          <path
            d={`M 163.6 ${beadY + 5.4} L 162.4 ${beadY + 13.2} M 166 ${beadY + 5.4} L 166 ${beadY + 14} M 168.4 ${beadY + 5.4} L 169.6 ${beadY + 13.2}`}
            stroke="#7b5f33"
            strokeWidth="0.8"
            opacity="0.75"
            fill="none"
          />

          {/* generous invisible hit area along the whole chain */}
          <line className="lamp-cord-hit" x1="166" y1="170" x2="166" y2="262" />
        </svg>
      </button>
    </div>
  )
}

export default RoomTable
