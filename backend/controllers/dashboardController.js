const Vehicle = require('../models/Vehicle');
const MaintenanceRecord = require('../models/MaintenanceRecord');
const Expense = require('../models/Expense');
const Reminder = require('../models/Reminder');
const asyncHandler = require('../utils/asyncHandler');
const { decorateReminder, sortByUrgency } = require('../utils/reminderStatus');

// GET /api/dashboard - everything the user dashboard shows, computed from the user's own data.
exports.getDashboard = asyncHandler(async (req, res) => {
  const owner = req.user._id;
  const now = new Date();
  const sixMonthsAgo = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth() - 5, 1));

  const [vehicles, recordCount, expenseTotal, recentRecords, reminders, monthly, recordStats, expenseByVehicle] =
    await Promise.all([
      Vehicle.find({ owner }).sort({ createdAt: -1 }).lean(),
      MaintenanceRecord.countDocuments({ owner }),
      Expense.aggregate([{ $match: { owner } }, { $group: { _id: null, total: { $sum: '$amount' } } }]),
      MaintenanceRecord.find({ owner })
        .sort({ serviceDate: -1, createdAt: -1 })
        .limit(5)
        .populate('vehicle', 'make model registrationNumber')
        .lean(),
      Reminder.find({ owner, isCompleted: false }).populate('vehicle', 'make model registrationNumber currentMileage').lean(),
      Expense.aggregate([
        { $match: { owner, date: { $gte: sixMonthsAgo } } },
        { $group: { _id: { y: { $year: '$date' }, m: { $month: '$date' } }, total: { $sum: '$amount' } } },
      ]),
      MaintenanceRecord.aggregate([
        { $match: { owner } },
        { $group: { _id: '$vehicle', count: { $sum: 1 }, last: { $max: '$serviceDate' } } },
      ]),
      Expense.aggregate([{ $match: { owner } }, { $group: { _id: '$vehicle', total: { $sum: '$amount' } } }]),
    ]);

  const pending = sortByUrgency(reminders.map((r) => decorateReminder(r, now)));
  const reminderCounts = { upcoming: 0, due_soon: 0, overdue: 0 };
  pending.forEach((r) => {
    reminderCounts[r.status] += 1;
  });

  const monthMap = new Map(monthly.map((m) => [`${m._id.y}-${m._id.m}`, m.total]));
  const expenseOverview = Array.from({ length: 6 }, (_, i) => {
    const d = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth() - 5 + i, 1));
    const key = `${d.getUTCFullYear()}-${d.getUTCMonth() + 1}`;
    return { year: d.getUTCFullYear(), month: d.getUTCMonth() + 1, total: monthMap.get(key) || 0 };
  });

  const recMap = new Map(recordStats.map((r) => [String(r._id), r]));
  const expMap = new Map(expenseByVehicle.map((e) => [String(e._id), e.total]));
  const vehicleSummary = vehicles.map((v) => ({
    _id: v._id,
    make: v.make,
    model: v.model,
    year: v.year,
    registrationNumber: v.registrationNumber,
    vehicleType: v.vehicleType,
    currentMileage: v.currentMileage,
    imageUrl: v.imageUrl,
    recordCount: recMap.get(String(v._id))?.count || 0,
    lastServiceDate: recMap.get(String(v._id))?.last || null,
    totalExpenses: expMap.get(String(v._id)) || 0,
    pendingReminders: pending.filter((r) => String(r.vehicle?._id) === String(v._id)).length,
  }));

  res.json({
    success: true,
    data: {
      stats: {
        totalVehicles: vehicles.length,
        totalRecords: recordCount,
        totalExpenses: expenseTotal[0]?.total || 0,
        pendingReminders: pending.length,
      },
      reminderCounts,
      upcomingReminders: pending.slice(0, 6),
      recentRecords,
      expenseOverview,
      vehicleSummary,
    },
  });
});
