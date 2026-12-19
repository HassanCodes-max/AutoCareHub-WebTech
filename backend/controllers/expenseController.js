const Expense = require('../models/Expense');
const ApiError = require('../utils/ApiError');
const asyncHandler = require('../utils/asyncHandler');
const { pick, escapeRegex, dateRange, toObjectId } = require('../utils/helpers');
const { findOwnedVehicle, findOwnedDoc } = require('../utils/ownership');
const { logActivity } = require('../utils/activity');

const EDITABLE_FIELDS = ['vehicle', 'category', 'amount', 'date', 'description'];
const LINKED_MESSAGE =
  'This expense was created from a maintenance record. Edit or delete the maintenance record instead so both stay consistent.';
const MAINTENANCE_CATEGORIES = ['Maintenance', 'Repairs', 'Parts'];

// GET /api/expenses?vehicle=&category=&from=&to=&q=
exports.listExpenses = asyncHandler(async (req, res) => {
  const filter = { owner: req.user._id };
  const { vehicle, category, from, to, q } = req.query;
  if (vehicle) filter.vehicle = vehicle;
  if (category) filter.category = category;
  const range = dateRange(from, to);
  if (range) filter.date = range;
  if (q) filter.description = new RegExp(escapeRegex(q), 'i');

  const expenses = await Expense.find(filter)
    .sort({ date: -1, createdAt: -1 })
    .limit(1000)
    .populate('vehicle', 'make model year registrationNumber')
    .lean();

  const total = expenses.reduce((sum, e) => sum + e.amount, 0);
  res.json({ success: true, data: expenses, meta: { count: expenses.length, total } });
});

// GET /api/expenses/summary?year=&vehicle= - all figures for the Expense Reports page, computed from MongoDB.
exports.getSummary = asyncHandler(async (req, res) => {
  const owner = req.user._id;
  const now = new Date();
  const year = Number(req.query.year) || now.getUTCFullYear();

  const base = { owner };
  if (req.query.vehicle) base.vehicle = toObjectId(req.query.vehicle);
  const yearMatch = { ...base, date: { $gte: new Date(Date.UTC(year, 0, 1)), $lt: new Date(Date.UTC(year + 1, 0, 1)) } };
  const monthMatch = {
    ...base,
    date: {
      $gte: new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), 1)),
      $lt: new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth() + 1, 1)),
    },
  };

  const [yearTotals, byCategory, monthly, yearly, byVehicle, thisMonth, recent, years] = await Promise.all([
    Expense.aggregate([{ $match: yearMatch }, { $group: { _id: null, total: { $sum: '$amount' }, count: { $sum: 1 } } }]),
    Expense.aggregate([
      { $match: yearMatch },
      { $group: { _id: '$category', total: { $sum: '$amount' }, count: { $sum: 1 } } },
      { $sort: { total: -1 } },
    ]),
    Expense.aggregate([{ $match: yearMatch }, { $group: { _id: { $month: '$date' }, total: { $sum: '$amount' } } }]),
    Expense.aggregate([
      { $match: base },
      { $group: { _id: { $year: '$date' }, total: { $sum: '$amount' } } },
      { $sort: { _id: 1 } },
    ]),
    Expense.aggregate([
      { $match: yearMatch },
      {
        $group: {
          _id: '$vehicle',
          total: { $sum: '$amount' },
          maintenance: { $sum: { $cond: [{ $in: ['$category', MAINTENANCE_CATEGORIES] }, '$amount', 0] } },
          fuel: { $sum: { $cond: [{ $eq: ['$category', 'Fuel'] }, '$amount', 0] } },
        },
      },
      { $lookup: { from: 'vehicles', localField: '_id', foreignField: '_id', as: 'vehicle' } },
      { $unwind: '$vehicle' },
      { $sort: { total: -1 } },
    ]),
    Expense.aggregate([{ $match: monthMatch }, { $group: { _id: null, total: { $sum: '$amount' } } }]),
    Expense.find(base).sort({ date: -1, createdAt: -1 }).limit(6).populate('vehicle', 'make model registrationNumber').lean(),
    Expense.aggregate([{ $match: { owner } }, { $group: { _id: { $year: '$date' } } }, { $sort: { _id: -1 } }]),
  ]);

  const monthMap = new Map(monthly.map((m) => [m._id, m.total]));
  const total = yearTotals[0]?.total || 0;
  const monthsElapsed = year === now.getUTCFullYear() ? now.getUTCMonth() + 1 : 12;

  res.json({
    success: true,
    data: {
      year,
      total,
      count: yearTotals[0]?.count || 0,
      thisMonthTotal: thisMonth[0]?.total || 0,
      averageMonthly: monthsElapsed ? Math.round(total / monthsElapsed) : 0,
      highestCategory: byCategory[0] ? { category: byCategory[0]._id, total: byCategory[0].total } : null,
      byCategory: byCategory.map((c) => ({ category: c._id, total: c.total, count: c.count })),
      monthly: Array.from({ length: 12 }, (_, i) => ({ month: i + 1, total: monthMap.get(i + 1) || 0 })),
      yearly: yearly.map((y) => ({ year: y._id, total: y.total })),
      byVehicle: byVehicle.map((v) => ({
        vehicleId: v._id,
        name: `${v.vehicle.make} ${v.vehicle.model}`,
        registrationNumber: v.vehicle.registrationNumber,
        total: v.total,
        maintenance: v.maintenance,
        fuel: v.fuel,
        other: v.total - v.maintenance - v.fuel,
      })),
      recent,
      availableYears: [...new Set([now.getUTCFullYear(), ...years.map((y) => y._id)])].sort((a, b) => b - a),
    },
  });
});

// POST /api/expenses
exports.createExpense = asyncHandler(async (req, res) => {
  const data = pick(req.body, EDITABLE_FIELDS);
  await findOwnedVehicle(req.user._id, data.vehicle);
  const expense = await Expense.create({ ...data, owner: req.user._id });
  logActivity(req, 'expense.create', { entity: 'Expense', entityId: expense._id, details: `${expense.category} ${expense.amount}` });
  res.status(201).json({ success: true, data: expense });
});

// PUT /api/expenses/:id
exports.updateExpense = asyncHandler(async (req, res) => {
  const expense = await findOwnedDoc(Expense, req.user._id, req.params.id, 'Expense');
  if (expense.maintenanceRecord) throw new ApiError(400, LINKED_MESSAGE, { code: 'LINKED_EXPENSE' });

  const data = pick(req.body, EDITABLE_FIELDS);
  if (data.vehicle && String(data.vehicle) !== String(expense.vehicle)) {
    await findOwnedVehicle(req.user._id, data.vehicle);
  }
  Object.assign(expense, data);
  await expense.save();
  logActivity(req, 'expense.update', { entity: 'Expense', entityId: expense._id });
  res.json({ success: true, data: expense });
});

// DELETE /api/expenses/:id
exports.deleteExpense = asyncHandler(async (req, res) => {
  const expense = await findOwnedDoc(Expense, req.user._id, req.params.id, 'Expense');
  if (expense.maintenanceRecord) throw new ApiError(400, LINKED_MESSAGE, { code: 'LINKED_EXPENSE' });
  await expense.deleteOne();
  logActivity(req, 'expense.delete', { entity: 'Expense', entityId: expense._id });
  res.json({ success: true, message: 'Expense deleted.' });
});
