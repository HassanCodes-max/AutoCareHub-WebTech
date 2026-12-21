const Reminder = require('../models/Reminder');
const asyncHandler = require('../utils/asyncHandler');
const { pick } = require('../utils/helpers');
const { findOwnedVehicle, findOwnedDoc } = require('../utils/ownership');
const { decorateReminder, sortByUrgency } = require('../utils/reminderStatus');
const { logActivity } = require('../utils/activity');

const EDITABLE_FIELDS = ['vehicle', 'title', 'serviceType', 'description', 'dueDate', 'dueMileage', 'emailEnabled'];
const VEHICLE_FIELDS = 'make model year registrationNumber currentMileage';

function normalise(body) {
  const data = pick(body, EDITABLE_FIELDS);
  if (data.dueDate === '') data.dueDate = null;
  if (data.dueMileage === '') data.dueMileage = null;
  return data;
}

async function decorated(reminder) {
  await reminder.populate('vehicle', VEHICLE_FIELDS);
  return decorateReminder(reminder);
}

// GET /api/reminders?vehicle=&status=
exports.listReminders = asyncHandler(async (req, res) => {
  const filter = { owner: req.user._id };
  if (req.query.vehicle) filter.vehicle = req.query.vehicle;

  const reminders = await Reminder.find(filter).populate('vehicle', VEHICLE_FIELDS).lean();
  let data = sortByUrgency(reminders.map((r) => decorateReminder(r)));

  const counts = { upcoming: 0, due_soon: 0, overdue: 0, completed: 0 };
  data.forEach((r) => {
    counts[r.status] += 1;
  });
  if (req.query.status) data = data.filter((r) => r.status === req.query.status);

  res.json({ success: true, data, meta: { counts } });
});

// POST /api/reminders
exports.createReminder = asyncHandler(async (req, res) => {
  const data = normalise(req.body);
  await findOwnedVehicle(req.user._id, data.vehicle);
  const reminder = await Reminder.create({ ...data, owner: req.user._id });
  logActivity(req, 'reminder.create', { entity: 'Reminder', entityId: reminder._id, details: reminder.title });
  res.status(201).json({ success: true, data: await decorated(reminder) });
});

// PUT /api/reminders/:id
exports.updateReminder = asyncHandler(async (req, res) => {
  const reminder = await findOwnedDoc(Reminder, req.user._id, req.params.id, 'Reminder');
  const data = normalise(req.body);
  if (data.vehicle && String(data.vehicle) !== String(reminder.vehicle)) {
    await findOwnedVehicle(req.user._id, data.vehicle);
  }
  Object.assign(reminder, data);
  // Any edit gives email delivery a fresh start (earlier failures may have been caused by old data).
  if (reminder.email && (reminder.email.failures || reminder.email.lockUntil)) {
    reminder.email.failures = 0;
    reminder.email.lockUntil = null;
  }
  await reminder.save();
  logActivity(req, 'reminder.update', { entity: 'Reminder', entityId: reminder._id });
  res.json({ success: true, data: await decorated(reminder) });
});

// PATCH /api/reminders/:id/complete  body: { completed: true|false }
exports.setCompleted = asyncHandler(async (req, res) => {
  const reminder = await findOwnedDoc(Reminder, req.user._id, req.params.id, 'Reminder');
  const completed = req.body.completed !== false;
  reminder.isCompleted = completed;
  reminder.completedAt = completed ? new Date() : null;
  await reminder.save();
  logActivity(req, completed ? 'reminder.complete' : 'reminder.reopen', {
    entity: 'Reminder',
    entityId: reminder._id,
    details: reminder.title,
  });
  res.json({ success: true, data: await decorated(reminder) });
});

// DELETE /api/reminders/:id
exports.deleteReminder = asyncHandler(async (req, res) => {
  const reminder = await findOwnedDoc(Reminder, req.user._id, req.params.id, 'Reminder');
  await reminder.deleteOne();
  logActivity(req, 'reminder.delete', { entity: 'Reminder', entityId: reminder._id });
  res.json({ success: true, message: 'Reminder deleted.' });
});
