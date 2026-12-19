const User = require('../models/User');
const Vehicle = require('../models/Vehicle');
const MaintenanceRecord = require('../models/MaintenanceRecord');
const Expense = require('../models/Expense');
const ApiError = require('../utils/ApiError');
const asyncHandler = require('../utils/asyncHandler');
const { pick } = require('../utils/helpers');
const { generateToken } = require('../utils/token');
const { logActivity } = require('../utils/activity');

// GET /api/profile
exports.getProfile = asyncHandler(async (req, res) => {
  const owner = req.user._id;
  const [vehicles, records, expenseAgg] = await Promise.all([
    Vehicle.countDocuments({ owner }),
    MaintenanceRecord.countDocuments({ owner }),
    Expense.aggregate([{ $match: { owner } }, { $group: { _id: null, total: { $sum: '$amount' } } }]),
  ]);
  res.json({
    success: true,
    data: { user: req.user, stats: { vehicles, records, totalExpenses: expenseAgg[0]?.total || 0 } },
  });
});

// PUT /api/profile
exports.updateProfile = asyncHandler(async (req, res) => {
  const updates = pick(req.body, ['name', 'email', 'phone', 'city', 'avatarUrl']);

  if (updates.email && updates.email.toLowerCase() !== req.user.email) {
    if (await User.exists({ email: updates.email.toLowerCase(), _id: { $ne: req.user._id } })) {
      throw new ApiError(409, 'An account with this email already exists.');
    }
  }

  Object.assign(req.user, updates);
  await req.user.save();
  logActivity(req, 'user.profile_update', { entity: 'User', entityId: req.user._id });
  res.json({ success: true, data: { user: req.user } });
});

// PUT /api/profile/password - changing the password signs out other sessions and returns a fresh token.
exports.changePassword = asyncHandler(async (req, res) => {
  const { currentPassword, newPassword } = req.body;
  const user = await User.findById(req.user._id).select('+password +tokenVersion');

  if (!(await user.matchPassword(currentPassword))) {
    throw new ApiError(400, 'Current password is incorrect.');
  }
  if (await user.matchPassword(newPassword)) {
    throw new ApiError(400, 'New password must be different from the current password.');
  }

  user.password = newPassword;
  user.tokenVersion += 1;
  await user.save();
  logActivity(req, 'user.password_change', { entity: 'User', entityId: user._id });

  res.json({ success: true, message: 'Password updated successfully.', data: { token: generateToken(user) } });
});
