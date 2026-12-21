# 4. API Documentation

Base URL (development): `http://localhost:5000/api`
All requests and responses use JSON. Protected routes need the header:

```
Authorization: Bearer <token>
```

A Postman collection with every endpoint is included: [`AutoCareHub.postman_collection.json`](AutoCareHub.postman_collection.json). Import it, run **Auth → Login**, and the token is saved automatically into the `token` collection variable.

## Response format

Success:

```json
{ "success": true, "data": { ... }, "meta": { ... } }
```

Error:

```json
{
  "success": false,
  "message": "Make is required (max 40 characters).",
  "code": "VALIDATION_ERROR",
  "details": [ { "field": "make", "message": "Make is required (max 40 characters)." } ]
}
```

| Status | Meaning |
|---|---|
| 200 / 201 | OK / created |
| 400 | Validation error (`VALIDATION_ERROR`), invalid id, or business rule (`LINKED_EXPENSE`) |
| 401 | Missing, invalid, expired or revoked token; wrong login credentials |
| 403 | Account deactivated, or not an administrator |
| 404 | Not found **or belongs to another user** (ownership is never revealed) |
| 409 | Duplicate email or registration number (`DUPLICATE`) |
| 429 | Rate limit reached |
| 502 / 503 / 504 | AI provider rejected the request / AI not configured / AI timeout |

Access legend: **Public** – no token · **Owner** – any logged-in user (own data only) · **Admin** – role `admin`.

---

## Health

| Method | Path | Access | Description |
|---|---|---|---|
| GET | `/health` | Public | `{ success, status: "ok", service, time }` |

## Authentication – `/auth`

| Method | Path | Access | Body / notes |
|---|---|---|---|
| POST | `/auth/register` | Public | `name, email, password` (8+ chars, letter + number), optional `phone, city`. Always creates an `owner`. → `201 { token, user }` |
| POST | `/auth/login` | Public | `email, password` → `{ token, user }`. `403` if deactivated |
| POST | `/auth/logout` | Owner | Revokes **all** existing tokens of the user |
| GET | `/auth/me` | Owner | `{ user }` |

```http
POST /api/auth/login
Content-Type: application/json

{ "email": "ali.raza@example.com", "password": "<password>" }
```

```json
{
  "success": true,
  "data": {
    "token": "eyJhbGciOiJIUzI1NiIs...",
    "user": { "_id": "6b26...", "name": "Ali Raza", "email": "ali.raza@example.com", "role": "owner", "isActive": true }
  }
}
```

## Profile – `/profile`

| Method | Path | Access | Body / notes |
|---|---|---|---|
| GET | `/profile` | Owner | `{ user, stats { vehicles, records, totalExpenses } }` |
| PUT | `/profile` | Owner | `name, email, phone, city, avatarUrl`. `phone` is validated and stored as E.164 (`03001234567` → `+923001234567`) |
| PUT | `/profile/avatar` | Owner | multipart field `image` (PNG/JPEG/WebP, ≤ 5 MB; content checked) → `{ user }` |
| DELETE | `/profile/avatar` | Owner | Removes the photo |
| PUT | `/profile/notifications` | Owner | `emailReminders` (bool), `daysBefore` (0-30), `timezone` (IANA) |
| PUT | `/profile/password` | Owner | `currentPassword, newPassword` → returns a **new token**; old tokens stop working |

## Vehicles – `/vehicles`

| Method | Path | Access | Body / notes |
|---|---|---|---|
| GET | `/vehicles` | Owner | Own vehicles, each with `stats { recordCount, lastServiceDate, totalExpenses, pendingReminders, overdueReminders, dueSoonReminders }` |
| POST | `/vehicles` | Owner | `make, model, year, registrationNumber, vehicleType, fuelType, transmission, currentMileage`, optional `color, imageUrl, purchaseDate, notes` |
| GET | `/vehicles/:id` | Owner | Vehicle + stats + recent records, reminders, expense totals by category |
| PUT | `/vehicles/:id` | Owner | Any vehicle field |
| DELETE | `/vehicles/:id` | Owner | Also deletes its records, expenses and reminders |

```http
POST /api/vehicles
Authorization: Bearer <token>

{
  "make": "Toyota", "model": "Corolla Altis", "year": 2020,
  "registrationNumber": "ICT-AB-1842", "vehicleType": "Car",
  "fuelType": "Petrol", "transmission": "Automatic", "currentMileage": 68500
}
```

