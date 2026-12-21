# Features and Changes: Enhancement Release

This release adds the AutoSync enhancement request to the existing AutoCare Hub MERN project. It **extends** the project and does not rewrite it. Express, MongoDB/Mongoose, JWT authentication, React/Vite/Tailwind, Recharts and the Gemini assistant are all unchanged.

> The second change request was written for a Firebase/Firestore project. This project is MERN, so every Firebase item was mapped to the existing stack: Firestore → MongoDB, Firebase Storage → MongoDB GridFS, Cloud Functions/Scheduler → the Express scheduler plus an external cron, FCM → not used (email is the only notification channel), Firebase Auth → the existing JWT/bcrypt authentication. No `Firebase_Setup_and_Run_Guide.md` was created, because no Firebase is used; the equivalent setup is in the guides listed at the end.
>
> The same request also describes the AI assistant as a demo. In this project it is a **real** Gemini integration with a disclaimer (verified live), so it was left unchanged and is **not** labelled as a demo.

## Existing features kept
All 8 modules and 22 pages work as before: registration and login, vehicles, maintenance records (with linked expenses, reminders and mileage sync), expenses and reports, reminders and dashboard, the service provider directory and reviews, the AI Vehicle Care Assistant, and the admin dashboard, users, platform overview, providers and activity log. The original regression suites still pass: API smoke test 99/99 and UI test 42/42.

## New features
| Feature | Where |
|---|---|
| **Light/dark theme** with a toggle on every screen; saved choice; follows the OS setting on first visit; no flash on load | Top bar, public header |
| **Email maintenance reminders** sent by the server even when the website is closed; deduplicated, timezone-aware, with per-user and per-reminder opt-out | Server scheduler + `/api/scheduler/reminders` |
| **Notification preferences** (on/off, how many days before, timezone) | My Profile → Email reminders |
| **Profile photo upload** from the device with preview, progress, Save/Cancel/Remove | My Profile |
| **Vehicle photo upload** (replaces the "Image URL" text box) | Add/Edit vehicle |
| **Admin Branding & appearance**: site logo and home page vehicle image, with preview, reset to default, and an updated favicon | Admin → Settings |
| **Admin email panel**: honest configuration status, "Send test email to me", "Check due reminders now", last run summary | Admin → Settings |
| **"Ask AI Assistant" shortcut** on the right of the dashboard greeting (wraps below it on phones) | Dashboard |
| **Back button** that uses in-app history with a safe fallback, plus an **unsaved-changes guard** | Detail and form pages |
| **Phone input with country selector** (Pakistan +92 default, 18 countries), validated with libphonenumber-js and stored as E.164 | Register, Profile |
| **Snooze** a reminder by one week; reminder cards show email status (Emailed / Email off / not delivered yet) | Reminders |

## Improved features
* **Forms:** persistent labels, realistic placeholders (`name@example.com`, `Enter your password`, `Re-enter your password`, `3XX XXXXXXX`), required markers, inline errors with an icon (not colour only), focus moves to the first invalid field, show/hide password on every password field, correct `autocomplete`/`inputmode`, the password is cleared after a failed login, and the safe message "Incorrect email or password".
* **Accessibility:** primary buttons used white text on `#22C55E` (2.28:1, failing WCAG). They now use dark navy text (≈8:1). Reduced-motion support was added, and the decorative step numbers are hidden from screen readers.
* **Dark-mode-ready charts:** axis, grid, cursor and segment-gap colours follow the theme.

## Files added
| File | Purpose |
|---|---|
| `backend/services/storage/imageStore.js` | GridFS image storage (save, stream, delete) |
| `backend/middleware/upload.js` | Multer upload with size limit and byte-signature type check |
| `backend/routes/fileRoutes.js` | `GET /api/files/:key` |
| `backend/models/Setting.js` | Branding settings document |
| `backend/controllers/brandingController.js` | Public branding read; admin upload/reset |
| `backend/services/email/emailService.js` | Brevo / Resend / SMTP / log provider layer |
| `backend/services/email/templates.js` | Responsive HTML + text email templates (escaped) |
| `backend/services/reminders/reminderNotifier.js` | Due-reminder detection, claim lock, delivery bookkeeping |
| `backend/services/reminders/scheduler.js` | In-process timer + guarded runner |
| `backend/controllers/emailController.js` | Admin status/test/run + external cron trigger |
| `backend/utils/phone.js` | E.164 phone normalisation |
| `backend/scripts/feature-test.js` | 71 automated checks for the new features (`npm run test:features`) |
| `frontend/public/theme-init.js` | Applies the theme before first paint |
| `frontend/src/context/ThemeContext.jsx`, `components/theme/ThemeToggle.jsx` | Theme state and toggle |
| `frontend/src/context/BrandingContext.jsx` | Single source for logo, hero image and favicon |
| `frontend/src/components/ui/ImagePicker.jsx` | Native file picker, preview, resize, progress |
| `frontend/src/components/ui/PhoneInput.jsx` | Country selector + validated phone field |
| `frontend/src/components/navigation/BackButton.jsx`, `hooks/useUnsavedChanges.js` | Back navigation and unsaved-changes guard |
| `frontend/src/pages/admin/AdminSettings.jsx` | Branding + email admin page |
| `EMAIL_REMINDER_SETUP_GUIDE.md`, `IMAGE_UPLOAD_AND_BRANDING_GUIDE.md`, `THEME_AND_NAVIGATION_GUIDE.md`, this file | Documentation |

