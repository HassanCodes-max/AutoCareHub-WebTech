const Reminder = require('../../models/Reminder');
const { env } = require('../../config/env');
const { DUE_SOON_KM } = require('../../utils/constants');
const { sendEmail, isEmailConfigured } = require('../email/emailService');
const { reminderEmail } = require('../email/templates');

/**
 * Finds reminders that need an email and sends at most one email per reminder per run.
 *
 * Notification occurrences (each sent once, tracked in reminder.email.sentKeys):
 *   advance:<due day>   N days before the due date (N = user's "days before" preference, 0 = off)
 *   due:<due day>       on the due date, or the first run after it (up to OVERDUE_GRACE_DAYS late)
 *   km-soon:<km>        when the vehicle is within DUE_SOON_KM of the due mileage
 *   km-due:<km>         when the vehicle reaches the due mileage
 *
 * Changing the due date or mileage creates new keys, so a rescheduled reminder is emailed again.
 * A claim lock (email.lockUntil) stops two runs (or two server instances) sending the same email.
 */

const DAY_MS = 24 * 60 * 60 * 1000;
const LOCK_MS = 5 * 60 * 1000;
const MAX_FAILURES = 5;
const OVERDUE_GRACE_DAYS = 3;
// RFC 2606 / 6761 reserved names never receive mail (used by the demo seed data).
const UNDELIVERABLE = /@(.+\.)?(example\.(com|net|org)|[^@]+\.(test|example|invalid|localhost))$/i;

function validTimezone(tz) {
  try {
    new Intl.DateTimeFormat('en-US', { timeZone: tz });
    return tz;
  } catch {
    return env.scheduler.defaultTimezone;
  }
}

/** Calendar day ("YYYY-MM-DD") and hour (0-23) for `now` in the given timezone. */
function localNow(now, timeZone) {
  const parts = Object.fromEntries(
    new Intl.DateTimeFormat('en-CA', {
      timeZone,
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
      hour: '2-digit',
      hourCycle: 'h23',
    })
      .formatToParts(now)
      .map((p) => [p.type, p.value])
  );
  return { day: `${parts.year}-${parts.month}-${parts.day}`, hour: Number(parts.hour) };
}

function dayDiff(fromDay, toDay) {
  const toUtc = (d) => {
    const [y, m, dd] = d.split('-').map(Number);
    return Date.UTC(y, m - 1, dd);
  };
  return Math.round((toUtc(toDay) - toUtc(fromDay)) / DAY_MS);
}

/**
 * Decides which notification (if any) is due for a reminder right now.
 * Due dates are stored as UTC midnight of the chosen calendar day, so the stored UTC date is the day.
 * Returns { key, kind, daysLeft, kmLeft, dueDay } or null.
 */
function pickNotification(reminder, { today, daysBefore }) {
  const sent = new Set(reminder.email?.sentKeys || []);
  const candidates = [];
  let dueDay = null;
  let daysLeft = null;
  let kmLeft = null;

  if (reminder.dueDate) {
    dueDay = new Date(reminder.dueDate).toISOString().slice(0, 10);
    daysLeft = dayDiff(today, dueDay);
    if (daysLeft <= 0 && daysLeft >= -OVERDUE_GRACE_DAYS) candidates.push({ key: `due:${dueDay}`, kind: 'due', rank: 0 });
    else if (daysLeft > 0 && daysBefore > 0 && daysLeft <= daysBefore) {
      candidates.push({ key: `advance:${dueDay}`, kind: 'advance', rank: 1 });
    }
  }

  const mileage = reminder.vehicle?.currentMileage;
  if (reminder.dueMileage != null && mileage != null) {
    kmLeft = reminder.dueMileage - mileage;
    if (kmLeft <= 0) candidates.push({ key: `km-due:${reminder.dueMileage}`, kind: 'km-due', rank: 0 });
    else if (kmLeft <= DUE_SOON_KM) candidates.push({ key: `km-soon:${reminder.dueMileage}`, kind: 'km-soon', rank: 1 });
  }

  const next = candidates.filter((c) => !sent.has(c.key)).sort((a, b) => a.rank - b.rank)[0];
  return next ? { ...next, dueDay, daysLeft, kmLeft } : null;
}

function vehicleLabel(v) {
  return v ? `${v.year ? `${v.year} ` : ''}${v.make} ${v.model}`.trim() : 'your vehicle';
}

async function markResult(reminderId, key, update) {
  await Reminder.updateOne({ _id: reminderId }, update);
}

/**
 * @param {{ now?: Date, reminderIds?: string[] }} options
 * @returns summary of the run
 */
