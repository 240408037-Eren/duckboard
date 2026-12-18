# CMP309 Web Programming — Final Project: DuckBoard

**Team:** Eren Ozan Yazar (`240408037`), Faruk Tonyalı (`240408009`), Ömer Asaf Gültekin (`230408035`)  
**Course:** CMP309 Web Programming (Fall 2026)  
**Instructor:** Ali Daghighi  
**Repository:** https://github.com/240408037-Eren/duckboard  

---

## 1. Project Overview & Setup Instructions

DuckBoard is a sprint and jam room workspace built for small indie teams of 5–10 people. It combines shareable room join codes (`/join/:code`), starter room templates, a validated pinned resource bar, a 4-column Kanban board with quick-add, directional stage moves and quick-jump stage dots, quick-access priority and multi-assignee popovers, custom room discipline tags, `blockedBy` dependency links with auto-unblock on `Done`, checklists, a slide-over issue drawer, a live sprint countdown, issue detail comments, and duck avatar profiles.

### Setup & Run
1. Start MongoDB with Docker Compose at the repository root:
   - `docker compose up -d`
2. Configure and seed the backend (`PORT=5000`):
   - `cd server`
   - `cp .env.example .env` (set a random `JWT_SECRET` of at least 32 characters)
   - `npm install`
   - `npm run seed` (loads 3 demo users, 1 Jam Room `DUCK-7421`, 6 issues, and 3 comments; demo password: `DuckBoard2026!`)
   - `npm run dev`
3. Configure and start the frontend (`PORT=5173`):
   - `cd client`
   - `cp .env.example .env`
   - `npm install`
   - `npm run dev`

---

## 2. Architecture & File Organization

```text
duckboard/
├── compose.yaml                         # Local mongo:8 service on 127.0.0.1:27017 with named volume
├── .gitignore                           # Ignores node_modules, dist, .env, logs, internal notes
├── README.md                            # Project overview, setup, file tree, and challenges
├── server/
│   ├── config/db.js                     # Connects to MongoDB and initializes model indexes before listen
│   ├── middleware/
│   │   ├── auth.js                      # JWT (HS256) requireAuth middleware and secret check
│   │   └── errorHandler.js              # Maps ValidationError/CastError (400) and 11000 (409) to JSON
│   ├── models/
│   │   ├── toJSON.js                    # Shared transform converting _id to string id and stripping __v
│   │   ├── User.js                      # User schema with email uniqueness, duck avatar, passwordHash guard
│   │   ├── Room.js                      # Jam room schema with joinCode, custom tags, deadline, links, members
│   │   ├── Issue.js                     # Task schema with 4 statuses, priority, blockerNote, checklist, assignee
│   │   └── Comment.js                   # Issue comment schema linked by ObjectId
│   ├── routes/
│   │   ├── auth.js                      # Register (bcrypt cost 12), login, GET/PATCH /api/auth/me
│   │   ├── join.js                      # Public /join/:code preview, authenticated join, assigned issues
│   │   ├── rooms.js                     # Room CRUD, membership 403 checks, filtered room issue queries
│   │   ├── issues.js                    # Issue detail, whitelisted PATCH, cascade delete, comments
│   │   └── roomActions.js               # Pinned link validation/removal and owner cascade room delete
│   ├── seed.js                          # Idempotent database seed script
│   ├── server.js                        # Express 5 entry point, strict CORS, route mounting, error handler
│   ├── .env.example                     # Documented server environment variables
│   └── package.json                     # ES module config and start/dev/seed scripts
└── client/
    ├── src/
    │   ├── api/client.js                # Fetch wrapper using VITE_API_URL and Bearer token header
    │   ├── context/AuthContext.jsx      # Context + useReducer session state with AbortController
    │   ├── store/useBoardStore.js       # Zustand store for board search, tag, and blocked filters
    │   ├── components/                  # Navbar, Sidebar, ProtectedRoute, DuckLogo, DuckAvatar, BoardColumn,
    │   │                                # IssueCard, IssueDrawer, IssueEditor, QuickAddForm, FilterBar,
    │   │                                # PinnedLinksBar, DeadlinePicker, DropdownMenu, StatusBanner
    │   ├── pages/                       # LandingPage, AuthPage, JoinRoomPage, RoomsPage,
    │   │                                # BoardPage, IssueDetailPage, ProfilePage
    │   ├── App.jsx                      # React Router routes wrapped in AuthProvider
    │   ├── index.css                    # Plain CSS3 design tokens and responsive layout styles
    │   └── main.jsx                     # React 18 entry point
    ├── .env.example                     # Documented client API URL
    └── package.json                     # React 18, Vite, react-router-dom, and zustand
```

---

## 3. Technical Challenges Faced & Solutions

1. **Cross-Package Auth & Route Ordering in Express 5:**  
   - **Problem:** When integrating `/api/rooms/join/:code` and `/api/issues/assigned` alongside `/api/rooms/:id` and `/api/issues/:id`, Express matched `join` and `assigned` as `:id` parameters and triggered `400 CastError` responses.  
   - **Solution:** We mounted `joinRouter` before `roomsRouter` and registered `GET /api/issues/assigned` before `issuesRouter` in `server/server.js`, keeping public `/join/:code` previews accessible while protecting all workspace routes with `requireAuth`.

2. **Sharing Auth Tokens Across Independent Frontend Pages:**  
   - **Problem:** `RoomsPage`, `BoardPage`, `IssueDetailPage`, and `PinnedLinksBar` were built on separate feature branches before `AuthContext` landed on `main`, so their `apiRequest()` calls did not pass `token` explicitly.  
   - **Solution:** We updated `client/src/api/client.js` to read `localStorage.getItem('duckboard_token')` as a fallback whenever `token` is omitted, ensuring every protected API call sends `Authorization: Bearer <token>` consistently.

3. **Validating Pinned Links & Keeping Blocker State Consistent:**  
   - **Problem:** Unchecked link URLs could allow `javascript:` schemes, and moving a blocked task straight to `Done` could leave stale blocker counts in the room header.  
   - **Solution:** Both the Mongoose subdocument schema and `roomActions.js` verify `new URL(url).protocol` is `http:` or `https:` (capped at 8 links), and `PATCH /api/issues/:id` automatically clears `blocked` to `false` whenever `status` becomes `Done`.
