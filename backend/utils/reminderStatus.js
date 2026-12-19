const { DUE_SOON_DAYS, DUE_SOON_KM } = require('./constants');

const DAY_MS = 24 * 60 * 60 * 1000;

function startOfDayUTC(date) {
  const d = new Date(date);
  return Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate());
}

/**
 * Status rules (date and mileage are both checked; the most urgent wins):
 * completed -> marked done; overdue -> due date passed or mileage reached;
 * due_soon -> within DUE_SOON_DAYS days or DUE_SOON_KM km; otherwise upcoming.
 */
function computeReminderStatus(reminder, currentMileage, now = new Date()) {
  let daysLeft = null;
  let kmLeft = null;

  if (reminder.dueDate) {
    daysLeft = Math.round((startOfDayUTC(reminder.dueDate) - startOfDayUTC(now)) / DAY_MS);
  }
  if (reminder.dueMileage != null && currentMileage != null) {
    kmLeft = reminder.dueMileage - currentMileage;
  }

  let status = 'upcoming';
  if (reminder.isCompleted) status = 'completed';
  else if ((daysLeft !== null && daysLeft < 0) || (kmLeft !== null && kmLeft <= 0)) status = 'overdue';
  else if ((daysLeft !== null && daysLeft <= DUE_SOON_DAYS) || (kmLeft !== null && kmLeft <= DUE_SOON_KM)) {
    status = 'due_soon';
  }

  return { status, daysLeft, kmLeft };
}

const STATUS_RANK = { overdue: 0, due_soon: 1, upcoming: 2, completed: 3 };

// Accepts a reminder (document or lean object) whose `vehicle` may be populated.
function decorateReminder(reminder, now = new Date()) {
  const plain = typeof reminder.toObject === 'function' ? reminder.toObject() : { ...reminder };
  const mileage = plain.vehicle && typeof plain.vehicle === 'object' ? plain.vehicle.currentMileage : undefined;
  return { ...plain, ...computeReminderStatus(plain, mileage, now) };
}

function sortByUrgency(reminders) {
  return reminders.sort((a, b) => {
    const rank = STATUS_RANK[a.status] - STATUS_RANK[b.status];
    if (rank !== 0) return rank;
    const aDate = a.dueDate ? new Date(a.dueDate).getTime() : Infinity;
    const bDate = b.dueDate ? new Date(b.dueDate).getTime() : Infinity;
    return aDate - bDate;
  });
}

module.exports = { computeReminderStatus, decorateReminder, sortByUrgency };
