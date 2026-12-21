# 8. Testing Checklist

This page records the tests that were **actually run** on the final code, how to repeat them, and what was not tested.

## How the project was tested

| Test type | Tool | Command | Result (final run, 19 Dec 2026) |
|---|---|---|---|
| Automated API smoke test | Node.js script with a throwaway in-memory MongoDB (`mongodb-memory-server`) | `cd backend; npm run test:smoke` | **99 passed, 0 failed** |
| Frontend production build | Vite | `cd frontend; npm run build` | **Build succeeded**, no errors |
| End-to-end UI test | Headless Microsoft Edge driven by Playwright, against the seeded demo (`npm run dev:memory` + `npm run dev`) | test script used during development (not shipped) | **42 passed, 0 failed, 0 browser console errors** |
| Production / hosting mode | Clean copy built with the root `npm run build` (`NODE_ENV=production`), started with `npm start`, same UI test run against it | see [Deployment Guide](10-deployment-guide.md) | **42 passed, 0 failed, 0 browser errors** (security headers active, deep links work, other origins get `403`) |
| AI error handling | Direct calls to the Gemini and OpenAI provider modules with an invalid key | manual script | Both providers returned a clear `502 AI_PROVIDER_REJECTED` message |
| Hosted site (Render + Atlas) | Read-only browser check of the public URL as owner and admin, plus a live AI question | — | **15 pages passed, 0 browser errors**; AI answered with the vehicle's real data |
| Visual review | Screenshots of every page at desktop (1440 px) and mobile (390 px) widths | `screenshots/` folder | Reviewed; layout issues found were fixed (chart axis labels, dashboard dates) |

## Functional checklist

✅ = verified in the runs above. *(S)* smoke test, *(U)* UI test, *(M)* manual/visual check.

### Module 1 – Authentication & profile

- ✅ Register with valid data returns a token; role is always `owner` *(S, U)*
- ✅ Duplicate email rejected with `409` *(S)*
- ✅ Weak password / invalid email rejected on client and server *(S, U)*
- ✅ Password stored as a bcrypt hash, never returned by the API *(S)*
- ✅ Login with wrong password → `401`; deactivated account → `403` *(S)*
- ✅ Protected routes without a token → `401`; UI redirects to `/login` *(S, U)*
- ✅ Profile update and password change; old token rejected after password change *(S)*
- ✅ Logout revokes the token on the server *(S, U)*

### Module 2 – Vehicles

- ✅ Create, list, view, update and delete a vehicle *(S, U)*
- ✅ Duplicate registration number for the same owner → `409` *(S)*
- ✅ Another user's vehicle returns `404` (ownership check) *(S)*
- ✅ Deleting a vehicle removes its records, expenses and reminders *(S)*

### Module 3 – Admin panel

- ✅ Owner calling `/api/admin/*` → `403`; owner opening `/admin` is redirected *(S, U)*
- ✅ Admin dashboard statistics and charts load *(S, U, M)*
- ✅ User list, details page, deactivate user (and that user can no longer log in) *(S, U)*
- ✅ Admin adds a provider and it appears in the public directory *(U)*
- ✅ Inactive provider hidden from owners *(S, U)*
- ✅ Activity log lists platform actions *(U)*

### Module 4 – Maintenance records

- ✅ Create record; total cost = labour + parts (live total shown in form) *(S, U)*
- ✅ Record creates exactly one linked expense *(S, U)*
- ✅ "Next service" fields create a follow-up reminder *(S, U)*
- ✅ A newer record of the same type completes the earlier pending reminder *(S)*
- ✅ Vehicle mileage advances to the record's mileage *(S)*
- ✅ Updating the record updates the linked expense; deleting removes it *(S)*

### Module 5 – Expenses & reports

- ✅ Add, edit and delete manual expenses *(S, U)*
- ✅ Linked (service) expenses cannot be edited or deleted directly → `400 LINKED_EXPENSE` *(S)*
- ✅ Summary totals match the sum of expenses (no double counting) *(S)*
- ✅ Reports page shows monthly, category, vehicle and yearly charts from real data *(U, M)*

### Module 6 – Reminders & dashboard

- ✅ Status calculation: overdue, due soon, upcoming and completed (by date and by mileage) *(S)*
- ✅ Mark reminder completed from the UI *(U)*
- ✅ Dashboard numbers match the database; new user sees empty states *(S, U)*

### Module 7 – Service providers

- ✅ Public list and details; filter by category and city *(S, U)*
- ✅ Add a review; average rating recalculated *(S)*
- ✅ Admin CRUD for providers *(S, U)*

### Module 8 – AI assistant

