# AutoCare Hub – Vehicle Maintenance and Service Management Platform

> **Your Vehicle. Your Maintenance. One Place.**

AutoCare Hub is a full-stack MERN (MongoDB, Express, React, Node.js) web application that lets vehicle owners manage their vehicles, service history, expenses, maintenance reminders and trusted service providers from one dashboard. It also includes an **AI Vehicle Care Assistant** that answers maintenance questions using the selected vehicle's real data from the database.

---

## Team information

| | |
|---|---|
| Institute | Institute of Space Technology (IST), Department of Computing, Islamabad |
| Course | Web Technologies – 5th Semester, Section CS-05-A |
| Instructor | Mr. Mian Muhammad Talha |
| Team | AutoSync |

| Member | Registration No. | Role | Modules |
|---|---|---|---|
| Mudasir Ahmed | 240201031 | Team Lead | 1 Authentication & Profile, 2 Vehicle Management, 3 Admin Panel |
| M. Hamza Tariq | 240201055 | Developer | 4 Maintenance Records, 5 Expenses & Reports, 6 Reminders & Dashboard |
| Hassan Ali | 240201075 | Developer | 7 Service Provider Directory, 8 AI Vehicle Care Assistant |

---

## Technology stack

| Layer | Technologies |
|---|---|
| Frontend | React 18, Vite 6, Tailwind CSS 3 (class-based dark mode with CSS-variable tokens), React Router 6, Axios, Recharts, Lucide React, React Toastify, libphonenumber-js |
| Backend | Node.js (18.18+), Express 4, JWT (jsonwebtoken), bcrypt hashing (bcryptjs), express-validator, helmet, CORS, express-rate-limit, multer, nodemailer, libphonenumber-js |
| Database | MongoDB (local or Atlas) with Mongoose 8; uploaded images in GridFS |
| Email | Nodemailer (SMTP), Brevo or Resend HTTPS APIs – server-side scheduler + external cron trigger |
| AI | Google Gemini REST API (default) or OpenAI – called only from the backend |
| Tools | VS Code, Git & GitHub, Postman, npm |

---

## Main features

- **Authentication & profiles** – registration, login, secure logout (server-side token revocation), JWT, bcrypt, profile editing, password change, **profile photo upload from the device**, phone numbers with a country selector (Pakistan +92 default, stored as E.164), owner/admin roles, protected routes.
- **Vehicle management** – multiple vehicles per user, **vehicle photo upload**, card view with stats, details page, edit, delete with confirmation.
- **Maintenance records** – 8 service categories, parts, labour/parts cost, workshop, next service date/mileage, table and timeline views, filters and search.
- **Expense tracking & reports** – 7 categories, filters by vehicle/category/date, monthly & yearly summaries, category donut chart, vehicle comparison chart – all from MongoDB data.
- **Reminders & dashboard** – date and/or mileage reminders with *Upcoming / Due Soon / Overdue / Completed* status calculated from real data, snooze, and **email reminders sent by the server even when the website is closed**; dashboard with overview cards, schedule, charts, quick actions and an *Ask AI Assistant* shortcut.
- **Service provider directory** – search, category/city filters, details, contact links, opening hours, OpenStreetMap location links, user ratings & reviews.
- **AI Vehicle Care Assistant** – context-aware answers built from the selected vehicle's details, service history, reminders and expenses; suggested questions, conversation history, disclaimers, graceful handling of missing keys and provider errors.
- **Admin panel** – separate layout; platform statistics and charts, user search/details/deactivation/role change, platform vehicle overview, provider management, activity log, **Settings** (website logo and home page image; email reminder status, test email, run check).
- **Light & dark theme** – toggle on every screen, remembered per browser, follows the device setting on first visit; every page, chart and dialog adapts.
- **Usability** – history-aware Back buttons with an unsaved-changes guard, professional form labels and placeholders, show/hide password, inline validation with focus on the first error.

**Integration rules:** a maintenance record automatically (1) creates exactly one linked expense, so its cost is never counted twice, (2) creates a follow-up reminder from its "next service" fields, (3) completes earlier pending reminders of the same service, and (4) moves the vehicle's odometer forward.

> **Email reminders** need an email provider (Brevo, Gmail SMTP or Resend) to be configured. Until then the admin Settings page shows "Email is not configured" and nothing is sent. See [EMAIL_REMINDER_SETUP_GUIDE.md](EMAIL_REMINDER_SETUP_GUIDE.md). SMS and push notifications are not implemented.

