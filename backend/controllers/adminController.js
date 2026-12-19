const User = require('../models/User');
const Vehicle = require('../models/Vehicle');
const MaintenanceRecord = require('../models/MaintenanceRecord');
const Expense = require('../models/Expense');
const Reminder = require('../models/Reminder');
const ServiceProvider = require('../models/ServiceProvider');
const ActivityLog = require('../models/ActivityLog');
const AIConversation = require('../models/AIConversation');
const ApiError = require('../utils/ApiError');
const asyncHandler = require('../utils/asyncHandler');
const { escapeRegex, isValidId, paginate } = require('../utils/helpers');
const { logActivity } = require('../utils/activity');
const { ROLES } = require('../utils/constants');

const countBy = (Model, field, match = {}) =>
  Model.aggregate([{ $match: match }, { $group: { _id: `$${field}`, count: { $sum: 1 } } }, { $sort: { count: -1 } }]);

// GET /api/admin/stats
exports.getStats = asyncHandler(async (req, res) => {
  const now = new Date();
  const sixMonthsAgo = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth() - 5, 1));
  const weekAgo = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000);

  const [
    totalUsers,
    activeUsers,
    admins,
    totalVehicles,
    totalRecords,
    totalProviders,
    activeProviders,
    totalReminders,
    aiConversations,
    expenseAgg,
    signups,
    vehiclesByType,
    fuelTypes,
    servicesByType,
    activityThisWeek,
    recentUsers,
  ] = await Promise.all([
    User.countDocuments({ role: ROLES.OWNER }),
    User.countDocuments({ role: ROLES.OWNER, isActive: true }),
    User.countDocuments({ role: ROLES.ADMIN }),
    Vehicle.countDocuments(),
    MaintenanceRecord.countDocuments(),
    ServiceProvider.countDocuments(),
    ServiceProvider.countDocuments({ isActive: true }),
    Reminder.countDocuments({ isCompleted: false }),
    AIConversation.countDocuments(),
    Expense.aggregate([{ $group: { _id: null, total: { $sum: '$amount' }, count: { $sum: 1 } } }]),
    User.aggregate([
      { $match: { createdAt: { $gte: sixMonthsAgo } } },
      { $group: { _id: { y: { $year: '$createdAt' }, m: { $month: '$createdAt' } }, count: { $sum: 1 } } },
    ]),
    countBy(Vehicle, 'vehicleType'),
    countBy(Vehicle, 'fuelType'),
    countBy(MaintenanceRecord, 'serviceType'),
    ActivityLog.countDocuments({ createdAt: { $gte: weekAgo } }),
    User.find().sort({ createdAt: -1 }).limit(5).lean(),
  ]);

  const signupMap = new Map(signups.map((s) => [`${s._id.y}-${s._id.m}`, s.count]));
  const userGrowth = Array.from({ length: 6 }, (_, i) => {
    const d = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth() - 5 + i, 1));
    return { year: d.getUTCFullYear(), month: d.getUTCMonth() + 1, count: signupMap.get(`${d.getUTCFullYear()}-${d.getUTCMonth() + 1}`) || 0 };
  });
  const toList = (rows) => rows.map((r) => ({ name: r._id, count: r.count }));

  res.json({
    success: true,
    data: {
      totals: {
        users: totalUsers,
        activeUsers,
        admins,
        vehicles: totalVehicles,
        maintenanceRecords: totalRecords,
        providers: totalProviders,
        activeProviders,
        pendingReminders: totalReminders,
        aiConversations,
        expenses: expenseAgg[0]?.count || 0,
        expenseAmount: expenseAgg[0]?.total || 0,
        activityThisWeek,
      },
      userGrowth,
      vehiclesByType: toList(vehiclesByType),
      fuelTypes: toList(fuelTypes),
      servicesByType: toList(servicesByType),
      recentUsers,
    },
  });
});

// GET /api/admin/users?q=&role=&status=&page=&limit=
exports.listUsers = asyncHandler(async (req, res) => {
  const filter = {};
  if (req.query.role) filter.role = req.query.role;
  if (req.query.status === 'active') filter.isActive = true;
  if (req.query.status === 'inactive') filter.isActive = false;
  if (req.query.q) {
    const rx = new RegExp(escapeRegex(req.query.q), 'i');
    filter.$or = [{ name: rx }, { email: rx }, { city: rx }];
  }
  const { page, limit, skip } = paginate(req.query);

  const [users, total] = await Promise.all([
    User.find(filter).sort({ createdAt: -1 }).skip(skip).limit(limit).lean(),
    User.countDocuments(filter),
  ]);
  const ids = users.map((u) => u._id);
  const vehicleCounts = await Vehicle.aggregate([
    { $match: { owner: { $in: ids } } },
    { $group: { _id: '$owner', count: { $sum: 1 } } },
  ]);
  const countMap = new Map(vehicleCounts.map((v) => [String(v._id), v.count]));

  const data = users.map(({ password, tokenVersion, __v, ...u }) => ({ ...u, vehicleCount: countMap.get(String(u._id)) || 0 }));
  res.json({ success: true, data, meta: { total, page, pages: Math.ceil(total / limit) || 1 } });
});

async function findUser(id) {
  if (!isValidId(id)) throw new ApiError(400, 'Invalid user id.');
  const user = await User.findById(id);
  if (!user) throw new ApiError(404, 'User not found.');
  return user;
}

