# Shehzada Ather — Cinematic MERN Portfolio

A full-stack personal portfolio for **Shehzada Ather** (Web Developer & BSIT Student, Lahore, Pakistan) with a cinematic animated intro, a live projects wall, a contact form, and a private admin panel with visitor analytics.

Repo: [github.com/shehzadaathertanveer/Portfolio](https://github.com/shehzadaathertanveer/Portfolio)

## ✨ Highlights

- **Pixel cursor glow** — a canvas trail of pixel particles + soft glow that follows your cursor.
- **Luna the cat** — sleeping on the landing page. Hover or tap her and she wakes up (`mrrp!`), jumps at the screen, and shatters it.
- **Glass shatter** — canvas-generated radial glass shards, shockwave and a wild pixel burst at the impact point.
- **The white path** — a glowing path appears out of the dark and Luna runs up it into the distance, leading to a whiteout.
- **Projects wall** — frames of your projects sliding left/right in alternating marquee rows with hover-pause, floating motion and click-to-open links (live demo / repo).
- **Contact den** — Luna guides visitors to the contact section with your info, socials (GitHub, LinkedIn, email, phone) and a live message form.
- **Admin panel** (`/admin`) — JWT-protected dashboard to add/edit/delete projects, read/mark/delete messages, and track visitors (total visits, unique visitors, today's visits and a 7-day bar chart).
- **Performance-minded** — GPU-friendly transforms, capped canvas particle counts, DPR capped at 2, and a full `prefers-reduced-motion` fallback that skips straight to the portfolio.
- **Mobile friendly** — tap Luna to wake her; responsive layout on small screens.

## 🗂 Project Structure

```
PORTFOLIO/
├── backend/
│   ├── src/
│   │   ├── config/          # env.js, db.js
│   │   ├── controllers/     # auth, project, contact, visit
│   │   ├── middleware/      # asyncHandler, auth (JWT), validate, notFound, errorHandler
│   │   ├── models/          # Project, Message, Visit (Mongoose)
│   │   ├── routes/          # auth, project, contact, visit, index
│   │   ├── scripts/         # seedProjects.js (6 sample projects)
│   │   ├── services/        # project, contact, visit (data logic)
│   │   ├── utils/           # ApiError, ApiResponse
│   │   ├── app.js           # Express app
│   │   └── server.js        # bootstrap + graceful shutdown
│   ├── .env.example
│   └── package.json
└── frontend/
    ├── src/
    │   ├── api/             # axiosClient (auth header + error normalization)
    │   ├── components/
    │   │   ├── admin/       # AdminLogin, AdminDashboard, ProjectManager, ProjectForm, MessageInbox, VisitStats
    │   │   ├── common/      # Button, Loader
    │   │   ├── experience/  # GlassCursor, IntroScene, PixelCat, ShatterCanvas, PathScene
    │   │   ├── layout/      # Navbar, Footer
    │   │   ├── projects/    # ProjectFrame
    │   │   └── sections/    # ProjectsWall, CatGuide, ContactSection
    │   ├── hooks/           # useIntroSequence, useVisitTracker, usePointerTracker, useProjects, useContactForm
    │   ├── pages/           # Experience.jsx, NotFound.jsx, admin/AdminPage.jsx
    │   ├── routes/          # AppRoutes.jsx
    │   ├── services/        # auth, project, contact, visit
    │   ├── utils/           # constants.js, random.js, visitor.js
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

### Admin panel

Open `http://localhost:5173/admin` and sign in with the `ADMIN_USERNAME` / `ADMIN_PASSWORD` from `backend/.env` (defaults: `admin` / `ather-admin-2026`). **Change the password and JWT secret before deploying.**

## 🔌 API Endpoints

| Method | Endpoint                  | Auth   | Description                               |
| ------ | ------------------------- | ------ | ----------------------------------------- |
| GET    | `/api/health`             | Public | Health check                              |
| POST   | `/api/auth/login`         | Public | Admin login → JWT                         |
| GET    | `/api/auth/me`            | Admin  | Validate current token                    |
| GET    | `/api/projects`           | Public | List projects (`?featured=true`)          |
| GET    | `/api/projects/:id`       | Public | Get one project                           |
| POST   | `/api/projects`           | Admin  | Create a project                          |
| PUT    | `/api/projects/:id`       | Admin  | Update a project                          |
| DELETE | `/api/projects/:id`       | Admin  | Delete a project                          |
| POST   | `/api/contact`            | Public | Send a contact message                    |
| GET    | `/api/contact`            | Admin  | List messages                             |
| PATCH  | `/api/contact/:id/read`   | Admin  | Mark a message as read                    |
| DELETE | `/api/contact/:id`        | Admin  | Delete a message                          |
| POST   | `/api/visits`             | Public | Track a visit (visitorId, path, referrer) |
| GET    | `/api/visits/stats`       | Admin  | Total/unique/today visits + last 7 days   |

Responses follow `{ success, message, data }`; errors return `{ success: false, message, errors }`.

## 🎨 Things to Personalize

- **Contact details & socials:** `frontend/src/utils/constants.js` (`PROFILE` — email, phone, LinkedIn, GitHub, location).
- **Projects:** add/edit them from the admin panel, or update and re-run `backend/src/scripts/seedProjects.js`.
- **Project links in seed data:** the seeded sample projects point to `example.com` / placeholder repos — replace them with your real work.
- **Cat name:** `CAT_NAME` in `frontend/src/utils/constants.js`.

## 🧠 How Visitor Tracking Works

- On the first load of the public portfolio in a browser session, the frontend sends a visit to `POST /api/visits` with a persistent anonymous `visitorId` stored in `localStorage` (so reloads in the same session are not double-counted, and returning visitors are counted as unique).
- The admin dashboard polls `GET /api/visits/stats` and shows total visits, unique visitors, today's visits, and a 7-day bar chart.
- Tracking is fire-and-forget: if the backend is unreachable, the portfolio experience is unaffected.
