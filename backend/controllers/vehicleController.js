const Vehicle = require('../models/Vehicle');
const MaintenanceRecord = require('../models/MaintenanceRecord');
const Expense = require('../models/Expense');
const Reminder = require('../models/Reminder');
const AIConversation = require('../models/AIConversation');
const asyncHandler = require('../utils/asyncHandler');
const { pick } = require('../utils/helpers');
const { findOwnedVehicle } = require('../utils/ownership');
const { decorateReminder, sortByUrgency } = require('../utils/reminderStatus');
const { logActivity } = require('../utils/activity');
const { saveImage, deleteImageQuietly } = require('../services/storage/imageStore');

const EDITABLE_FIELDS = [
  'make',
  'model',
  'year',
  'registrationNumber',
  'vehicleType',
  'fuelType',
  'transmission',
  'currentMileage',
  'color',
  'imageUrl',
  'purchaseDate',
  'notes',
];

// GET /api/vehicles - the user's vehicles with service, expense and reminder stats for the cards.
exports.listVehicles = asyncHandler(async (req, res) => {
  const owner = req.user._id;
  const vehicles = await Vehicle.find({ owner }).sort({ createdAt: -1 }).lean();

  const [recordStats, expenseStats, reminders] = await Promise.all([
    MaintenanceRecord.aggregate([
      { $match: { owner } },
      { $group: { _id: '$vehicle', count: { $sum: 1 }, lastServiceDate: { $max: '$serviceDate' } } },
    ]),
    Expense.aggregate([{ $match: { owner } }, { $group: { _id: '$vehicle', total: { $sum: '$amount' } } }]),
    Reminder.find({ owner, isCompleted: false }).lean(),
  ]);

  const recMap = new Map(recordStats.map((r) => [String(r._id), r]));
  const expMap = new Map(expenseStats.map((e) => [String(e._id), e.total]));

  const data = vehicles.map((v) => {
    const pending = reminders
      .filter((r) => String(r.vehicle) === String(v._id))
      .map((r) => decorateReminder({ ...r, vehicle: v }));
    return {
      ...v,
      stats: {
        recordCount: recMap.get(String(v._id))?.count || 0,
        lastServiceDate: recMap.get(String(v._id))?.lastServiceDate || null,
        totalExpenses: expMap.get(String(v._id)) || 0,
        pendingReminders: pending.length,
        overdueReminders: pending.filter((r) => r.status === 'overdue').length,
        dueSoonReminders: pending.filter((r) => r.status === 'due_soon').length,
      },
    };
  });

  res.json({ success: true, data });
});

// GET /api/vehicles/:id - full detail used by the Vehicle Details page.
exports.getVehicle = asyncHandler(async (req, res) => {
  const vehicle = await findOwnedVehicle(req.user._id, req.params.id);
  const owner = req.user._id;

  const [records, reminders, expenseByCategory, recordAgg] = await Promise.all([
    MaintenanceRecord.find({ owner, vehicle: vehicle._id }).sort({ serviceDate: -1 }).limit(10).lean(),
    Reminder.find({ owner, vehicle: vehicle._id }).sort({ dueDate: 1 }).lean(),
    Expense.aggregate([
      { $match: { owner, vehicle: vehicle._id } },
      { $group: { _id: '$category', total: { $sum: '$amount' } } },
      { $sort: { total: -1 } },
    ]),
    MaintenanceRecord.aggregate([
      { $match: { owner, vehicle: vehicle._id } },
      { $group: { _id: null, count: { $sum: 1 }, cost: { $sum: '$totalCost' }, last: { $max: '$serviceDate' } } },
    ]),
  ]);

  const plain = vehicle.toObject();
  const decorated = sortByUrgency(reminders.map((r) => decorateReminder({ ...r, vehicle: plain })));

  res.json({
    success: true,
    data: {
      vehicle: plain,
      recentRecords: records,
      reminders: decorated,
      expenseByCategory: expenseByCategory.map((e) => ({ category: e._id, total: e.total })),
      stats: {
        recordCount: recordAgg[0]?.count || 0,
        maintenanceCost: recordAgg[0]?.cost || 0,
        lastServiceDate: recordAgg[0]?.last || null,
        totalExpenses: expenseByCategory.reduce((sum, e) => sum + e.total, 0),
        pendingReminders: decorated.filter((r) => r.status !== 'completed').length,
      },
    },
  });
});