## Important files modified
| File | Change |
|---|---|
| `backend/app.js` | New routes (`/api/files`, `/api/branding`, `/api/scheduler/reminders`); CSP `img-src` allows `blob:` for local previews |
| `backend/server.js` | Starts the reminder scheduler |
| `backend/config/env.js`, `.env.example`, `render.yaml` | Email, scheduler, upload and `APP_BASE_URL` settings (placeholders only) |
| `backend/models/User.js` | `avatarFile` (hidden), `notifications { emailReminders, daysBefore, timezone }` |
| `backend/models/Vehicle.js` | `imageFile` |
| `backend/models/Reminder.js` | `emailEnabled`, `email { sentKeys, lastStatus, lastSentAt, lastError, failures, lockUntil … }` |
| `backend/routes/validators.js` | Phone normalisation, notification and `emailEnabled` validation |
| `backend/controllers/profile/vehicle/reminderController.js` | Avatar/vehicle image endpoints, file cleanup, retry reset on edit |
| `backend/middleware/rateLimiter.js` | Upload, test-email and admin-job limiters |
| `frontend/tailwind.config.js`, `src/index.css` | Theme tokens (CSS variables), `darkMode: 'class'`, accessible primary button |
| About 40 components and pages | `bg-white`/`text-navy-900` replaced with the `bg-surface`/`text-heading` tokens |
| `Login.jsx`, `Register.jsx`, `Profile.jsx`, `FormField.jsx` | Form improvements, PasswordInput, PhoneInput, photo, notifications |
| `Dashboard.jsx` | Welcome card with the Ask AI Assistant shortcut |
| `VehicleForm.jsx`, `VehicleFormPage.jsx`, `MaintenanceFormPage.jsx`, `PageHeader.jsx` | Photo upload, Back/Cancel with guard |
| `ReminderFormModal.jsx`, `ReminderItem.jsx`, `Reminders.jsx` | Email toggle, email status, snooze |
| `Landing.jsx`, `AuthShell.jsx`, `Logo.jsx`, `Topbar.jsx`, `Sidebar.jsx`, `PublicLayout.jsx` | Dynamic logo and hero image, theme toggle |

## API additions
| Method & path | Access | Purpose |
|---|---|---|
| `PUT /api/profile/avatar` (multipart `image`) | owner | Upload/replace own photo |
| `DELETE /api/profile/avatar` | owner | Remove own photo |
| `PUT /api/profile/notifications` | owner | `{ emailReminders, daysBefore (0-30), timezone }` |
| `PUT /api/vehicles/:id/image` (multipart) | vehicle owner | Upload/replace vehicle photo |
| `DELETE /api/vehicles/:id/image` | vehicle owner | Remove vehicle photo |
| `GET /api/branding` | public | `{ logoUrl, heroImageUrl }` |
| `PUT /api/admin/branding/:asset` (`logo` / `hero`) | admin | Upload |
| `DELETE /api/admin/branding/:asset` | admin | Reset to default |
| `GET /api/admin/email/status` | admin | Provider/scheduler status (no secrets) |
| `POST /api/admin/email/test` | admin | Test email to the admin's own address |
| `POST /api/admin/email/run` | admin | Run the reminder check now |
| `POST /api/scheduler/reminders` | `X-Scheduler-Secret` header | External cron trigger; returns counts only |
| `GET /api/files/:key` | public (random 128-bit key) | Serve an uploaded image |

`POST/PUT /api/reminders` also accept `emailEnabled`. `phone` on register/profile is validated and returned as E.164.

## Backward compatibility
* All schema additions are optional with defaults; no migration is needed. Existing users get email reminders **on**, 3 days before, `Asia/Karachi`.
* Existing `avatarUrl`/`imageUrl` values (external https links) still display; the API still accepts them.
* Existing phone numbers display in the new input. A free-text number that isn't valid must be corrected the next time the profile is saved.
* No response shape was removed or renamed.
* Seed data phone numbers are now E.164. Seed users use `@example.com`, so reminder emails to them are skipped by design.

## Test results (run on the development machine)
| Suite | Result |
|---|---|
| `npm run test:smoke` (original API suite, in-memory MongoDB) | **99 / 99** |
| `npm run test:features` (new features, in-memory MongoDB + local fake SMTP server; real Nodemailer path) | **71 / 71** |
| Original UI test (headless Edge) | **42 / 42**, no browser errors |
| Enhancement UI test (headless Edge): all 33 pages in **both themes** checked for text under 3:1 contrast, white panels in dark mode and overflow; theme persistence and no-flash; uploads; phone; back/unsaved; branding; 360/430/768 px | **94 / 94**, no browser errors |
| `vite build` | Succeeds |

**Not tested, because it needs your accounts and credentials:**
* Delivery to a real inbox through Brevo, Resend or Gmail.
* The external cron service.
* The enhancement running on the live Render site; it is deployed only after you push this commit.

Until a provider is configured, the admin page honestly reports email as *not configured*. See `EMAIL_REMINDER_SETUP_GUIDE.md`.

## Known limitations
* On Render's free plan the server sleeps; reminder emails need the external cron job (documented) to run on time.
* Sidebar links do not ask about unsaved changes (BrowserRouter limitation); tab close/reload, Back and Cancel do.
* The theme is saved per browser (localStorage), not per account.
* Images are stored in the 512 MB free Atlas cluster. They are downscaled before upload, but a very large user base would need Cloudinary/S3 (the storage module is isolated for that).
