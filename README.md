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
- **Starred projects** — mark up to **4** projects as starred in the studio. Only starred work appears in the intro meltdown flashes and the reality-flip snapshots. Project artwork can be a Cloudinary URL; paste URLs or upload up to 12 images per project through the secure backend. The wall frame always shows the cover only — the lightbox slider browses the full gallery (cover first).
- **Feed Luna** — the floating **Feed Luna** button hands you a pixel treat that follows your cursor. Luna chases it wherever you move; click (or tap) to drop the treat, she runs over, munches it with big googly eyes and floating hearts, and the feed is counted. Escape cancels. The wandering pixel cat hides while the game runs.
- **Admin studio** (`/studio-7f3a9c`) — JWT-protected dashboard with visitor insights, project CRUD, message inbox, and a **Luna** tab: rename the cat across the whole site and see feed stats (total treats, unique feeders, today, 7-day bar chart).
- **Global pixel companion** — a small procedural, Bayer-dithered ginger cat wanders the bottom of the revealed site (canvas-painted, no image assets). Drag her around if you catch her.
- **One shared cat engine** (`frontend/src/utils/gingerCat.js`) — all cat poses (sleeping loaf, stretching/yawn, awake, angry with claws, leaping, walk) are painted once per frame into an offscreen buffer, dithered with Bayer resampling and cached as small canvases. Components blit a single cached frame with `drawImage`, so animation costs almost nothing after the first pass.
- **Performance & accessibility** — GPU-friendly transforms, cached canvas frames, DPR capped at 2, particle caps, idle-stopped cursor glow, no backdrop-blur on animated layers, full `prefers-reduced-motion` path that skips straight to the revealed portfolio, keyboard-operable cat/cord/window and focus-visible styles.
- **Fully responsive** — verified from 360 px phones to 1440 px desktops without horizontal overflow.

## 🗂 Project Structure

```
PORTFOLIO/
├── .github/workflows/deploy-frontend.yml   # GitHub Pages CI/CD
├── render.yaml                            # Render backend blueprint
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

```

All secrets live only in `backend/.env`, which is git-ignored. Never commit it.

### 2. Frontend

```bash
cd frontend
npm install
npm run dev    # http://localhost:5173
```

Vite proxies `/api/*` to `http://localhost:5000`.

Studio image uploads go through the authenticated backend (`POST /api/uploads/images`), which signs Cloudinary requests server-side and returns URLs that are stored on the project (up to 12 images per project including the cover). No Cloudinary secret is exposed to the browser. Image delivery is automatically optimized (`f_auto,q_auto,w_…,c_limit`).

### Admin panel

Open `http://localhost:5173/studio-7f3a9c` and sign in with the `ADMIN_USERNAME` / `ADMIN_PASSWORD` from `backend/.env`. The password can be changed from the **Site & Security** tab, and **Forgot password?** emails a one-time reset link (valid 30 minutes) via SMTP. Contact form submissions are also emailed to `CONTACT_EMAIL` with the message contents and a button to open the studio. **Change the password and JWT secret before deploying.** The public site never links to or mentions the studio path.

## ☁️ Deployment (GitHub Pages + Render)

The repo is wired for a static **GitHub Pages** frontend talking to a **Render** Node API. No secrets are needed in the frontend build — only the public API URL.

### 1. Deploy the backend on Render

1. In Render, choose **New → Blueprint** and select this repository. The root `render.yaml` creates the `shehzada-portfolio-api` web service with root directory `backend`, build command `npm ci --omit=dev`, start command `npm start`, and health check `/api/health`.
2. Fill in the environment variables when prompted (copy the values from your local `backend/.env`):
   - `CLIENT_URL` → `https://<github-username>.github.io/Portfolio` (no trailing slash; the first URL is used for links inside emails, and its origin is allowed by CORS).
   - `MONGO_URI`, `JWT_SECRET`, `ADMIN_USERNAME`, `ADMIN_PASSWORD`, `CONTACT_EMAIL`
   - `CLOUDINARY_CLOUD_NAME`, `CLOUDINARY_API_KEY`, `CLOUDINARY_API_SECRET`
   - `SMTP_MAIL`, `SMTP_PASSWORD` (`SMTP_HOST=smtp.gmail.com` and `SMTP_PORT=465` are preset in `render.yaml`)
3. Deploy and open `https://<your-service>.onrender.com/api/health` — it should return `{ "success": true, ... }`.
4. Your API base URL for the frontend is `https://<your-service>.onrender.com/api`.

