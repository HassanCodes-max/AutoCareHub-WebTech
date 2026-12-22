# 6. Module Descriptions

Each module lists its purpose, pages, API, data and main rules. File paths are relative to the project root.

---

## Module 1 – User Authentication & Profile Management

**Purpose:** secure access and personal account management.

| | |
|---|---|
| Pages | Landing (`/`), About (`/about`), Login (`/login`), Register (`/register`), My Profile (`/profile`) |
| API | `/api/auth/*`, `/api/profile/*` |
| Model | `User` |
| Backend files | `controllers/authController.js`, `controllers/profileController.js`, `middleware/auth.js`, `utils/token.js` |
| Frontend files | `context/AuthContext.jsx`, `routes/guards.jsx`, `pages/public/Login.jsx`, `Register.jsx`, `pages/app/Profile.jsx` |

Features and rules:

- Registration with client and server validation (password 8+ characters with a letter and a number, live strength hints, confirm password).
- Passwords hashed with bcrypt; JWT issued on login/registration.
- Secure logout invalidates the token on the server (`tokenVersion`), not only in the browser.
- Profile editing (name, email, phone with country selector, city), profile photo upload from the device, email reminder preferences, and password change (returns a fresh token and signs out other sessions).
- Roles `owner` and `admin`; owners cannot reach admin pages (UI guard **and** API `403`).
- Deactivated accounts cannot log in or use existing tokens.
- An expired or revoked token logs the user out automatically with a message.

## Module 2 – Vehicle Management

| | |
|---|---|
| Pages | My Vehicles (`/vehicles`), Add/Edit Vehicle (`/vehicles/new`, `/vehicles/:id/edit`), Vehicle Details (`/vehicles/:id`) |
| API | `/api/vehicles` |
| Model | `Vehicle` |

- Multiple vehicles per user; card grid with type, mileage, fuel, transmission, service count, total spent, last service and reminder badges.
- Search by make/model/registration and filter by type.
- Details page: specifications, cost summary by category, recent service timeline, reminders, quick actions.
- Registration number is unique per owner (`409` with a clear message).
- Delete with a confirmation dialog that explains which related data is removed.
- Vehicle photo uploaded from the device (preview, replace, remove) with a fallback illustration when there is no photo.

## Module 3 – Admin Panel

| | |
|---|---|
| Pages | Admin Dashboard, User Management, User Details, Platform Overview (vehicles), Service Providers, Platform Activity (`/admin`, `/admin/users`, `/admin/users/:id`, `/admin/vehicles`, `/admin/providers`, `/admin/activity`) |
| API | `/api/admin/*` |
| Models | `User`, `Vehicle`, `ServiceProvider`, `ActivityLog` (+ counts from all collections) |

- Separate layout (*Admin Panel* badge) using the same design system.
- Statistics cards and charts: registrations per month, vehicles by type, maintenance by service type, newest users.
- Users: search, filter by role/status, pagination, details with vehicles and activity, activate/deactivate (with confirmation), change role. Admins cannot deactivate or demote themselves.
- Platform vehicle overview with owner and filters.
- Provider management: add, edit, activate/deactivate, verify, delete, remove reviews.
- Activity log of logins, registrations and data changes (latest first, filter by area).

## Module 4 – Maintenance Records

| | |
|---|---|
| Pages | Service Records (`/maintenance`), Add/Edit Maintenance Record (`/maintenance/new`, `/maintenance/:id/edit`) |
| API | `/api/maintenance` |
| Model | `MaintenanceRecord` (+ `Expense`, `Reminder`, `Vehicle` via `services/maintenanceSync.js`) |

- Eight service types: Oil Change, Engine Repair, Brake Service, Tire Replacement, Battery Replacement, Air Filter Replacement, General Inspection, Other Repair.
- Fields: date, mileage, workshop (free text or a directory provider), parts replaced (tag input), labour and parts cost with a live total, next service date/mileage, notes.
- Table view and timeline view; filters by vehicle, service type, date range and text search; total cost of the filtered list.
- **Integration:** saving a record creates/updates exactly one linked expense, creates the follow-up reminder, completes older pending reminders of the same service type, and advances the vehicle's current mileage. Editing a record keeps all of these in sync; deleting it removes the linked expense and pending follow-up reminder.

