# Portfolio Frontend

React 19 + Vite 8 + Tailwind CSS v4 frontend for Shehzada Ather's portfolio.

```bash
npm install
npm run dev      # http://localhost:5173 (proxies /api → http://localhost:5000)
npm run lint     # oxlint
npm run build    # production bundle in dist/
```

See the [root README](../README.md) for the full feature tour, API reference, admin path (`/studio-7f3a9c`), intro sequence timings and lighting model.

## Where things live

- `src/pages/Experience.jsx` — orchestrates the castle chamber, meltdown phases, revealed site and the Feed Luna game.
- `src/hooks/useIntroSequence.js` — phase machine (`INTRO → YAWN → ANGRY → ATTACK → CHAOS → WORLDS → BOOM → REVEAL`), world-flip timings and reduced-motion behaviour.
- `src/components/experience/` — castle room objects (`RoomScene`, `CastleBackdrop`, `CastleWindow`, `CastleBanner`, `Curtain`, `RoomTable`, `PixelLuna`), meltdown visuals (`ShatterCanvas`, `GlitchChaos`, `WorldFlip`, `BoomFlash`), `FeedCat`, `GlassCursor`.
- `src/components/sections/` — revealed page sections (`IntroHero`, `ProjectsWall`, `CatGuide`, `ContactSection`).
- `src/components/admin/` — studio login/dashboard, project manager, message inbox, `VisitStats`, `LunaPanel` (cat name + feed stats).
- `src/context/CatContext.jsx` — shares the persisted cat name from `GET /api/settings` across the site.
- `src/index.css` — Tailwind v4 theme plus all room/curtain/cat/meltdown/reveal/reduced-motion styles.
