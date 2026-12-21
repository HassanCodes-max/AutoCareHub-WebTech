# 5. Installation Guide (Windows)

This guide uses **Windows PowerShell** inside VS Code. The same commands work in macOS/Linux terminals except where noted (`Copy-Item` → `cp`, `$env:X="y"` → `export X=y`).

## 1. Install the required software

| Software | Version | Download |
|---|---|---|
| Node.js | 18.18 or newer (LTS recommended) | <https://nodejs.org> |
| MongoDB Community Server *or* a MongoDB Atlas account | 6+ | <https://www.mongodb.com/try/download/community> / <https://www.mongodb.com/atlas> |
| VS Code | latest | <https://code.visualstudio.com> |
| Postman (optional) | latest | <https://www.postman.com/downloads> |

Check Node.js:

```powershell
node -v
npm -v
```

If PowerShell refuses to run `npm` scripts, run once:

```powershell
Set-ExecutionPolicy -Scope CurrentUser RemoteSigned
```

## 2. Open the project

Extract `AutoCareHub_IST_WebTechnologies_Project.zip`, then in VS Code use **File → Open Folder → AutoCareHub**. Open a terminal with **Terminal → New Terminal**.

## 3. Install dependencies

```powershell
cd backend
npm install
cd ..\frontend
npm install
cd ..
```

## 4. Prepare MongoDB

**Local MongoDB**

1. Install MongoDB Community Server with the option *Install MongoDB as a Service*.
2. Check the service: `Get-Service MongoDB` (status should be *Running*).
3. Use `MONGO_URI=mongodb://127.0.0.1:27017/autocare_hub`.

**MongoDB Atlas**

1. Create a free M0 cluster.
2. *Database Access* → add a database user and password.
3. *Network Access* → add your current IP address.
4. *Connect → Drivers* → copy the URI and add the database name:
   `mongodb+srv://USER:PASSWORD@CLUSTER.mongodb.net/autocare_hub?retryWrites=true&w=majority`

## 5. Configure the backend

```powershell
Copy-Item backend\.env.example backend\.env
node -e "console.log(require('crypto').randomBytes(48).toString('hex'))"
notepad backend\.env
```

Set at least:

```ini
MONGO_URI=mongodb://127.0.0.1:27017/autocare_hub
JWT_SECRET=<paste the generated value>
```

Optional values for the demo accounts created by the seed script:

```ini
SEED_ADMIN_EMAIL=admin@autocarehub.test
SEED_ADMIN_PASSWORD=<choose a password: 8+ chars, letters and numbers>
SEED_USER_PASSWORD=<choose a password>
```

If these are empty, the seed script generates random passwords and prints them once.

## 6. Load sample data

```powershell
cd backend
npm run seed
```

Use `npm run seed -- --reset` to delete existing data and seed again.

To create only an administrator (e.g. a clean database for production):

```powershell
npm run create-admin -- --name "Admin Name" --email admin@yourdomain.com --password "StrongPass123"
```

## 7. Run the application

Terminal 1:

```powershell
cd backend
npm run dev
```

Expected output:

```
MongoDB connected: 127.0.0.1/autocare_hub
AutoCare Hub API running on http://localhost:5000 (development)
```

Terminal 2:

```powershell
cd frontend
npm run dev
```

Open <http://localhost:5173> and log in with a seeded account.

## 8. Enable the AI assistant (optional)

1. Create a key at <https://aistudio.google.com/app/apikey>.
2. Add to `backend\.env`:
   ```ini
   AI_PROVIDER=gemini
   GEMINI_API_KEY=<your key>
   GEMINI_MODEL=gemini-3.8-flash
   ```
3. Restart the backend (`Ctrl + C`, then `npm run dev`).

For OpenAI use `AI_PROVIDER=openai`, `OPENAI_API_KEY=<key>` and optionally `OPENAI_MODEL=gpt-4o-mini`.

## 9. Demo mode without MongoDB

```powershell
cd backend
$env:SEED_ADMIN_PASSWORD="DemoAdmin123"; $env:SEED_USER_PASSWORD="DemoUser123"
npm run dev:memory
```

This starts a temporary in-memory MongoDB (downloaded automatically on the first run, about 600 MB on Windows, then cached), seeds it, and starts the API on port 5000. Data disappears when the process stops. A `backend\.env` is not required for this mode.

## 10. Verify the installation

```powershell
cd backend
npm run test:smoke
```

Expected last line: `99 passed, 0 failed`.

## 11. Production build

```powershell
cd frontend
npm run build
```

The static files in `frontend\dist` can be hosted on any static host (Netlify, Vercel, Nginx). Set `VITE_API_URL` to the deployed API URL before building, set `NODE_ENV=production` and a strong `JWT_SECRET` on the server, and add the frontend URL to `CLIENT_URL`.