**More guides:** [FEATURES_AND_CHANGES.md](FEATURES_AND_CHANGES.md) · [EMAIL_REMINDER_SETUP_GUIDE.md](EMAIL_REMINDER_SETUP_GUIDE.md) · [IMAGE_UPLOAD_AND_BRANDING_GUIDE.md](IMAGE_UPLOAD_AND_BRANDING_GUIDE.md) · [THEME_AND_NAVIGATION_GUIDE.md](THEME_AND_NAVIGATION_GUIDE.md)

---

## Folder structure

```
AutoCareHub/
├── backend/                  Express REST API
│   ├── config/               environment + MongoDB connection
│   ├── controllers/          request handlers per module
│   ├── middleware/           auth, roles, validation, rate limits, errors
│   ├── models/               Mongoose schemas
│   ├── routes/               REST routes + validators
│   ├── services/             maintenance sync + AI provider services
│   ├── utils/                helpers, reminder status, activity log
│   ├── seed/                 sample data + create-admin script
│   ├── scripts/              smoke test + in-memory demo mode
│   ├── app.js / server.js
│   ├── package.json
│   └── .env.example
├── frontend/                 React + Vite client
│   ├── public/
│   ├── src/
│   │   ├── components/       reusable UI (buttons, modals, cards, …)
│   │   ├── context/          AuthContext
│   │   ├── features/         module components (forms, cards, timeline)
│   │   ├── hooks/            useAsync, useVehicles, useDebounce
│   │   ├── layouts/          public, user and admin layouts + sidebar
│   │   ├── pages/            public/, app/, admin/
│   │   ├── routes/           protected/admin/guest guards
│   │   ├── services/api.js   Axios client
│   │   └── utils/            constants, formatting
│   ├── package.json
│   ├── vite.config.js
│   └── .env.example
├── documentation/            project documentation (see below)
├── screenshots/              screenshots of the running application
├── package.json            root build/start scripts for hosting
├── render.yaml             Render deployment blueprint
├── README.md
└── .gitignore
```

Documentation: [Project Overview](documentation/01-project-overview.md) · [System Architecture](documentation/02-system-architecture.md) · [Database Schema](documentation/03-database-schema.md) · [API Documentation](documentation/04-api-documentation.md) · [Installation Guide](documentation/05-installation-guide.md) · [Module Descriptions](documentation/06-module-descriptions.md) · [Team Responsibilities](documentation/07-team-responsibilities.md) · [Testing Checklist](documentation/08-testing-checklist.md) · [Future Enhancements](documentation/09-future-enhancements.md) · [Deployment Guide](documentation/10-deployment-guide.md) · [Postman collection](documentation/AutoCareHub.postman_collection.json)

---

## Prerequisites

- **Node.js 18.18 or newer** (LTS 20 or 22 recommended) – check with `node -v`
- **npm** (comes with Node.js)
- **MongoDB** – either MongoDB Community Server running locally, or a free MongoDB Atlas cluster
  - No MongoDB available? Use the **in-memory demo mode** below.
- Optional: a **Google Gemini API key** (or OpenAI key) for the AI assistant

---

## Installation (Windows PowerShell)

Open the project folder in VS Code and open a terminal (**Terminal → New Terminal**, PowerShell).

### 1. Install dependencies

```powershell
cd backend
npm install
cd ..\frontend
npm install
cd ..
```

### 2. MongoDB setup

**Option A – local MongoDB:** install MongoDB Community Server and make sure the *MongoDB* Windows service is running. The connection string is `mongodb://127.0.0.1:27017/autocare_hub`.

**Option B – MongoDB Atlas:** create a free cluster, add a database user, allow your IP under *Network Access*, and copy the connection string, e.g. `mongodb+srv://<user>:<password>@<cluster>.mongodb.net/autocare_hub`.

### 3. Environment variables

```powershell
Copy-Item backend\.env.example backend\.env
# generate a JWT secret and paste it into backend\.env as JWT_SECRET
node -e "console.log(require('crypto').randomBytes(48).toString('hex'))"
notepad backend\.env
```