## Maintenance records – `/maintenance`

| Method | Path | Access | Body / notes |
|---|---|---|---|
| GET | `/maintenance` | Owner | Query: `vehicle, serviceType, from, to, q` → `meta { count, totalCost }` |
| POST | `/maintenance` | Owner | `vehicle, serviceType, serviceDate`, optional `mileageAtService, workshopName, provider, partsReplaced[], laborCost, partsCost, description, notes, nextServiceDate, nextServiceMileage` |
| GET | `/maintenance/:id` | Owner | Record with vehicle, provider, linked expense and reminder |
| PUT | `/maintenance/:id` | Owner | Any field; linked expense/reminder are re-synchronised |
| DELETE | `/maintenance/:id` | Owner | Removes the linked expense and pending follow-up reminder |

Side effects of create/update: linked expense (category *Repairs* for Engine/Other Repair, otherwise *Maintenance*), follow-up reminder, auto-completion of older pending reminders of the same service type, and vehicle mileage update.

```http
POST /api/maintenance
Authorization: Bearer <token>

{
  "vehicle": "6b26...c772", "serviceType": "Oil Change", "serviceDate": "2026-12-01",
  "mileageAtService": 69000, "workshopName": "Blue Area Auto Care",
  "partsReplaced": ["Engine oil 5W-30", "Oil filter"],
  "laborCost": 1500, "partsCost": 8500,
  "nextServiceDate": "2027-03-01", "nextServiceMileage": 74000
}
```

## Expenses – `/expenses`

| Method | Path | Access | Body / notes |
|---|---|---|---|
| GET | `/expenses` | Owner | Query: `vehicle, category, from, to, q` → `meta { count, total }` |
| POST | `/expenses` | Owner | `vehicle, category, amount, date`, optional `description` |
| PUT | `/expenses/:id` | Owner | `400 LINKED_EXPENSE` if created from a service record (edit the record instead) |
| DELETE | `/expenses/:id` | Owner | Same rule |
| GET | `/expenses/summary` | Owner | Query: `year, vehicle` |

Example `GET /api/expenses/summary?year=2026` (shortened):

```json
{
  "year": 2026, "total": 389766, "count": 39, "thisMonthTotal": 18020, "averageMonthly": 32481,
  "highestCategory": { "category": "Fuel", "total": 232331 },
  "byCategory": [ { "category": "Fuel", "total": 232331, "count": 24 }, ... ],
  "monthly": [ { "month": 1, "total": 25429 }, ..., { "month": 12, "total": 18020 } ],
  "yearly": [ { "year": 2026, "total": 389766 } ],
  "byVehicle": [ { "name": "Toyota Corolla Altis", "total": 332466, "fuel": 193901, "maintenance": 67300, "other": 71265 } ],
  "recent": [ ... ], "availableYears": [2026]
}
```

## Reminders – `/reminders`

| Method | Path | Access | Body / notes |
|---|---|---|---|
| GET | `/reminders` | Owner | Query: `vehicle, status` (`upcoming, due_soon, overdue, completed`). Each item has computed `status, daysLeft, kmLeft`; `meta.counts` per status |
| POST | `/reminders` | Owner | `vehicle, title`, `dueDate` and/or `dueMileage`, optional `serviceType, description, emailEnabled` |
| PUT | `/reminders/:id` | Owner | Any field |
| PATCH | `/reminders/:id/complete` | Owner | `{ "completed": true }` or `false` to reopen |
| DELETE | `/reminders/:id` | Owner | |

Each reminder also returns `emailEnabled` and `email { lastStatus, lastSentAt, lastError, ... }`.

## Uploads, branding and email (added)

| Method | Path | Access | Body / notes |
|---|---|---|---|
| PUT | `/vehicles/:id/image` | Vehicle owner | multipart `image`; other users get 404 |
| DELETE | `/vehicles/:id/image` | Vehicle owner | |
| GET | `/files/:key` | Public | Serves an uploaded image (random 128-bit key; long cache) |
| GET | `/branding` | Public | `{ logoUrl, heroImageUrl }` |
| PUT | `/admin/branding/logo` · `/admin/branding/hero` | Admin | multipart `image` |
| DELETE | `/admin/branding/logo` · `/admin/branding/hero` | Admin | Reset to default |
| GET | `/admin/email/status` | Admin | Provider and scheduler status (never secrets) |
| POST | `/admin/email/test` | Admin | Sends a test email to the admin's own address (5 / 15 min) |
| POST | `/admin/email/run` | Admin | Runs the due-reminder email check now |
| POST | `/scheduler/reminders` | Header `X-Scheduler-Secret` | External cron trigger; returns counts only. `503 SCHEDULER_DISABLED` if no secret is configured |

