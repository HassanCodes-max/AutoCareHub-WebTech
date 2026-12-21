# Email Reminder Setup Guide

AutoCare Hub can email users about upcoming vehicle maintenance even when they are not using the website. The code is finished and tested, but **no email is sent until you complete the provider setup below.** Until then, the admin **Settings** page shows "Email is not configured" and nothing is sent.

---

## 1. Which email provider is used

The backend has a small provider layer ([backend/services/email/emailService.js](backend/services/email/emailService.js)). Choose one provider with `EMAIL_PROVIDER`:

| `EMAIL_PROVIDER` | How it sends | When to use it |
|---|---|---|
| `brevo` | Brevo HTTPS API | **Recommended for the hosted site (Render).** Free plan, no domain needed: you verify a single sender address. It uses HTTPS, so it works even where SMTP ports are blocked. |
| `smtp` | Any SMTP server (Nodemailer) | Local development with Gmail (App Password) or a university or company SMTP server. |
| `resend` | Resend HTTPS API | If you own a domain. Without a verified domain, Resend only delivers to your own account address. |
| `log` | Prints the email in the server console | Development only. Nothing is delivered, and it is disabled when `NODE_ENV=production`. |
| *(empty)* | – | Email is off. |

> **Hosting note:** Render's free web services may block outgoing SMTP ports (25/465/587). Use `brevo` (HTTPS) on Render. SMTP is fine on your own computer.

## 2. Create and configure the provider account