// POST /api/vehicles
exports.createVehicle = asyncHandler(async (req, res) => {
  const vehicle = await Vehicle.create({ ...pick(req.body, EDITABLE_FIELDS), owner: req.user._id });
  logActivity(req, 'vehicle.create', {
    entity: 'Vehicle',
    entityId: vehicle._id,
    details: `${vehicle.make} ${vehicle.model} (${vehicle.registrationNumber})`,
  });
  res.status(201).json({ success: true, data: vehicle });
});

// PUT /api/vehicles/:id
exports.updateVehicle = asyncHandler(async (req, res) => {
  const vehicle = await findOwnedVehicle(req.user._id, req.params.id);
  const updates = pick(req.body, EDITABLE_FIELDS);
  // Replacing an uploaded photo with a link (or clearing it) releases the stored file.
  let releasedFile = '';
  if (updates.imageUrl !== undefined && updates.imageUrl !== vehicle.imageUrl && vehicle.imageFile) {
    releasedFile = vehicle.imageFile;
    vehicle.imageFile = '';
  }
  Object.assign(vehicle, updates);
  await vehicle.save();
  if (releasedFile) deleteImageQuietly(releasedFile);
  logActivity(req, 'vehicle.update', { entity: 'Vehicle', entityId: vehicle._id, details: vehicle.registrationNumber });
  res.json({ success: true, data: vehicle });
});

// DELETE /api/vehicles/:id - also removes the vehicle's records, expenses and reminders.
exports.deleteVehicle = asyncHandler(async (req, res) => {
  const vehicle = await findOwnedVehicle(req.user._id, req.params.id);
  const filter = { owner: req.user._id, vehicle: vehicle._id };

  await Promise.all([
    MaintenanceRecord.deleteMany(filter),
    Expense.deleteMany(filter),
    Reminder.deleteMany(filter),
    AIConversation.updateMany(filter, { $set: { vehicle: null } }),
  ]);
  await vehicle.deleteOne();
  if (vehicle.imageFile) deleteImageQuietly(vehicle.imageFile);

  logActivity(req, 'vehicle.delete', { entity: 'Vehicle', entityId: vehicle._id, details: vehicle.registrationNumber });
  res.json({ success: true, message: 'Vehicle and its related records were deleted.' });
});

// PUT /api/vehicles/:id/image  (multipart "image") - upload or replace the vehicle photo.
exports.uploadImage = asyncHandler(async (req, res) => {
  // Ownership is checked before anything is stored.
  const vehicle = await findOwnedVehicle(req.user._id, req.params.id);
  const saved = await saveImage(req.file.buffer, { contentType: req.file.detectedType, kind: 'vehicle', owner: req.user._id });
  const previousFile = vehicle.imageFile;
  vehicle.imageUrl = saved.url;
  vehicle.imageFile = saved.key;
  await vehicle.save();
  if (previousFile) deleteImageQuietly(previousFile);
  logActivity(req, 'vehicle.image_update', { entity: 'Vehicle', entityId: vehicle._id, details: vehicle.registrationNumber });
  res.json({ success: true, message: 'Vehicle photo updated.', data: vehicle });
});

// DELETE /api/vehicles/:id/image - remove the photo; the app shows a default illustration.
exports.removeImage = asyncHandler(async (req, res) => {
  const vehicle = await findOwnedVehicle(req.user._id, req.params.id);
  const previousFile = vehicle.imageFile;
  vehicle.imageUrl = '';
  vehicle.imageFile = '';
  await vehicle.save();
  if (previousFile) deleteImageQuietly(previousFile);
  logActivity(req, 'vehicle.image_remove', { entity: 'Vehicle', entityId: vehicle._id, details: vehicle.registrationNumber });
  res.json({ success: true, message: 'Vehicle photo removed.', data: vehicle });
});
