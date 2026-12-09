# Deployment Guide

The app deploys as **one service**: the Express server runs the API *and* serves the built React app,
with **MongoDB Atlas** as the database. This guide uses **Render** (free tier), but any host that runs
Node (Railway, Fly.io, a VPS) works with the same commands.

```
Browser ──► Render web service (Express)  ──► MongoDB Atlas
            ├─ /api/*  → REST API
            └─ /*      → React app (client/dist)
```

## 1. Production configuration

| Variable | Required | Notes |
|----------|----------|-------|
| `NODE_ENV` | yes | `production` |
| `MONGO_URI` | yes | Atlas connection string (step 2) |
| `JWT_SECRET` | yes | 32+ random characters. The server refuses to start in production with a weak or placeholder secret |
| `JWT_EXPIRES_IN` | no | Default `7d` |
| `PORT` | no | The host sets this automatically |
| `CLIENT_URL` | no | Only if the React app is hosted on a different domain |

Never commit `.env`. It is already in `.gitignore`.

Built-in production settings: security headers (helmet), rate limiting on login/register (30 requests per 15 minutes
per IP), 10 KB request body limit, `/api/health` check, graceful shutdown, and the React app served with client-side routing.

## 2. Create the database (MongoDB Atlas)

1. Sign up at mongodb.com/atlas and create a free **M0** cluster.
2. **Database Access** → add a database user (username + password). Avoid special characters in the password, or URL-encode them.
3. **Network Access** → add IP `0.0.0.0/0` (Render's free tier has no fixed IP). Strong credentials are what protect the database.
4. **Connect → Drivers** → copy the connection string and put your password and a database name in it:
   `mongodb+srv://USER:PASSWORD@cluster0.xxxxx.mongodb.net/task_manager?retryWrites=true&w=majority`

## 3. Push the code to GitHub

```
git add . && git commit -m "Phase 6: deployment" && git push
```

## 4. Deploy on Render

**Option A: Blueprint (fastest).** Render dashboard → **New → Blueprint** → select your repo. It reads `render.yaml`.
When asked, paste your Atlas string as `MONGO_URI`. `JWT_SECRET` is generated for you.

**Option B: Manual.** **New → Web Service** → select your repo and set:

| Setting | Value |
|---------|-------|
| Runtime | Node |
| Build command | `npm run build` |
| Start command | `npm start` |
| Health check path | `/api/health` |
| Environment | `NODE_ENV=production`, `MONGO_URI=...`, `JWT_SECRET=...` |

The first deploy takes a few minutes. When it finishes, Render gives you a URL like `https://task-manager-xxxx.onrender.com`.

> Free-tier services sleep after ~15 minutes without traffic, so the first request afterwards can take 30-60 seconds.

## 5. Final testing

**Automated.** Runs every feature against the live site (register, login, create, edit, filter, search, sort, delete, per-user isolation):
```
node scripts/smoke-test.js https://your-app.onrender.com
```
Every line should say `PASS`. (It also works locally: `node scripts/smoke-test.js http://localhost:5000`.)

**Manual checklist** in a browser on the deployed URL:
- [ ] Sign up, log out, log in again
- [ ] Refresh on the dashboard and on `/login`; the page still loads
- [ ] Create a task with title, description, deadline and priority
- [ ] Edit it, change its status, then delete it
- [ ] Search, filter by status and priority, change the sort
- [ ] Log in as a second user and confirm you can't see the first user's tasks
- [ ] Check on a phone-sized screen

## 6. Maintenance and updates

- **Deploy an update:** commit and push to `main`. Render rebuilds and redeploys automatically.
- **Logs:** Render dashboard → your service → **Logs**.
- **Health:** `https://your-app.onrender.com/api/health` returns `{"status":"ok"}` when the app and database are connected (503 otherwise).
- **Rotate `JWT_SECRET`:** change it in Render's environment settings. All users will have to log in again.
- **Backups:** the Atlas free tier has no automated backups. For important data use `mongodump` or upgrade the cluster.
- **Dependencies:** run `npm outdated` and `npm audit` in `server/` and `client/` now and then, and test before pushing.

## 7. Troubleshooting

| Symptom | Likely cause and fix |
|---------|----------------------|
| Build fails with `vite: not found` | The build must install dev dependencies. Use `npm run build` as the build command (it does this) |
| App crashes: "Missing environment variables" | `MONGO_URI` or `JWT_SECRET` not set in the Render dashboard |
| App crashes: "JWT_SECRET is too weak" | Use 32+ random characters (not the `change_me...` placeholder) |
| `MongoDB connection error` / `bad auth` | Wrong username or password in `MONGO_URI`, or the password has unescaped special characters |
| `MongooseServerSelectionError` | Atlas Network Access doesn't allow the host. Add `0.0.0.0/0` |
| `/api/health` returns 503 | App is running but can't reach the database. Check Atlas and `MONGO_URI` |
| Blank page or 404 on `/login` | `client/dist` was not built. Check that the build command ran `npm run build` |
| "Too many attempts" (429) | Login rate limit hit. Wait 15 minutes |
| Browser CORS errors | Only happens if the client is hosted separately. Set `CLIENT_URL` to its exact origin |