| Variable | Required | Description |
|---|---|---|
| `MONGO_URI` | yes | MongoDB connection string |
| `JWT_SECRET` | yes | long random string (≥ 32 characters) |
| `JWT_EXPIRES_IN` | no | token lifetime, default `7d` |
| `PORT` | no | API port, default `5000` |
| `CLIENT_URL` | no | allowed frontend origin(s) for CORS, default `http://localhost:5173` |
| `AI_PROVIDER` | no | `gemini` (default) or `openai` |
| `GEMINI_API_KEY` / `GEMINI_MODEL` | for AI | Gemini key and model (default `gemini-3.8-flash`) |
| `OPENAI_API_KEY` / `OPENAI_MODEL` | for AI | OpenAI key and model (default `gpt-4o-mini`) |
| `SEED_ADMIN_EMAIL`, `SEED_ADMIN_PASSWORD`, `SEED_USER_PASSWORD` | no | passwords used by `npm run seed` |
| `ADMIN_NAME`, `ADMIN_EMAIL`, `ADMIN_PASSWORD` | no | used by `npm run create-admin` |

The frontend needs no `.env` for local development (Vite forwards `/api` to `http://localhost:5000`). See `frontend/.env.example` to change this.

### 4. Seed sample data (recommended for demonstration)

```powershell
cd backend
npm run seed
```

This creates 1 administrator, 4 vehicle owners (one deactivated), 6 vehicles, ~32 maintenance records, ~124 expenses, reminders in every status and 12 fictional service providers. If `SEED_ADMIN_PASSWORD` / `SEED_USER_PASSWORD` are empty, **random passwords are generated and printed once** in the terminal, so copy them.

The seed refuses to run when the database already has users. To wipe and reseed: `npm run seed -- --reset`. It never runs with `NODE_ENV=production`.

To add sample photos, notes and an AI conversation to the demo accounts, run `npm run seed:enrich`. It only fills fields that are still empty on the seeded demo accounts, never deletes anything, leaves real users alone, and is safe to run on a live database.

### 5. Start the backend

```powershell
cd backend
npm run dev        # with auto-restart (nodemon)
# or: npm start
```

The API runs on <http://localhost:5000>. Health check: <http://localhost:5000/api/health>.

### 6. Start the frontend (second terminal)

```powershell
cd frontend
npm run dev
```

Open <http://localhost:5173>.

### Production build

```powershell
cd frontend
npm run build      # output in frontend\dist
npm run preview    # serve the build locally
```

---

## Test accounts

Accounts exist **only after you run the seed script**:

| Role | Email | Password |
|---|---|---|
| Administrator | `admin@autocarehub.test` (or `SEED_ADMIN_EMAIL`) | value of `SEED_ADMIN_PASSWORD`, or the generated password printed by the seed |
| Vehicle owner | `ali.raza@example.com`, `sana.malik@example.com`, `usman.khan@example.com` | value of `SEED_USER_PASSWORD`, or the generated password printed by the seed |
| Deactivated owner | `bilal.ahmed@example.com` | cannot log in (demonstrates admin deactivation) |

You can also register a new owner account from the **Get started** button.

### Creating the first administrator without sample data

Public registration always creates *vehicle owner* accounts. To create an admin in an empty or production database:

```powershell
cd backend
npm run create-admin -- --name "Mudasir Ahmed" --email admin@yourdomain.com --password "ChooseAStrongPass1"
# promote an existing registered user instead:
npm run create-admin -- --email someone@example.com --promote
```

There is no default administrator password anywhere in the code.

---

## AI assistant setup