async function runReminderEmails({ now = new Date(), reminderIds } = {}) {
  const summary = { startedAt: now.toISOString(), checked: 0, due: 0, sent: 0, failed: 0, skipped: 0, waiting: 0, errors: [] };

  if (!isEmailConfigured()) {
    return { ...summary, configured: false, message: 'Email is not configured, so no reminders were emailed.' };
  }

  const filter = {
    isCompleted: false,
    emailEnabled: { $ne: false },
    'email.failures': { $not: { $gte: MAX_FAILURES } },
    $or: [{ 'email.lockUntil': null }, { 'email.lockUntil': { $lte: now } }, { email: { $exists: false } }],
  };
  if (reminderIds) filter._id = { $in: reminderIds };

  const reminders = await Reminder.find(filter)
    .populate('owner', 'name email isActive notifications')
    .populate('vehicle', 'make model year registrationNumber currentMileage')
    .lean();

  for (const reminder of reminders) {
    summary.checked += 1;
    const user = reminder.owner;
    if (!user || !user.isActive || !user.email) continue;
    const prefs = user.notifications || {};
    if (prefs.emailReminders === false) continue;

    const timeZone = validTimezone(prefs.timezone || env.scheduler.defaultTimezone);
    const local = localNow(now, timeZone);
    const daysBefore = prefs.daysBefore ?? 3;
    const pick = pickNotification(reminder, { today: local.day, daysBefore });
    if (!pick) continue;
    summary.due += 1;

    // Respect the send window in the user's own timezone (e.g. not before 08:00).
    if (local.hour < env.scheduler.sendHour) {
      summary.waiting += 1;
      continue;
    }

    if (UNDELIVERABLE.test(user.email)) {
      await markResult(reminder._id, pick.key, {
        $addToSet: { 'email.sentKeys': pick.key },
        $set: { 'email.lastStatus': 'skipped', 'email.lastAttemptAt': now, 'email.lastError': 'Reserved example address; not deliverable.' },
      });
      summary.skipped += 1;
      continue;
    }

    // Claim the reminder. If another run already claimed it or already sent this key, skip it.
    const claimed = await Reminder.findOneAndUpdate(
      {
        _id: reminder._id,
        'email.sentKeys': { $ne: pick.key },
        $or: [{ 'email.lockUntil': null }, { 'email.lockUntil': { $lte: now } }, { email: { $exists: false } }],
      },
      { $set: { 'email.lockUntil': new Date(now.getTime() + LOCK_MS), 'email.lastAttemptAt': now } },
      { new: true }
    );
    if (!claimed) continue;

    const base = env.appBaseUrl;
    const message = reminderEmail({
      kind: pick.kind,
      firstName: (user.name || '').split(' ')[0] || 'there',
      title: reminder.title,
      serviceType: reminder.serviceType,
      description: reminder.description,
      vehicleName: vehicleLabel(reminder.vehicle),
      registration: reminder.vehicle?.registrationNumber,
      dueDay: pick.dueDay,
      daysLeft: pick.daysLeft,
      dueMileage: reminder.dueMileage,
      currentMileage: reminder.vehicle?.currentMileage,
      kmLeft: pick.kmLeft,
      link: `${base}/reminders`,
      profileLink: `${base}/profile`,
    });

    try {
      const result = await sendEmail({ to: user.email, toName: user.name, ...message });
      await markResult(reminder._id, pick.key, {
        $addToSet: { 'email.sentKeys': pick.key },
        $set: {
          'email.lastStatus': 'sent',
          'email.lastSentAt': new Date(),
          'email.lastMessageId': result.messageId,
          'email.lastError': '',
          'email.failures': 0,
          'email.lockUntil': null,
        },
      });
      summary.sent += 1;
    } catch (err) {
      const failures = (claimed.email?.failures || 0) + 1;
      // Back off before retrying: 15 min, 30 min, 45 min ... stop after MAX_FAILURES attempts.
      const retryAt = new Date(now.getTime() + failures * 15 * 60 * 1000);
      await markResult(reminder._id, pick.key, {
        $set: {
          'email.lastStatus': 'failed',
          'email.lastError': String(err.message || 'Unknown error').slice(0, 300),
          'email.failures': err.permanent ? MAX_FAILURES : failures,
          'email.lockUntil': retryAt,
        },
      });
      summary.failed += 1;
      if (summary.errors.length < 5) summary.errors.push(String(err.message).slice(0, 200));
      // Log without personal data: reminder id only.
      console.warn(`[reminders] Email for reminder ${reminder._id} failed (attempt ${failures}): ${err.message}`);
    }
  }

  return { ...summary, configured: true, finishedAt: new Date().toISOString() };
}

module.exports = { runReminderEmails, pickNotification, localNow, dayDiff, MAX_FAILURES, OVERDUE_GRACE_DAYS };
