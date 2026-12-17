# Shehzada Ather — Cinematic MERN Portfolio

A full-stack personal portfolio for **Shehzada Ather** (Web Developer & BSIT Student, Lahore, Pakistan) with a playable castle-chamber landing page, a pixel cat meltdown that flips through the multiverse, a brick-wall projects gallery, a contact form, and a private admin panel with visitor and cat analytics.

Repo: [github.com/shehzadaathertanveer/Portfolio](https://github.com/shehzadaathertanveer/Portfolio)

## ✨ Highlights

- **Castle chamber landing page** — no intro copy, just playable objects: a gothic casement window, velvet curtains on brass rods, a carved table with a brass lantern, the house banner, and Luna the pixel cat asleep on the stone sill (her tail hangs off the sill and sways while she dreams).
  - **Live lighting** — the lantern, the window sashes and how far the curtains are drawn each feed into the room light. Lantern off dims the room, opening the window spills in cool moonlight, closing the curtains blocks it. Darkest state stays readable, never pitch black.
  - **Curtains** — hover makes a small local bend in the velvet; drag slides a panel between its rod end and the centre stop (clamped, never leaves the rod). Coverage is reported back to the lighting.
  - **Window** — click the sashes to swing the casement open or shut.
  - **Lamp** — click the table/lantern to toggle it, or grab the brass pull cord beside the lantern and drag it freely in any direction: the string stays attached, stretches, toggles the lamp once pulled past its threshold and springs back. The table itself stays perfectly still.
- **Luna's meltdown** — click her on the sill: she stirs in her sleep, then wakes slowly from her sleeping loaf with a long stretch + yawn → opens her eyes → unsheathes her claws with a hiss → leaps at the screen → wild RGB glitch chaos + canvas glass shatter (2 s), flashing only the **starred projects** → 8 faster and faster reality flips between the intro page and the projects page → a spooky castle hallway where a little sheet ghost rushes the viewer and Luna chases it off → screen-wide white **BOOM** → the real site arrives.
- **Revealed portfolio** — an editorial intro hero (with Luna's portrait card and clear hire-me positioning), **About** (profile facts and core strengths), a **royal gallery** of projects with ornate gilt frames, cover-only wall frames and a clean image slider in the lightbox, **Skills & Services** (grouped stack, services, four-step process), contact section and footer. The sticky nav highlights the active section.
- **Starred projects** — mark up to **4** projects as starred in the studio. Only starred work appears in the intro meltdown flashes and the reality-flip snapshots. Project artwork can be a Cloudinary URL; paste URLs or upload directly with an unsigned preset. The wall frame always shows the cover only — the lightbox slider browses the full gallery (cover first).
- **Feed Luna** — the floating **Feed Luna** button hands you a pixel treat that follows your cursor. Luna chases it wherever you move; click (or tap) to drop the treat, she runs over, munches it with big googly eyes and floating hearts, and the feed is counted. Escape cancels. The wandering pixel cat hides while the game runs.
- **Admin studio** (`/studio-7f3a9c`) — JWT-protected dashboard with visitor insights, project CRUD, message inbox, and a **Luna** tab: rename the cat across the whole site and see feed stats (total treats, unique feeders, today, 7-day bar chart).
- **Global pixel companion** — a small procedural, Bayer-dithered ginger cat wanders the bottom of the revealed site (canvas-painted, no image assets). Drag her around if you catch her.
- **One shared cat engine** (`frontend/src/utils/gingerCat.js`) — all cat poses (sleeping loaf, stretching/yawn, awake, angry with claws, leaping, walk) are painted once per frame into an offscreen buffer, dithered with Bayer resampling and cached as small canvases. Components blit a single cached frame with `drawImage`, so animation costs almost nothing after the first pass.
- **Performance & accessibility** — GPU-friendly transforms, cached canvas frames, DPR capped at 2, particle caps, idle-stopped cursor glow, no backdrop-blur on animated layers, full `prefers-reduced-motion` path that skips straight to the revealed portfolio, keyboard-operable cat/cord/window and focus-visible styles.
- **Fully responsive** — verified from 360 px phones to 1440 px desktops without horizontal overflow.

## 🗂 Project Structure

```
PORTFOLIO/
├── backend/
│   ├── src/
│   │   ├── config/          # env.js, db.js
│   │   ├── controllers/     # auth, project, contact, visit, setting, feed
│   │   ├── middleware/      # asyncHandler, auth (JWT), validate, notFound, errorHandler
│   │   ├── models/          # Project, Message, Visit, Setting, Feed (Mongoose)
│   │   ├── routes/          # auth, project, contact, visit, setting, feed, index
│   │   ├── scripts/         # seedProjects.js (6 sample projects)
│   │   ├── services/        # project, contact, visit, setting, feed (data logic)
│   │   ├── utils/           # ApiError, ApiResponse
│   │   ├── app.js           # Express app
│   │   └── server.js        # bootstrap + graceful shutdown
│   ├── .env.example
│   └── package.json
└── frontend/
    ├── public/favicon.svg   # SA monogram + pixel cat
    ├── src/
    │   ├── api/             # axiosClient (auth header + error normalization)
    │   ├── components/
    │   │   ├── admin/       # AdminLogin, AdminDashboard, ProjectManager, ProjectForm, MessageInbox, VisitStats, LunaPanel
    │   │   ├── common/      # Button, Loader
    │   │   ├── experience/  # RoomScene, CastleBackdrop, CastleWindow, CastleBanner, Curtain, RoomTable (with pull cord), GingerCat, ShatterCanvas, GlitchChaos, WorldFlip, HauntedHallway, BoomFlash, FeedCat, GlassCursor
    │   │   ├── layout/      # Navbar, Footer
    │   │   ├── projects/    # BrickWall, ProjectArtwork, ProjectFrame, ProjectGallery, ProjectLightbox
    │   │   ├── sections/    # IntroHero, AboutJourney, ProjectsWall, SkillsToolkit, CatGuide, ContactSection
    │   │   └── MicroPixelGingerCat.jsx
    │   ├── context/         # CatContext (shared cat name + refresh)
    │   ├── hooks/           # useIntroSequence, useVisitTracker, usePointerTracker, useProjects, useContactForm
    │   ├── pages/           # Experience.jsx, NotFound.jsx, admin/AdminPage.jsx
    │   ├── routes/          # AppRoutes.jsx
    │   ├── services/        # auth, project, contact, visit, setting, feed
    │   ├── utils/           # constants.js, gingerCat.js (shared cat painter + frame cache), images.js (Cloudinary), cloudinary.js, random.js, visitor.js
    │   └── index.css        # Tailwind v4 + all keyframe animations
    └── package.json
```

## 🚀 Getting Started

### 1. Backend

```bash
cd backend
npm install
npm run seed   # optional: inserts 6 sample projects
npm run dev    # http://localhost:5000
```

Configure `backend/.env` (copy from `.env.example`):

```env
NODE_ENV=development
PORT=5000
MONGO_URI=mongodb://127.0.0.1:27017/portfolio
CLIENT_URL=http://localhost:5173
JWT_SECRET=change-this-to-a-long-random-secret-string-in-production
JWT_EXPIRES_IN=7d
ADMIN_USERNAME=admin
ADMIN_PASSWORD=ather-admin-2026
```

### 2. Frontend

```bash
cd frontend
npm install
npm run dev    # http://localhost:5173
```

Vite proxies `/api/*` to `http://localhost:5000`.

Optional Cloudinary uploads in the studio project form: copy `frontend/.env.example` to `frontend/.env` and add an unsigned upload preset (`VITE_CLOUDINARY_CLOUD_NAME`, `VITE_CLOUDINARY_UPLOAD_PRESET`). Pasting Cloudinary URLs works without any env setup; image delivery is automatically optimized (`f_auto,q_auto,w_…,c_limit`).

### Admin panel

Open `http://localhost:5173/studio-7f3a9c` and sign in with the `ADMIN_USERNAME` / `ADMIN_PASSWORD` from `backend/.env` (defaults: `admin` / `ather-admin-2026`). **Change the password and JWT secret before deploying.** The public site never links to or mentions the studio path.

## 🔌 API Endpoints

| Method | Endpoint                  | Auth   | Description                                            |
| ------ | ------------------------- | ------ | ------------------------------------------------------ |
| GET    | `/api/health`             | Public | Health check                                           |
| POST   | `/api/auth/login`         | Public | Admin login → JWT                                      |
| GET    | `/api/auth/me`            | Admin  | Validate current token                                 |
| GET    | `/api/projects`           | Public | List projects (`?featured=true`)                       |
| GET    | `/api/projects/:id`       | Public | Get one project                                        |
| POST   | `/api/projects`           | Admin  | Create a project                                       |
| PUT    | `/api/projects/:id`       | Admin  | Update a project                                       |
| DELETE | `/api/projects/:id`       | Admin  | Delete a project                                       |
| POST   | `/api/contact`            | Public | Send a contact message                                 |
| GET    | `/api/contact`            | Admin  | List messages                                          |
| PATCH  | `/api/contact/:id/read`   | Admin  | Mark a message as read                                 |
| DELETE | `/api/contact/:id`        | Admin  | Delete a message                                       |
| POST   | `/api/visits`             | Public | Track a visit (visitorId, path, referrer)              |
| GET    | `/api/visits/stats`       | Admin  | Total/unique/today visits + last 7 days                |
| GET    | `/api/settings`           | Public | Site settings (currently `{ catName }`)                |
| PUT    | `/api/settings`           | Admin  | Rename the cat (`catName`, 1–24 chars)                 |
| POST   | `/api/feeds`              | Public | Record a treat fed to Luna (`visitorId`)               |
| GET    | `/api/feeds/stats`        | Admin  | Total/unique/today feeds + last 7 days                 |

Responses follow `{ statusCode, success, message, data }`; errors return `{ success: false, message, errors }`.

## 🎨 Things to Personalize

- **Contact details & socials:** `frontend/src/utils/constants.js` (`PROFILE` — email, phone, LinkedIn, GitHub, location).
- **Projects:** add/edit them from the admin panel, or update and re-run `backend/src/scripts/seedProjects.js`. Star up to 4 projects (`featured: true`); the API rejects a 5th star with a clear 400 message. Add a cover `imageUrl` plus optional `images: [url, …]` for the lightbox slider.
- **Project links in seed data:** the seeded sample projects point to `example.com` / placeholder repos — replace them with your real work.
- **Cat name:** open the studio → **Luna** tab and save a new name. It persists in MongoDB (`Setting.catName`) and updates the castle chamber, intro hero, guide banner, contact confirmation, feed game and 404 page. `DEFAULT_CAT_NAME` in `frontend/src/utils/constants.js` is only the fallback.

## 🧠 How the Details Work

### Intro sequence (`frontend/src/hooks/useIntroSequence.js`)

`INTRO → STIR (900 ms) → STRETCH (2700 ms) → AWAKE (1600 ms) → CLAWS (1600 ms) → ATTACK (1200 ms) → CHAOS (2000 ms) → WORLDS (8 flips: 480, 480, 350, 350, 250, 250, 170, 170 ms alternating intro/projects worlds) → HALLWAY (5600 ms) → BOOM (850 ms) → REVEAL`

- **Luna's poses:** `INTRO` = sleeping loaf on the sill (breathing, tail sway, ear twitch), `STIR` = slow sleepy shuffle before waking, `STRETCH` = unhurried stretch up with a yawn (2.8 s), `AWAKE` = eyes open, `CLAWS` = hackles raised, claws out, hiss bubble, `ATTACK` = leap at the screen. `ShatterCanvas` is retuned to fit inside the 2000 ms chaos window and flashes only the starred projects.
- **Haunted hallway:** `HauntedHallway` renders a foggy perspective stone corridor with wall sconces, lightning, a small semi-transparent white cloth ghost with black void eyes that approaches then rushes the screen, and Luna leaping in to hiss it away before the final flash hands over to `BOOM`.

- `sa_intro_done=1` is stored in `sessionStorage` on REVEAL so reloads in the same tab skip straight to the site.
- **Replay intro** in the footer clears that flag and returns to the castle chamber.
- **Reduced motion:** the sequence starts at REVEAL and never plays the meltdown. After an explicit replay, the quiet room is shown and clicking Luna hands straight over to the revealed page.

### Room lighting

`frontend/src/components/experience/RoomScene.jsx` derives three levels from the playable objects and exposes them as CSS variables:

- `lampLevel = lampOn ? 1 : 0`
- `curtainTransmit = 1 - 0.88 × curtainCoverage` (coverage per side reported by `Curtain`)
- `windowLight = (windowOpen ? 1 : 0.22) × curtainTransmit`
- `roomLevel = 0.08 + 0.66 × lampLevel + 0.32 × windowLight`, with `darkness = min(0.88, 1 - roomLevel)`

`.room-dark-veil`, `.room-light-window` and `.room-light-lamp` render the result: switching the lantern and closing the curtains make a clearly visible change, while the darkest state stays readable rather than pitch black.

### Visitor & feed tracking

- On first load per browser session, the frontend posts to `POST /api/visits` with an anonymous `visitorId` stored in `localStorage` (`sa_visitor_id`). Fire-and-forget — analytics never block the UI.
- Feeding Luna posts `{ visitorId }` to `POST /api/feeds` once she eats the dropped treat. The studio's **Luna** tab shows total feeds, unique feeders, today's feeds and a 7-day chart alongside the existing visitor insights.
