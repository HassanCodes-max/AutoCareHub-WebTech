const MaintenanceRecord = require('../models/MaintenanceRecord');
const asyncHandler = require('../utils/asyncHandler');
const { pick, escapeRegex, dateRange } = require('../utils/helpers');
const { findOwnedVehicle, findOwnedDoc } = require('../utils/ownership');
const sync = require('../services/maintenanceSync');
const { logActivity } = require('../utils/activity');

const EDITABLE_FIELDS = [
  'vehicle',
  'serviceType',
  'description',
  'serviceDate',
  'mileageAtService',
  'workshopName',
  'provider',
  'partsReplaced',
  'laborCost',
  'partsCost',
  'nextServiceDate',
  'nextServiceMileage',
  'notes',
];

const VEHICLE_FIELDS = 'make model year registrationNumber currentMileage';

function normalise(body) {
  const data = pick(body, EDITABLE_FIELDS);
  if (typeof data.partsReplaced === 'string') {
    data.partsReplaced = data.partsReplaced.split(',');
  }
  if (Array.isArray(data.partsReplaced)) {
    data.partsReplaced = data.partsReplaced.map((p) => String(p).trim()).filter(Boolean);
  }
  ['nextServiceDate', 'nextServiceMileage', 'provider'].forEach((key) => {
    if (data[key] === '') data[key] = null;
  });
  return data;
}

// GET /api/maintenance?vehicle=&serviceType=&from=&to=&q=
exports.listRecords = asyncHandler(async (req, res) => {
  const filter = { owner: req.user._id };
  const { vehicle, serviceType, from, to, q } = req.query;
  if (vehicle) filter.vehicle = vehicle;
  if (serviceType) filter.serviceType = serviceType;
  const range = dateRange(from, to);
  if (range) filter.serviceDate = range;
  if (q) {
    const rx = new RegExp(escapeRegex(q), 'i');
    filter.$or = [{ description: rx }, { workshopName: rx }, { partsReplaced: rx }, { notes: rx }];
  }

  const records = await MaintenanceRecord.find(filter)
    .sort({ serviceDate: -1, createdAt: -1 })
    .limit(500)
    .populate('vehicle', VEHICLE_FIELDS)
    .lean();

  const totalCost = records.reduce((sum, r) => sum + r.totalCost, 0);
  res.json({ success: true, data: records, meta: { count: records.length, totalCost } });
});

// GET /api/maintenance/:id
exports.getRecord = asyncHandler(async (req, res) => {
  const record = await findOwnedDoc(MaintenanceRecord, req.user._id, req.params.id, 'Maintenance record');
  await record.populate([
    { path: 'vehicle', select: VEHICLE_FIELDS },
    { path: 'provider', select: 'name city' },
  ]);
  res.json({ success: true, data: record });
});

// POST /api/maintenance
exports.createRecord = asyncHandler(async (req, res) => {
  const data = normalise(req.body);
  await findOwnedVehicle(req.user._id, data.vehicle);

  const record = await MaintenanceRecord.create({ ...data, owner: req.user._id });
  await sync.afterRecordCreated(record);

  logActivity(req, 'maintenance.create', { entity: 'MaintenanceRecord', entityId: record._id, details: record.serviceType });
  res.status(201).json({ success: true, data: record });
});

// PUT /api/maintenance/:id
exports.updateRecord = asyncHandler(async (req, res) => {
  const record = await findOwnedDoc(MaintenanceRecord, req.user._id, req.params.id, 'Maintenance record');
  const data = normalise(req.body);
  if (data.vehicle && String(data.vehicle) !== String(record.vehicle)) {
    await findOwnedVehicle(req.user._id, data.vehicle);
  }

  Object.assign(record, data);
  await record.save();
  await sync.afterRecordUpdated(record);

  logActivity(req, 'maintenance.update', { entity: 'MaintenanceRecord', entityId: record._id, details: record.serviceType });
  res.json({ success: true, data: record });
});

// DELETE /api/maintenance/:id
exports.deleteRecord = asyncHandler(async (req, res) => {
  const record = await findOwnedDoc(MaintenanceRecord, req.user._id, req.params.id, 'Maintenance record');
  await record.deleteOne();
  await sync.afterRecordDeleted(record);

  logActivity(req, 'maintenance.delete', { entity: 'MaintenanceRecord', entityId: record._id, details: record.serviceType });
  res.json({ success: true, message: 'Maintenance record deleted.' });
});