### Option A: Brevo (recommended)
1. Sign up at **https://www.brevo.com** (free plan).
2. Go to **Senders, Domains & Dedicated IPs → Senders → Add a sender**.
3. Enter **From name** `AutoCare Hub` and the email address you want to send from (e.g. the team's Gmail address). Brevo emails a confirmation link to that address; open it to verify the sender.
4. Go to **SMTP & API → API Keys → Generate a new API key**. Name it `autocare-hub` and copy the key (it starts with `xkeysib-`). It is shown only once.
5. Free-plan limits change over time (currently a daily sending cap of a few hundred emails). Check Brevo's pricing page.

### Option B: Gmail SMTP (local testing)
1. Turn on **2-Step Verification** for the Google account: https://myaccount.google.com/security
2. Create an **App Password**: https://myaccount.google.com/apppasswords. Choose a name like "AutoCare Hub" and copy the 16-character password.
3. Use `SMTP_HOST=smtp.gmail.com`, `SMTP_PORT=587`, `SMTP_USER=<the gmail address>`, `SMTP_PASS=<the app password>`, `EMAIL_FROM=<the same gmail address>`.

Never use your normal Gmail password, and never put any of these values in the frontend.

## 3. Verify the sender address or domain

* **Brevo:** the sender must show as *Verified* under **Senders**. Without verifying a domain (DKIM/DMARC records), some emails from free addresses such as Gmail can land in spam. Verifying a domain you own improves delivery.
* **Gmail SMTP:** `EMAIL_FROM` must be the same Gmail address as `SMTP_USER`.
* **Resend:** add your domain under **Domains** and create the DNS records it shows.

## 4. Environment variables

| Variable | Required | Example / meaning |
|---|---|---|
| `EMAIL_PROVIDER` | yes | `brevo`, `smtp`, `resend` or `log` |
| `EMAIL_FROM` | yes | `autosync.team@gmail.com` (the verified sender) |
| `EMAIL_FROM_NAME` | no | `AutoCare Hub` (default) |
| `EMAIL_REPLY_TO` | no | where replies should go |
| `BREVO_API_KEY` | for brevo | `xkeysib-...` |
| `RESEND_API_KEY` | for resend | `re_...` |
| `SMTP_HOST`, `SMTP_PORT`, `SMTP_SECURE`, `SMTP_USER`, `SMTP_PASS` | for smtp | see Option B |
| `APP_BASE_URL` | recommended | `https://autocare-hub-1iev.onrender.com` (used for links in emails; defaults to Render's URL) |
| `SCHEDULER_SECRET` | for external cron | a long random string (see section 6) |
| `REMINDER_SCHEDULER` | no | `on` (default) or `off` |
| `REMINDER_INTERVAL_MINUTES` | no | `15` (default) |
| `REMINDER_SEND_HOUR` | no | `8`: emails are sent from 08:00 in the user's timezone |
| `DEFAULT_TIMEZONE` | no | `Asia/Karachi` |

All of these are **private server settings**. None of them may start with `VITE_`, because Vite variables are bundled into the public JavaScript.

## 5. Where to put them

* **Local:** in `backend/.env` (copy `backend/.env.example`). Restart `npm run dev` after editing. `.env` is git-ignored.
* **Render:** Dashboard → your service (**autocare-hub**) → **Environment** → **Add Environment Variable** for each one → **Save, rebuild and deploy**.

Minimum for Render with Brevo:
```
EMAIL_PROVIDER=brevo
EMAIL_FROM=<your verified sender>
BREVO_API_KEY=<your key>
SCHEDULER_SECRET=<long random string>
```

## 6. How the scheduler works

Email sending runs **on the server**, never in the browser, so it does not depend on anyone having the website open.

1. **In-process timer** ([backend/services/reminders/scheduler.js](backend/services/reminders/scheduler.js)). While the server is running, it checks for due reminders every `REMINDER_INTERVAL_MINUTES` (default 15).
2. **External trigger:** `POST /api/scheduler/reminders`. Render's free plan **puts the server to sleep after about 15 minutes without traffic**, and a sleeping server runs no timers. A free cron service can call this endpoint every 15 minutes. That wakes the server and runs the same check.

**Setting up the external trigger with cron-job.org (free):**
1. Generate a secret: `node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"` and save it as `SCHEDULER_SECRET` in Render.
2. Sign up at https://cron-job.org → **Create cronjob**.
3. URL: `https://autocare-hub-1iev.onrender.com/api/scheduler/reminders`. Schedule: every 15 minutes.
4. Under **Advanced**: Request method **POST**, and add a header **`X-Scheduler-Secret`** with your secret as its value.
5. Save, then use **Test run**. A correct setup returns `{"success":true,"data":{"configured":true,...}}`; a wrong secret returns 401.

The secret is only accepted in a header, never in the URL, because URLs end up in logs. Keeping the service awake around the clock uses roughly 744 hours a month, which is within Render's 750 free instance hours for a single service.

## 7. How due dates are calculated

* A reminder's due **date** is stored as a calendar day (UTC midnight of the chosen date). It is compared with **today in the user's own timezone** (My Profile → Email reminders → *Your timezone*, default `Asia/Karachi`), so the server's clock or location doesn't matter.
* Each user chooses **"When to email"**: on the due date only, or 1/3/7/14 days before *and* on the due date. The default is 3 days.
* **Mileage reminders** are emailed once when the vehicle is within **500 km** of the due mileage, and once when it reaches it. Mileage updates come from logged services.
* Overdue reminders get **one** "overdue" email, and only if they became due in the last 3 days. Very old overdue items are not emailed, so a user isn't flooded when email is first switched on.
* Emails are only sent from `REMINDER_SEND_HOUR` (08:00) local time onwards.
* Nothing is sent for **completed** or **deleted** reminders, for reminders with *Email me about this reminder* switched off, or for users who turned off *Send me reminder emails* or whose account is deactivated.

## 8. How duplicate emails are prevented

Each email has an **occurrence key**, such as `advance:2026-12-30`, `due:2026-12-30` or `km-due:90000`. These keys live in `reminder.email.sentKeys`.

* A key is added **only after the provider accepts the email**, and a reminder whose key is already present is never emailed again.
* Before sending, the job **claims** the reminder with an atomic database update (`email.lockUntil`). Two overlapping runs, or two server instances, therefore cannot send the same email twice. The test suite checks this with simultaneous runs.
* If you reschedule a reminder, its date changes, so it gets a new key and the new date is announced.
* **Failures:** the error is stored in `email.lastError`. Temporary errors are retried with a growing delay (15, 30, 45… minutes) up to 5 attempts. Permanent rejections (for example "mailbox does not exist", or an invalid API key) are not retried. Editing the reminder resets the retry counter.
* Demo accounts on reserved domains (`@example.com`, `.test`) are skipped and marked *skipped*. They are never sent.

## 9. Safe test email

Log in as an **admin** → **Settings** → **Email reminders** → **Send test email to me**. The test goes **only to your own admin address**, and the button is rate-limited to 5 sends per 15 minutes. The panel also shows the configured provider and sender, any missing variables, and the result of the last reminder check. It never shows API keys or passwords.

For automated testing without sending anything, `npm run test:features` uses a fake local SMTP server.

## 10. Test a reminder while the browser is closed

1. Register (or use) an account with a **real inbox you control**.
2. My Profile → Email reminders: switch it **on** and check the timezone.
3. Create a reminder with **Due date = today** and *Email me about this reminder* ticked.
4. **Close the browser completely.**
5. Wait for the next scheduler run (up to 15 minutes, after 08:00 local time), or trigger it from a terminal:
   ```bash
   curl -X POST https://autocare-hub-1iev.onrender.com/api/scheduler/reminders -H "X-Scheduler-Secret: <your secret>"
   ```
6. Check the inbox (and the spam folder) for **"Due today: …"**. Open the site again: the reminder shows **"Emailed <date>"**.
7. Run the trigger again. No second email arrives (duplicate prevention).

## 11. How deployment affects scheduled jobs

| Situation | What happens |
|---|---|
| Server always running (local `npm run dev`, paid plans) | The in-process timer is enough. |
| Render free plan (sleeps when idle) | The timer stops while the server sleeps. **Set up the external cron (section 6).** |
| Several server instances | Safe: claims and keys prevent double sending. |
| Server restarts | Nothing is lost. State is in MongoDB; the "last run" summary on the admin page resets. |

## 12. Common errors and fixes

| Symptom | Cause and fix |
|---|---|
| Admin page: *Email is not configured. Missing: …* | Add the listed variables and redeploy or restart. |
| *The "log" provider is disabled in production* | Use `brevo`, `smtp` or `resend` on the hosted site. |
| Test email error *HTTP 401* (Brevo/Resend) | Wrong or revoked API key. Generate a new one. |
| Brevo error about an unverified sender | Verify the `EMAIL_FROM` address under **Senders**. |
| Resend error about testing emails | Without a verified domain Resend only sends to your own address. Verify a domain or use Brevo. |
| Gmail *Invalid login / Application-specific password required* | Use an **App Password** with 2-Step Verification on. |
| SMTP *timeout / ECONNREFUSED* on Render | Outgoing SMTP is blocked. Switch to `EMAIL_PROVIDER=brevo`. |
| Emails in spam | Verify a domain (DKIM/DMARC) with the provider; avoid free-mail senders for production. |
| Nothing arrives on the hosted site | The server was asleep: set up the cron job. Also check the send hour and the user's timezone, the user's *Send me reminder emails* setting, and that the reminder is not completed. |
| Reminder shows *Email not delivered yet* | Hover over it to see the provider error; the admin page shows recent errors. Fix the cause, then edit the reminder to retry. |
| Cron job returns 401 | The `X-Scheduler-Secret` header does not match `SCHEDULER_SECRET`. |
| Cron job returns 503 `SCHEDULER_DISABLED` | `SCHEDULER_SECRET` is not set on the server. |