Upload errors: `400 NO_FILE / INVALID_UPLOAD`, `413 FILE_TOO_LARGE`, `415 UNSUPPORTED_FILE_TYPE`.

## Dashboard – `/dashboard`

| Method | Path | Access | Description |
|---|---|---|---|
| GET | `/dashboard` | Owner | `stats { totalVehicles, totalRecords, totalExpenses, pendingReminders }`, `reminderCounts`, `upcomingReminders` (6 most urgent), `recentRecords`, `expenseOverview` (monthly trend + categories), `vehicleSummary` |

## Service providers – `/providers`

| Method | Path | Access | Body / notes |
|---|---|---|---|
| GET | `/providers` | Public | Active providers only. Query: `q, category, city, sort=name` → `meta { count, cities }` |
| GET | `/providers/:id` | Public | Details with reviews (`404` if inactive) |
| POST | `/providers/:id/reviews` | Owner | `rating` (1–5), `comment`. A second review by the same user updates the first (`200`), otherwise `201` |

## AI assistant – `/ai`

| Method | Path | Access | Body / notes |
|---|---|---|---|
| GET | `/ai/status` | Owner | `{ configured, provider, providerLabel, model, disclaimer }` |
| POST | `/ai/chat` | Owner | `message` (max 2000 chars), optional `vehicleId, conversationId`. Limited to 15 requests/min |
| GET | `/ai/conversations` | Owner | List of own conversations (no messages) |
| GET | `/ai/conversations/:id` | Owner | Conversation with messages |
| DELETE | `/ai/conversations/:id` | Owner | Delete one |
| DELETE | `/ai/conversations` | Owner | Delete all own conversations |

```http
POST /api/ai/chat
Authorization: Bearer <token>

{ "message": "When should I change the engine oil?", "vehicleId": "6b26...c772" }
```

```json
{
  "success": true,
  "data": {
    "conversationId": "6b27...", "title": "When should I change the engine oil?",
    "userMessage": { "role": "user", "content": "When should I change the engine oil?" },
    "reply": { "role": "assistant", "content": "Your Corolla's last oil change was on ..." },
    "disclaimer": "AI suggestions are for general information only. ..."
  }
}
```

Without an API key: `503 { "code": "AI_NOT_CONFIGURED" }`. Invalid key or model: `502 AI_PROVIDER_REJECTED`.

## Administration – `/admin` (Admin only)

| Method | Path | Description |
|---|---|---|
| GET | `/admin/stats` | Totals (users, vehicles, records, expenses, providers, reminders, AI conversations, activity), registrations per month, vehicles by type, records by service type, newest users |
| GET | `/admin/users` | Query: `q, role, status=active\|inactive, page, limit` |
| GET | `/admin/users/:id` | User, vehicles, counts, recent activity |
| PATCH | `/admin/users/:id/status` | `{ "isActive": false }` – deactivating also revokes the user's tokens; admins cannot deactivate themselves |
| PATCH | `/admin/users/:id/role` | `{ "role": "admin" \| "owner" }` – cannot change own role |
| GET | `/admin/vehicles` | Query: `q, type, fuel, page, limit` – all vehicles with owner |
| GET | `/admin/activity` | Query: `action, page, limit` – activity log |
| GET | `/admin/providers` | Query: `q, category, city, page, limit` – includes inactive |
| POST | `/admin/providers` | `name, address, city, categories[]`, optional `description, services[], area, phone, email, website, location { lat, lng }, operatingHours [{ days, hours }], isActive, isVerified` |
| GET / PUT / DELETE | `/admin/providers/:id` | Read / update / delete |
| DELETE | `/admin/providers/:id/reviews/:reviewId` | Remove an inappropriate review |

A non-admin calling any `/admin` route receives:

```json
{ "success": false, "message": "You do not have permission to perform this action." }
```