> On the free Render plan the service sleeps after inactivity. The frontend waits up to 60s and shows a “waking up” message on the first request.

### 2. Deploy the frontend on GitHub Pages

1. In the GitHub repo: **Settings → Pages → Build and deployment → Source** = **GitHub Actions**.
2. Add a repository variable: **Settings → Secrets and variables → Actions → Variables → New repository variable**
   - Name: `VITE_API_URL`
   - Value: `https://<your-service>.onrender.com/api`
3. Optional: add `VITE_BASE_PATH` if you use a custom domain or a user site (`/`). By default the workflow builds for `/<repository-name>/`, e.g. `/Portfolio/`.
4. Push to `main` (or run **Actions → Deploy frontend to GitHub Pages → Run workflow**). The workflow runs lint + build, generates `404.html` and `.nojekyll` for SPA deep links, and deploys `frontend/dist`.
5. Site: `https://<github-username>.github.io/Portfolio/` — studio: `https://<github-username>.github.io/Portfolio/studio-7f3a9c`. Deep links and password-reset links work via the generated `404.html`.

**Production hardening included:** fail-fast env validation (strong JWT secret, password length, absolute `CLIENT_URL`), strict CORS allow-list with comma-separated origins, Helmet security headers (`x-powered-by` disabled), production rate limiting (global, auth, contact), 10kb request body limits, JSON 404/error responses without stack traces, graceful shutdown for deploys, and `trust proxy` for Render. Rate limits are skipped outside `NODE_ENV=production` so local development and tests are never throttled. `.env` files remain git-ignored; never commit real keys.

## 🔌 API Endpoints

| Method | Endpoint                  | Auth   | Description                                            |
| ------ | ------------------------- | ------ | ------------------------------------------------------ |
| GET    | `/api/health`             | Public | Health check                                           |
| POST   | `/api/auth/login`         | Public | Admin login → JWT                                      |
| GET    | `/api/auth/me`            | Admin  | Validate current token                                 |
| POST   | `/api/auth/forgot-password` | Public | Email a one-time password reset link                 |
| POST   | `/api/auth/reset-password` | Public | Set a new password using a reset token                |
| POST   | `/api/auth/change-password` | Admin | Change the admin password                            |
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
| POST   | `/api/visits/heartbeat`   | Public | Refresh live presence (visitorId, path)                |
| GET    | `/api/visits/stats`       | Admin  | Total/unique/today/online visits + last 7 days         |
| GET    | `/api/visits/visitors`    | Admin  | Visitor directory with IP, device details and visits    |
| GET    | `/api/visits/live`        | Admin  | Visitors active in the last 2 minutes                  |
| GET    | `/api/settings`           | Public | Site settings (`catName`, `socials`)                   |
| PUT    | `/api/settings`           | Admin  | Rename the cat and update social links                 |
| POST   | `/api/uploads/images`     | Admin  | Upload up to 12 project images to Cloudinary           |
| POST   | `/api/feeds`              | Public | Record a treat fed to Luna (`visitorId`)               |
| GET    | `/api/feeds/stats`        | Admin  | Total/unique/today feeds + last 7 days                 |

Responses follow `{ statusCode, success, message, data }`; errors return `{ success: false, message, errors }`.

## 🎨 Things to Personalize

- **Contact details & socials:** edit LinkedIn, GitHub, email and phone in the admin panel **Site & Security** tab (stored in MongoDB and rendered across the contact section and footer). `frontend/src/utils/constants.js` holds the fallback defaults and static profile fields.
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

- On first load per browser session, the frontend posts to `POST /api/visits` with an anonymous `visitorId` stored in `localStorage` (`sa_visitor_id`). Fire-and-forget - analytics never block the UI.
- While the tab is open, a lightweight heartbeat posts to `POST /api/visits/heartbeat` every 30 seconds (and when returning to the tab) so the studio can show who is **online now**. Live presence is counted over a 2-minute window.
- Feeding Luna posts `{ visitorId }` to `POST /api/feeds` once she eats the dropped treat. The studio's **Luna** tab shows total feeds, unique feeders, today's feeds and a 7-day chart alongside the existing visitor insights.
- On the main page, project covers are warmed first and then the rest of each gallery in the browser cache using the same optimized Cloudinary `srcset` candidates the gallery renders, so opening the wall or lightbox is near-instant. Slow/save-data connections skip the background gallery prefetch.