// GET /api/admin/users/:id
exports.getUser = asyncHandler(async (req, res) => {
  const user = await findUser(req.params.id);
  const owner = user._id;
  const [vehicles, records, expenseAgg, reminders, activity] = await Promise.all([
    Vehicle.find({ owner }).sort({ createdAt: -1 }).lean(),
    MaintenanceRecord.countDocuments({ owner }),
    Expense.aggregate([{ $match: { owner } }, { $group: { _id: null, total: { $sum: '$amount' } } }]),
    Reminder.countDocuments({ owner, isCompleted: false }),
    ActivityLog.find({ user: owner }).sort({ createdAt: -1 }).limit(10).lean(),
  ]);
  res.json({
    success: true,
    data: {
      user,
      vehicles,
      stats: { vehicles: vehicles.length, records, totalExpenses: expenseAgg[0]?.total || 0, pendingReminders: reminders },
      activity,
    },
  });
});

// PATCH /api/admin/users/:id/status  body: { isActive }
exports.setUserStatus = asyncHandler(async (req, res) => {
  const user = await findUser(req.params.id);
  if (String(user._id) === String(req.user._id)) {
    throw new ApiError(400, 'You cannot deactivate your own account.');
  }
  user.isActive = Boolean(req.body.isActive);
  await user.save();
  // Deactivation signs the user out everywhere.
  if (!user.isActive) await User.updateOne({ _id: user._id }, { $inc: { tokenVersion: 1 } });

  logActivity(req, user.isActive ? 'admin.user_activate' : 'admin.user_deactivate', {
    entity: 'User',
    entityId: user._id,
    details: user.email,
  });
  res.json({ success: true, data: user });
});

// PATCH /api/admin/users/:id/role  body: { role }
exports.setUserRole = asyncHandler(async (req, res) => {
  const user = await findUser(req.params.id);
  if (String(user._id) === String(req.user._id)) {
    throw new ApiError(400, 'You cannot change your own role.');
  }
  user.role = req.body.role;
  await user.save();
  logActivity(req, 'admin.user_role', { entity: 'User', entityId: user._id, details: `${user.email} -> ${user.role}` });
  res.json({ success: true, data: user });
});

// GET /api/admin/vehicles?q=&type=&fuel=&page=
exports.listVehicles = asyncHandler(async (req, res) => {
  const filter = {};
  if (req.query.type) filter.vehicleType = req.query.type;
  if (req.query.fuel) filter.fuelType = req.query.fuel;
  if (req.query.q) {
    const rx = new RegExp(escapeRegex(req.query.q), 'i');
    filter.$or = [{ make: rx }, { model: rx }, { registrationNumber: rx }];
  }
  const { page, limit, skip } = paginate(req.query);

  const [vehicles, total, summary, records] = await Promise.all([
    Vehicle.find(filter).sort({ createdAt: -1 }).skip(skip).limit(limit).populate('owner', 'name email').lean(),
    Vehicle.countDocuments(filter),
    Vehicle.aggregate([
      { $group: { _id: null, avgMileage: { $avg: '$currentMileage' }, avgYear: { $avg: '$year' }, count: { $sum: 1 } } },
    ]),
    MaintenanceRecord.aggregate([{ $group: { _id: '$vehicle', count: { $sum: 1 }, cost: { $sum: '$totalCost' } } }]),
  ]);

  const recMap = new Map(records.map((r) => [String(r._id), r]));
  const data = vehicles.map((v) => ({
    ...v,
    recordCount: recMap.get(String(v._id))?.count || 0,
    maintenanceCost: recMap.get(String(v._id))?.cost || 0,
  }));

  res.json({
    success: true,
    data,
    meta: {
      total,
      page,
      pages: Math.ceil(total / limit) || 1,
      summary: {
        count: summary[0]?.count || 0,
        avgMileage: Math.round(summary[0]?.avgMileage || 0),
        avgYear: Math.round(summary[0]?.avgYear || 0),
      },
    },
  });
});

// GET /api/admin/activity?action=&page=
exports.listActivity = asyncHandler(async (req, res) => {
  const filter = {};
  if (req.query.action) filter.action = new RegExp(`^${escapeRegex(req.query.action)}`);
  const { page, limit, skip } = paginate(req.query);
  const twoWeeksAgo = new Date(Date.now() - 13 * 24 * 60 * 60 * 1000);
  twoWeeksAgo.setUTCHours(0, 0, 0, 0);

  const [logs, total, daily, byAction] = await Promise.all([
    ActivityLog.find(filter).sort({ createdAt: -1 }).skip(skip).limit(limit).populate('user', 'name email role').lean(),
    ActivityLog.countDocuments(filter),
    ActivityLog.aggregate([
      { $match: { createdAt: { $gte: twoWeeksAgo } } },
      { $group: { _id: { $dateToString: { format: '%Y-%m-%d', date: '$createdAt' } }, count: { $sum: 1 } } },
    ]),
    ActivityLog.aggregate([
      { $group: { _id: { $arrayElemAt: [{ $split: ['$action', '.'] }, 0] }, count: { $sum: 1 } } },
      { $sort: { count: -1 } },
    ]),
  ]);

  const dailyMap = new Map(daily.map((d) => [d._id, d.count]));
  const dailyActivity = Array.from({ length: 14 }, (_, i) => {
    const d = new Date(twoWeeksAgo.getTime() + i * 24 * 60 * 60 * 1000);
    const key = d.toISOString().slice(0, 10);
    return { date: key, count: dailyMap.get(key) || 0 };
  });

  res.json({
    success: true,
    data: logs,
    meta: {
      total,
      page,
      pages: Math.ceil(total / limit) || 1,
      dailyActivity,
      byArea: byAction.map((a) => ({ name: a._id, count: a.count })),
    },
  });
});
