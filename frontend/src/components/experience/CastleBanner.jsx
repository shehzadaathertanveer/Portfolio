import { useId } from 'react'

/**
 * Heraldic wall banner hung beside the gothic window — wine velvet, gilt
 * borders and the house monogram.
 */
const CastleBanner = () => {
  const uid = useId().replace(/[^a-zA-Z0-9]/g, '')
  const id = (name) => `${uid}-${name}`

  return (
    <div className="room-banner" aria-hidden="true">
      <svg viewBox="0 0 180 380" xmlns="http://www.w3.org/2000/svg">
        <defs>
          <linearGradient id={id('cloth')} x1="0" y1="0" x2="1" y2="0">
            <stop offset="0" stopColor="#2a0912" />
            <stop offset="0.22" stopColor="#531525" />
            <stop offset="0.48" stopColor="#6a1c2d" />
            <stop offset="0.72" stopColor="#45111f" />
            <stop offset="1" stopColor="#22070f" />
          </linearGradient>
          <linearGradient id={id('rod')} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stopColor="#f0d9a6" />
            <stop offset="0.5" stopColor="#b28c50" />
            <stop offset="1" stopColor="#5c431f" />
          </linearGradient>
          <linearGradient id={id('fold')} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stopColor="#000" stopOpacity="0.45" />
            <stop offset="0.12" stopColor="#000" stopOpacity="0" />
            <stop offset="0.8" stopColor="#000" stopOpacity="0" />
            <stop offset="1" stopColor="#000" stopOpacity="0.4" />
          </linearGradient>
          <radialGradient id={id('medal')} cx="0.5" cy="0.5" r="0.5">
            <stop offset="0" stopColor="#e6d2a4" stopOpacity="0.16" />
            <stop offset="1" stopColor="#e6d2a4" stopOpacity="0" />
          </radialGradient>
        </defs>

        <g className="banner-sway">
          {/* iron wall rod */}
          <rect x="8" y="12" width="164" height="6" rx="3" fill={`url(#${id('rod')})`} />
          <circle cx="7" cy="15" r="6" fill={`url(#${id('rod')})`} />
          <circle cx="173" cy="15" r="6" fill={`url(#${id('rod')})`} />

          {/* hanging loops */}
          <g fill="#b28c50">
            {[34, 72, 108, 146].map((x) => (
              <rect key={x} x={x - 3} y="18" width="6" height="12" rx="3" />
            ))}
          </g>

          {/* cloth */}
          <path
            d="M 26 26 H 154 V 314 L 90 352 L 26 314 Z"
            fill={`url(#${id('cloth')})`}
            stroke="#170509"
            strokeWidth="2"
          />
          <path d="M 26 26 H 154 V 314 L 90 352 L 26 314 Z" fill={`url(#${id('fold')})`} />
          {/* woven fold light */}
          <path d="M 62 28 V 326" stroke="rgba(255, 205, 190, 0.08)" strokeWidth="10" />
          <path d="M 118 28 V 326" stroke="rgba(0, 0, 0, 0.16)" strokeWidth="12" />

          {/* gilt borders */}
          <path
            d="M 34 38 V 308 L 90 339 L 146 308 V 38"
            fill="none"
            stroke="#c8a96a"
            strokeOpacity="0.7"
            strokeWidth="2.4"
          />
          <path
            d="M 40 44 V 304 L 90 331 L 140 304 V 44"
            fill="none"
            stroke="#c8a96a"
            strokeOpacity="0.3"
            strokeWidth="1.2"
          />

          {/* crest: crescent moon, star and monogram */}
          <circle cx="90" cy="160" r="46" fill={`url(#${id('medal')})`} />
          <g transform="translate(90 118)" fill="#d9bc82">
            <path
              d="M 4 -16 A 16 16 0 1 0 4 16 A 12.5 12.5 0 1 1 4 -16 Z"
              opacity="0.9"
            />
            <path d="M 14 -7 L 16.6 -1.4 L 22 -1.4 L 17.8 2.2 L 19.4 8 L 14 4.8 L 8.6 8 L 10.2 2.2 L 6 -1.4 L 11.4 -1.4 Z" />
          </g>
          <line x1="66" y1="150" x2="114" y2="150" stroke="#c8a96a" strokeOpacity="0.5" strokeWidth="1.2" />
          <text
            x="90"
            y="206"
            textAnchor="middle"
            fontFamily="'Instrument Serif', 'Playfair Display', Georgia, serif"
            fontSize="50"
            fill="#e6d2a4"
            fillOpacity="0.86"
            letterSpacing="1"
          >
            SA
          </text>
          <path
            d="M 74 222 H 106 M 82 228 H 98"
            stroke="#c8a96a"
            strokeOpacity="0.45"
            strokeWidth="1.2"
          />
          <text
            x="90"
            y="252"
            textAnchor="middle"
            fontFamily="'Manrope', sans-serif"
            fontSize="7.5"
            letterSpacing="2.6"
            fill="#c8a96a"
            fillOpacity="0.62"
          >
            MMXXVI
          </text>

          {/* tassel at the point */}
          <g transform="translate(90 350)" fill="#c8a96a">
            <circle cx="0" cy="2" r="3.6" />
            <path d="M -4 6 L 4 6 L 6 22 Q 0 26 -6 22 Z" fill="#a9844b" />
          </g>
        </g>
      </svg>
    </div>
  )
}

export default CastleBanner