1. Get a free Gemini API key from Google AI Studio (<https://aistudio.google.com/app/apikey>).
2. In `backend\.env` set `GEMINI_API_KEY=your-key` (optionally `GEMINI_MODEL`).
3. Restart the backend.

To use OpenAI instead: `AI_PROVIDER=openai` and `OPENAI_API_KEY=your-key`.

The key is read only by the backend and is never sent to the browser. Without a key, the assistant page shows a configuration message and the rest of the application keeps working. Responses are informational only and include a disclaimer that they do not replace a professional inspection.

---

## Demo mode without MongoDB

If MongoDB is not installed, the backend can run on a temporary in-memory database that is seeded automatically:

```powershell
cd backend
$env:SEED_ADMIN_PASSWORD="DemoAdmin123"; $env:SEED_USER_PASSWORD="DemoUser123"
npm run dev:memory
```

The first run downloads MongoDB once (about 600 MB on Windows; it is cached afterwards). **All data is lost when the process stops.** Use a real MongoDB for normal work.

---

## Testing

```powershell
cd backend
npm run test:smoke     # 99 end-to-end API checks against a throwaway in-memory database
npm run test:features  # 71 checks for uploads, branding, phone numbers and reminder emails (fake local SMTP, nothing is really sent)
cd ..\frontend
npm run build          # production build check
```

See [documentation/08-testing-checklist.md](documentation/08-testing-checklist.md) for what was tested and how.

---

## Hosting (Render + MongoDB Atlas)

The app is deployed as **one web service**: Express serves the API under `/api` and the built React app for all other URLs.

1. Create a free **MongoDB Atlas** cluster, a database user, and allow network access from `0.0.0.0/0`.
2. Seed it from your PC: `cd backend`, set `$env:MONGO_URI="<atlas uri>"` plus `SEED_ADMIN_PASSWORD` / `SEED_USER_PASSWORD`, run `npm run seed`.
3. Push the repository to GitHub.
4. On **Render**: *New → Blueprint* → select the repository. `render.yaml` configures everything; enter `MONGO_URI` (and optionally `GEMINI_API_KEY`) when asked.
5. Open `https://<your-app>.onrender.com`.

Equivalent manual settings: build command `npm run build`, start command `npm start`, env `NODE_ENV=production`, `MONGO_URI`, `JWT_SECRET`. Full step-by-step instructions and troubleshooting: [documentation/10-deployment-guide.md](documentation/10-deployment-guide.md).

To test the production setup locally:

```powershell
npm run build                     # from the project root
$env:NODE_ENV="production"; $env:MONGO_URI="<uri>"; $env:JWT_SECRET="<64 random chars>"
npm start                         # open http://localhost:5000
```

> Note: the root `npm run build` reinstalls `backend` without development tools (`nodemon`, `mongodb-memory-server`). Run `npm install` in `backend` again afterwards to use `npm run dev` / `dev:memory` / `test:smoke`.

---

## Testing the enhancement features (manual)

1. **Theme:** click the sun/moon button (top right), browse a few pages and reload. The theme stays.
2. **Profile photo:** My Profile → *Choose from device* → *Save photo*. The photo appears in the top bar.
3. **Vehicle photo:** edit a vehicle → *Choose from device* → *Save changes*.
4. **Logo:** log in as admin → Admin → Settings → upload a logo. Open the login page in a private window: the new logo shows.
5. **Phone:** register with `03001234567`. The profile shows `+92 300 1234567`, and an invalid number shows an inline error.
6. **Back:** open a vehicle from My Vehicles → *← Back*. Edit a vehicle, change something, click *Cancel*: you are asked before discarding.
7. **Email reminders:** configure a provider ([guide](EMAIL_REMINDER_SETUP_GUIDE.md)), then Admin → Settings → *Send test email to me*. Create a reminder due today, close the browser, and wait for the scheduler or trigger it.

## Known limitations

- Email reminders send nothing until an email provider is configured. On Render's free plan an external cron job is also needed, because the server sleeps when idle.
- The theme preference is stored per browser, not per account.
- Sidebar links do not warn about unsaved form changes; Back, Cancel, tab close and reload do.
- SMS and push notifications are not implemented.

---

## Troubleshooting

| Problem | Fix |
|---|---|
| `Missing required environment variables: MONGO_URI, JWT_SECRET` | Create `backend\.env` from `.env.example` and fill both values. |
| `Could not connect to MongoDB` | Start the MongoDB service (`Get-Service MongoDB`, `Start-Service MongoDB` as administrator) or check the Atlas URI, password and IP allow-list. |
| Frontend shows "Cannot reach the server" | The backend is not running on port 5000. Start it with `npm run dev` in `backend`. |
| `Origin … is not allowed by CORS` | Add the frontend URL to `CLIENT_URL` in `backend\.env` (comma separated). |
| Seed says the database already contains users | Run `npm run seed -- --reset` (deletes existing data). |
| Port 5000 or 5173 already in use | Change `PORT` in `backend\.env` (and `VITE_DEV_API_TARGET` in `frontend\.env`), or stop the other program. |
| AI says "not configured" | Add `GEMINI_API_KEY` (or OpenAI settings) to `backend\.env` and restart the backend. |
| AI says the provider "rejected the request" | The API key or model name is wrong, or the key has no access to that model. |
| AI usage limit reached | The provider's free-tier quota was hit; wait and retry. |
| PowerShell blocks `npm` scripts | Run `Set-ExecutionPolicy -Scope CurrentUser RemoteSigned` once. |
| `npm install` warns about install scripts for mongodb-memory-server | Safe to ignore; it downloads its MongoDB binary on first use. |