- ✅ Without an API key: status shows *not configured*, chat returns `503 AI_NOT_CONFIGURED`, UI shows a setup message, other pages keep working *(S, U)*
- ✅ Context builder includes the selected vehicle's records, reminders and expenses *(S)*
- ✅ Invalid API key → readable `502` error for both Gemini and OpenAI *(manual script)*
- ✅ Real answer on the hosted site (Gemini `gemini-3.8-flash`): asked about the seeded Corolla, the reply correctly cited its last oil change (10 Oct 2026, 83,900 km, Rs 7,800), the rear tyres due at 87,000 km and the next oil change reminder *(live check, 19 Dec 2026)*
- ✅ Retired model names (e.g. `gemini-2.5-flash` for new Google accounts) return a clear `502` instead of crashing; the default model was updated to `gemini-3.8-flash`

### Security & general

- ✅ Unknown API route → `404` JSON; invalid ObjectId → `400` *(S)*
- ✅ Validation errors return one clear message per field *(manual curl)*
- ✅ No API keys or secrets in frontend code; `.env` files excluded from the repository and ZIP *(M)*
- ✅ Seed script creates realistic data, hashes the admin password, and gives every record one linked expense *(S)*

### Responsive design

- ✅ No horizontal scrolling on a 390 px wide mobile screen (dashboard and reports) *(U)*
- ✅ Mobile navigation drawer opens and closes *(U, M)*
- ✅ Tables scroll inside their cards on small screens *(M)*

## Manual test steps for the demo

1. `npm run seed` (or `npm run dev:memory`), start the backend and frontend.
2. Log in as `ali.raza@example.com` → the dashboard shows an overdue banner and charts.
3. **Service Records → Log service**: pick the Corolla, *Oil Change*, labour 1500, parts 8500, next service in 3 months → save.
4. **Expenses**: the Rs 10,000 entry appears marked *From service record* and *Managed by record* (no edit/delete buttons).
5. **Reminders**: the new follow-up reminder appears as *Upcoming*.
6. **Expense Reports**: the totals have increased by Rs 10,000.
7. **Service Providers**: open a provider, leave a 5-star review.
8. **AI Care Assistant**: select the Corolla, ask "What service should I schedule next?" (needs an API key).
9. Log out, log in as the admin → **User Management**: deactivate `usman.khan@example.com`, then show that login fails for that user.

## Known limitations

- The automated UI test is a development tool and is not part of the submitted project; the smoke test is included.
- No automated unit tests for individual React components.
- Email reminders are implemented and tested against a local fake SMTP server (`npm run test:features`); delivery to a real inbox depends on configuring a provider (see `EMAIL_REMINDER_SETUP_GUIDE.md`). SMS is not implemented.

## Enhancement release

Automated (`npm run test:features`, 71 checks):
- ✅ Phone numbers normalised to E.164 (`03001234567` → `+923001234567`); too short or alphabetic numbers rejected; international numbers accepted
- ✅ Notification preferences validated (timezone, days before)
- ✅ Profile photo: upload, served with the correct type, replace (old file deleted), remove; SVG, fake `.png` and oversize files rejected (415/413); login required
- ✅ Vehicle photo: owner only (other user → 404); photo deleted with the vehicle
- ✅ Branding: public read; owners get 403; admin upload/reset; unknown asset → 404
- ✅ Reminder emails: due today / advance / mileage-soon sent; completed, email-disabled and opted-out skipped; second run sends nothing; reschedule sends again; two simultaneous runs send once; example.com skipped; 550 rejection recorded and not retried; temporary failure retried after back-off
- ✅ Scheduler endpoint: wrong, missing or URL secret → 401; header secret → counts only
- ✅ Admin email status never leaks the SMTP password; the test email goes only to the admin

Browser (headless Edge, development only):
- ✅ All public, owner and admin pages in light **and** dark: no text under 3:1 contrast, no white panels in dark mode, no horizontal overflow
- ✅ Theme toggle, persistence after reload/navigation, OS preference on first visit, no flash before the app loads
- ✅ Ask AI Assistant shortcut right of the greeting (desktop), below it at 390 px, opens the assistant
- ✅ Profile photo picker: preview, cancel, save, remove, wrong type message
- ✅ Back to the previous page; direct link falls back to the list; unsaved-changes dialog; vehicle photo saved with the form
- ✅ Register: placeholders, +92 default, +44 paste switches country, mismatch/required errors, focus on first error, show/hide password; failed login clears the password
- ✅ Admin logo upload updates sidebar, favicon and logged-out login page; reset restores default
- ✅ 360 / 430 / 768 px in dark mode without overflow

Not tested (requires owner accounts/credentials): real inbox delivery via Brevo/Gmail/Resend, the external cron service, and the enhancement on the live Render site.

