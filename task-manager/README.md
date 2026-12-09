# Task Manager (MERN)

One project, built phase by phase. **Done so far:** Phase 1 (backend setup, MongoDB, task CRUD), Phase 2 (JWT auth, login/register forms, per-user tasks) and Phase 3 (task creation form and task list UI) Phase 4 (edit and delete tasks) Phase 5 (filtering, search and sorting) and Phase 6 (deployment and finalization). **The project is complete.**

```
task-manager/
├── server/        Express + MongoDB API (JWT auth, tasks scoped per user)
├── client/        React (Vite) - login & register forms, task dashboard
├── scripts/       smoke-test.js - end-to-end test for a local or deployed instance
├── render.yaml    one-click Render blueprint
└── DEPLOYMENT.md  step-by-step deployment, testing and maintenance guide
```

## Run it
Terminal 1 - API:
```
cd server
npm install
cp .env.example .env     # set MONGO_URI and a long random JWT_SECRET
npm run dev              # http://localhost:5000
```
Terminal 2 - React app:
```
cd client
npm install
npm run dev              # http://localhost:5173 (proxies /api to :5000)
```

## API
| Method | Endpoint             | Auth | Description                    |
|--------|----------------------|------|--------------------------------|
| POST   | /api/auth/register   | no   | Create account, returns JWT    |
| POST   | /api/auth/login      | no   | Log in, returns JWT            |
| GET    | /api/auth/me         | yes  | Current user                   |
| GET    | /api/tasks           | yes  | List MY tasks. Optional: `status`, `priority`, `search`, `sortBy` (deadline, priority, createdAt, title), `order` (asc, desc) |
| GET    | /api/tasks/stats     | yes  | Task counts per status         |
| POST   | /api/tasks           | yes  | Create a task for me           |
| GET/PUT/DELETE | /api/tasks/:id | yes | Only if the task is mine       |

Send the token as `Authorization: Bearer <token>`.

## How it maps to the Phase 2 instructions
1. **Registration & login forms** - `client/src/pages/Register.jsx`, `Login.jsx`
2. **JWT** - `server/utils/generateToken.js` (signing), passwords hashed with bcryptjs in `models/User.js`
3. **Secured endpoints** - `server/middleware/auth.js` (`protect`) applied to all `/api/tasks` routes; client uses `ProtectedRoute`
4. **Tasks tied to users** - `Task.user` field; every query filters by `req.user._id`

## Phase 3 - Task creation and listing
1. **Creation form** - `client/src/components/TaskForm.jsx` (title, description, deadline, priority)
2. **Stored in MongoDB** - `POST /api/tasks` saves the task with the logged-in user's id
3. **Per-user list** - `GET /api/tasks` returns only the current user's tasks (`Dashboard.jsx`, `TaskList.jsx`)
4. **Task details** - `TaskItem.jsx` shows title, description, status, priority and deadline (overdue deadlines are highlighted). Click the status pill to move a task To do -> In progress -> Done. Filter tabs and deadline sorting are included.

## Phase 4 - Task update and deletion
1. **Update interface** - click **Edit** on a task (`TaskItem.jsx`) to change title, description, deadline and priority inline. Clearing the date removes the deadline.
2. **Backend routes** - `PUT /api/tasks/:id` (validated, `runValidators`) and `DELETE /api/tasks/:id`, both restricted to the owner's tasks (`taskController.js`).
3. **DB and UI stay in sync** - the UI updates from the server's response, so what you see is what's saved. Delete asks for confirmation first, and errors show on the task card.

## Phase 5 - Filtering and sorting
1. **UI** - `client/src/components/TaskToolbar.jsx`: search box, status tabs (with counts), priority filter and a sort menu.
2. **Backend** - `GET /api/tasks` builds a MongoDB query/aggregation in `taskController.js`: status and priority filters, case-insensitive search across title and description (user input is regex-escaped), and sorting. Priority is ranked low < medium < high so it sorts correctly, and tasks without a deadline always go last. Invalid parameters return 400. `GET /api/tasks/stats` supplies the tab counts.
3. **Display** - `Dashboard.jsx` re-fetches when the selection changes (search is debounced 300 ms) and shows exactly what the server returned. After creating, editing or deleting, the list reloads so filters and sort order stay correct.

Examples:
```
GET /api/tasks?status=done
GET /api/tasks?search=report&priority=high&sortBy=deadline&order=asc
```

## Phase 6 - Deployment and finalization
1. **Production environment** - `NODE_ENV`, `MONGO_URI`, `JWT_SECRET` via environment variables; the server refuses to start with missing or weak settings. Helmet security headers, login rate limiting, request size limit, `/api/health`, graceful shutdown.
2. **Deploy** - Express serves the built React app, so it deploys as a single service on Render with MongoDB Atlas (`render.yaml` included). Full steps in **DEPLOYMENT.md**.
3. **Final testing** - `npm run test:smoke -- <url>` runs an end-to-end check of every feature; a manual checklist is in DEPLOYMENT.md.
4. **Documentation** - DEPLOYMENT.md covers setup, updates, logs, backups, secret rotation and troubleshooting.

Run the production build locally: `npm run build`, then set `NODE_ENV=production` and run `npm start`, and open http://localhost:5000.

## Quick test with curl
```
curl -X POST localhost:5000/api/auth/register -H "Content-Type: application/json" \
  -d '{"name":"Ali","email":"ali@test.com","password":"secret12"}'
curl localhost:5000/api/tasks                      # 401 without token
curl localhost:5000/api/tasks -H "Authorization: Bearer <token>"
```
