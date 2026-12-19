# 2. System Architecture

AutoCare Hub uses a classic three-tier MERN architecture. The React client talks only to the Express REST API; the API is the only component that talks to MongoDB and to the AI provider.

```
┌──────────────────────────────┐        HTTPS / JSON         ┌──────────────────────────────────┐
│  React 18 + Vite (browser)   │  ───────────────────────▶  │  Express 4 REST API (Node.js)    │
│  • React Router (guards)     │   Authorization: Bearer JWT │  • helmet, CORS whitelist        │
│  • AuthContext + Axios       │  ◀───────────────────────  │  • rate limiting                 │
│  • Tailwind UI, Recharts     │                             │  • express-validator             │
└──────────────────────────────┘                             │  • JWT auth + role middleware    │
                                                             │  • controllers / services        │
                                                             └───────┬──────────────────┬───────┘
                                                                     │ Mongoose          │ fetch (server-side key)
                                                                     ▼                   ▼
                                                        ┌─────────────────────┐  ┌──────────────────────┐
                                                        │ MongoDB / Atlas     │  │ Gemini or OpenAI API │
                                                        │ 8 collections       │  │ (optional)           │
                                                        └─────────────────────┘  └──────────────────────┘
```

## Backend layers

| Layer | Folder | Responsibility |
|---|---|---|
| Configuration | `config/` | Load and validate environment variables, connect to MongoDB |
| Routes | `routes/` | Map URLs to controllers; attach `protect`, `authorize`, validators, rate limiters |
| Validation | `routes/validators.js`, `middleware/validate.js` | express-validator chains; returns `400 VALIDATION_ERROR` with per-field `details` |
| Middleware | `middleware/` | JWT verification, role checks, rate limits, central error handler |
| Controllers | `controllers/` | Request handling per module; ownership checks |
| Services | `services/` | Business logic shared by controllers: maintenance sync, AI providers |
| Models | `models/` | Mongoose schemas, indexes, hooks (password hashing, cost totals, ratings) |
| Utilities | `utils/` | Errors, reminder status, activity log, token helper, constants |

### Request lifecycle (example: `POST /api/maintenance`)

1. `apiLimiter` → `protect` (verifies JWT, loads user, checks `isActive` and `tokenVersion`).
2. Validators check service type, date, costs, mileage → `400 VALIDATION_ERROR` on error.
3. Controller confirms the vehicle belongs to the user (`404` otherwise) and saves the record; the model computes `totalCost = laborCost + partsCost`.
4. `maintenanceSync.afterRecordCreated` creates the linked expense, creates the follow-up reminder, completes earlier pending reminders of the same service and advances the vehicle odometer.
5. Activity is logged (fire-and-forget) and `201` is returned.
6. Any thrown error is converted by `errorHandler` into `{ success: false, message, code?, details? }`.

## Frontend structure

| Folder | Content |
|---|---|
| `layouts/` | `PublicLayout`, `AppLayout` (owner) and `AdminLayout` sharing one `Sidebar` design; responsive drawer on mobile |
| `routes/guards.jsx` | `ProtectedRoute`, `AdminRoute`, `GuestRoute` |
| `context/AuthContext.jsx` | Current user, login/register/logout, token in `localStorage`, auto-logout on `401` |
| `services/api.js` | Axios instance with `/api` base URL, bearer token interceptor, error helpers, endpoint groups |
| `pages/` | 22 pages grouped as `public/`, `app/` and `admin/`, all lazy-loaded |
| `features/` | Module-specific components (vehicle form/card, timeline, reminder item, provider modal …) |
| `components/ui/` | Reusable UI kit: Button, form fields, Modal, ConfirmDialog, StatCard, badges, skeletons, empty/error states, pagination |

## Security design

| Concern | Implementation |
|---|---|
| Passwords | bcrypt (bcryptjs, cost 12); never returned in responses (`select: false` + `toJSON` cleanup) |
| Sessions | JWT signed with `JWT_SECRET`, default lifetime 7 days; payload holds user id and `tokenVersion` |
| Logout / revocation | Logout, password change and deactivation increment `tokenVersion`, invalidating every existing token |
| Authorization | `authorize('admin')` on all `/api/admin` routes; owner data is always queried with `owner: req.user._id` so other users' records return `404` |
| Input validation | express-validator on every write route + Mongoose schema validation |
| Brute force | 30 auth requests / 15 min per IP, 600 API requests / 15 min per IP, 15 AI requests / min per user |
| Headers & CORS | helmet; CORS limited to `CLIENT_URL` origins |
| Secrets | Only in `backend/.env` (git-ignored); AI keys never reach the browser |
| Admin accounts | No default password; created by `npm run create-admin` or the seed script with env/generated passwords |
| Rendering | AI answers are rendered by a small Markdown renderer that builds React elements (no `dangerouslySetInnerHTML`) |

## AI assistant flow

```
User question ──▶ POST /api/ai/chat { message, vehicleId?, conversationId? }
                    │
                    ├─ ownership check on vehicle / conversation
                    ├─ contextBuilder: vehicle details, last records, reminders (with status),
                    │   expense totals, fleet summary  ← MongoDB
                    ├─ prompts.buildSystemPrompt(context): rules + data + safety guidance
                    ├─ aiService → geminiProvider | openaiProvider (timeout, error mapping)
                    └─ save both messages in AIConversation ──▶ { reply, conversationId, disclaimer }
```

If no API key is configured, `/api/ai/status` reports `configured: false`, the chat endpoint returns `503 AI_NOT_CONFIGURED` and the UI shows a setup message without breaking other pages.
