# 10. Deployment Guide (Render + MongoDB Atlas)

AutoCare Hub is hosted as **one web service**: Express serves the REST API under `/api` and the built React app for every other URL. This gives one public address, no CORS setup and a single deployment.

| Part | Service | Cost |
|---|---|---|
| Database | MongoDB Atlas, M0 cluster | Free |
| App (API + frontend) | Render web service | Free plan available |
| AI (optional) | Google Gemini API key | Free tier available |

> **Free plan behaviour:** a free Render service goes to sleep after about 15 minutes without traffic. The next visit wakes it up, which can take up to a minute. Open the site a few minutes before a demonstration.

## Step 1 – Create the database (MongoDB Atlas)

1. Sign in at <https://cloud.mongodb.com> and create a **free M0** cluster (any nearby region).
2. **Database Access → Add New Database User**: choose a username and a strong password (avoid `@ : / ?` characters, or URL-encode them).
3. **Network Access → Add IP Address → Allow access from anywhere** (`0.0.0.0/0`). Render's free plan has no fixed IP address, so this is required; the database is still protected by the username and password.
4. **Connect → Drivers** and copy the connection string. Add the database name `autocare_hub` before the `?`:

   ```
   mongodb+srv://USER:PASSWORD@cluster0.xxxxx.mongodb.net/autocare_hub?retryWrites=true&w=majority
   ```

## Step 2 – Put sample data and an admin into Atlas (from your PC)

Run the seed script **on your own computer**, pointed at Atlas. Choose your own passwords:

```powershell
cd backend
$env:MONGO_URI="mongodb+srv://USER:PASSWORD@cluster0.xxxxx.mongodb.net/autocare_hub?retryWrites=true&w=majority"
$env:SEED_ADMIN_EMAIL="admin@autocarehub.test"
$env:SEED_ADMIN_PASSWORD="<choose a strong admin password>"
$env:SEED_USER_PASSWORD="<choose a password for the demo owners>"
npm run seed
```

If you want an empty platform with only an administrator, use instead:

```powershell
npm run create-admin -- --name "Mudasir Ahmed" --email admin@yourdomain.com --password "<strong password>"
```

Close the PowerShell window afterwards so the connection string is not left in the session.

## Step 3 – Push the code to GitHub

Render deploys from a GitHub repository. The project must be committed and pushed (the `.gitignore` already excludes `node_modules`, `dist` and `.env`).

## Step 4 – Create the web service on Render

### Option A – Blueprint (uses `render.yaml`, recommended)

1. Sign in at <https://render.com> with GitHub and allow Render to access the repository.
2. **New → Blueprint**, select the repository, keep the branch `main`.
3. Render reads `render.yaml` and asks for:
   - `MONGO_URI` – the Atlas connection string from Step 1
   - `GEMINI_API_KEY` – your Gemini key, or leave empty to run without the AI assistant
4. Click **Apply**. `JWT_SECRET` is generated automatically.

### Option B – Manual web service

**New → Web Service** → select the repository, then:

| Setting | Value |
|---|---|
| Runtime | Node |
| Build command | `npm run build` |
| Start command | `npm start` |
| Health check path | `/api/health` |
| Instance type | Free |

Environment variables:

| Key | Value |
|---|---|
| `NODE_VERSION` | `22` |
| `NODE_ENV` | `production` |
| `MONGO_URI` | Atlas connection string |
| `JWT_SECRET` | 64+ random characters (`node -e "console.log(require('crypto').randomBytes(48).toString('hex'))"`) |
| `GEMINI_API_KEY` | optional |

## Step 5 – Check the deployment

The first build takes a few minutes. When the log shows

```
MongoDB connected: ...
AutoCare Hub API running on http://localhost:10000 (production)
```

open the URL Render gives you (for example `https://autocare-hub.onrender.com`):

1. `https://<your-app>.onrender.com/api/health` → `{"success":true,"status":"ok",...}`
2. The landing page loads; log in with a seeded account.
3. Refresh the browser on a deep page such as `/vehicles` – it must still load.
4. Log in as the admin and open the Admin Panel.

## Updating the site

Every push to `main` triggers a new deployment automatically (`autoDeploy: true`).

## What the production build does

| Command | Effect |
|---|---|
| `npm run build` (root) | `npm ci` in `backend` (without dev tools), `npm ci` in `frontend`, then `vite build` → `frontend/dist` |
| `npm start` (root) | starts `backend/server.js`; Express serves `/api/*` and `frontend/dist` |

Production behaviour of the server:

- trusts one proxy (`TRUST_PROXY`, default `1` in production) so rate limits apply per visitor;
- sends a Content-Security-Policy that allows only the app itself, Google Fonts, https images and OpenStreetMap map embeds;
- allows API calls from its own address automatically (plus any origins in `CLIENT_URL`), and rejects other websites with `403`;
- caches hashed JavaScript/CSS files for a year and never caches `index.html`, so new deployments show immediately.

## Troubleshooting

| Problem | Fix |
|---|---|
| Build fails at `npm ci` | Make sure `backend/package-lock.json` and `frontend/package-lock.json` are committed. |
| Log: `Missing required environment variables` | Add `MONGO_URI` / `JWT_SECRET` in the Render *Environment* tab and redeploy. |
| Log: `MongoServerSelectionError` or timeout | Atlas *Network Access* must allow `0.0.0.0/0`; check the user name and password in the URI. |
| `bad auth : authentication failed` | Wrong Atlas user/password, or special characters in the password not URL-encoded. |
| Site loads but login says invalid credentials | The Atlas database is empty – run Step 2 against the same URI (check the database name `autocare_hub`). |
| AI page says "not configured" | Add `GEMINI_API_KEY` in Render and redeploy. |
| First request is very slow | Free instance waking up from sleep – expected. |

## Alternative: separate frontend host

The frontend can also be hosted on Vercel or Netlify (build command `npm run build`, root directory `frontend`, output `dist`, environment variable `VITE_API_URL=https://<api-host>/api`, plus a rewrite of all paths to `/index.html`). The API host then needs `CLIENT_URL=https://<frontend-host>` and `SERVE_CLIENT=false`. The single-service setup above is simpler and is the recommended option for this project.

## Email reminders on Render (optional)

1. Create a Brevo account, verify a sender and create an API key ([EMAIL_REMINDER_SETUP_GUIDE.md](../EMAIL_REMINDER_SETUP_GUIDE.md), section 2).
2. In Render → **autocare-hub** → **Environment**, add `EMAIL_PROVIDER=brevo`, `EMAIL_FROM=<verified sender>`, `BREVO_API_KEY=<key>` and `SCHEDULER_SECRET=<long random string>`, then redeploy.
3. Because the free plan sleeps when idle, add a cron job (e.g. cron-job.org) that sends `POST https://<your-app>.onrender.com/api/scheduler/reminders` every 15 minutes with the header `X-Scheduler-Secret: <secret>`.
4. Admin → **Settings** → **Send test email to me** to confirm.

Uploaded images (profile, vehicle, logo) are stored in the Atlas database (GridFS), so they survive Render redeploys. No extra setup is needed.