## Module 5 – Expense Tracking & Reports

| | |
|---|---|
| Pages | Expenses (`/expenses`), Expense Reports (`/expenses/reports`) |
| API | `/api/expenses`, `/api/expenses/summary` |
| Model | `Expense` |

- Categories: Fuel, Maintenance, Repairs, Parts, Insurance, Registration, Other.
- Add/edit/delete in a modal; filters by vehicle, category, date range and text; running total.
- Expenses created from service records are marked *From service record* and must be edited through the record, preventing double counting.
- Reports: total for the year, this month, monthly average, highest category; monthly bar chart with a table view; spending-by-category donut with percentages; vehicle comparison (fuel / maintenance & repairs / other); yearly summary; recent transactions. Filters by vehicle and year.
- All numbers come from MongoDB aggregation pipelines – nothing is hard-coded.

## Module 6 – Maintenance Reminders & Dashboard

| | |
|---|---|
| Pages | Dashboard (`/dashboard`), Reminders (`/reminders`) |
| API | `/api/reminders`, `/api/dashboard` |
| Model | `Reminder` |

- Reminders by date and/or mileage; status **Upcoming / Due Soon / Overdue / Completed** computed at read time from today's date and the vehicle's current mileage (due soon = within 14 days or 500 km).
- Tabs with counts per status, vehicle filter, mark complete / reopen, edit, delete.
- Status badges always combine colour, icon and text.
- Dashboard: welcome header, overdue banner, four overview cards, upcoming maintenance list, recent maintenance, monthly expense trend, category breakdown, vehicles at a glance and quick actions. A new user sees guided empty states instead of blank charts.

## Module 7 – Service Provider Directory

| | |
|---|---|
| Pages | Service Providers (`/providers`), Provider Details (`/providers/:id`) |
| API | `/api/providers`, `/api/admin/providers` |
| Model | `ServiceProvider` (embedded reviews) |

- Search by name/service/area, filter by category and city, sort by rating or name.
- Provider cards with categories, rating, city, phone and verified badge.
- Details: description, services, contact actions (call, email, website), operating hours, address, embedded OpenStreetMap view and "open in maps" link when coordinates exist.
- Ratings and reviews (1–5 stars + comment); one review per user, editable; average rating recalculated on the server.
- Only active providers are visible to owners. The sample providers are **fictional** and use placeholder contact details.

## Module 8 – AI Vehicle Care Assistant

| | |
|---|---|
| Page | AI Care Assistant (`/assistant`) |
| API | `/api/ai/*` |
| Model | `AIConversation` |
| Backend files | `services/ai/aiService.js`, `geminiProvider.js`, `openaiProvider.js`, `httpClient.js`, `contextBuilder.js`, `prompts.js` |

- Chat interface with vehicle selector ("All my vehicles" or one vehicle), suggested questions, conversation history sidebar, new chat and clear history.
- **Context-aware:** before each request the server collects the vehicle's details, mileage, latest service records, reminders with status and expense totals from MongoDB (and a fleet summary), and adds them to the system prompt.
- Provider abstraction: Gemini by default, OpenAI by setting `AI_PROVIDER=openai`. Keys are read only from `backend/.env`.
- Safety: the system prompt tells the model to use only the given data, not to invent records, to recommend a mechanic for safety-critical symptoms and to answer only vehicle topics or questions about using AutoCare Hub. Every answer shows a disclaimer.
- **Website help:** the system prompt includes an app guide (pages, menu items and button names), so the assistant can answer "how do I add a reminder?"-type questions. It is told to answer only from that guide and to say a feature does not exist rather than invent one. The guide lives in `prompts.js` and must be updated when features change.
- Robustness: request timeout, rate limit (15/min per user), clear messages for not configured (`503`), invalid key/model (`502`), quota (`429`) and timeout (`504`). Other modules work normally without AI.
