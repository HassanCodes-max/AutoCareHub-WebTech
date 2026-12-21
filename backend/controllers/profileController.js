const User = require('../models/User');
const Vehicle = require('../models/Vehicle');
const MaintenanceRecord = require('../models/MaintenanceRecord');
const Expense = require('../models/Expense');
const ApiError = require('../utils/ApiError');
const asyncHandler = require('../utils/asyncHandler');
const { pick } = require('../utils/helpers');
const { generateToken } = require('../utils/token');
const { logActivity } = require('../utils/activity');
const { saveImage, deleteImageQuietly } = require('../services/storage/imageStore');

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

  // Switching to an external picture URL (or clearing it) releases a previously uploaded photo.
  let releasedFile = '';
  if (updates.avatarUrl !== undefined && updates.avatarUrl !== req.user.avatarUrl) {
    const current = await User.findById(req.user._id).select('+avatarFile').lean();
    releasedFile = current?.avatarFile || '';
    req.user.avatarFile = '';
  }

  Object.assign(req.user, updates);
  await req.user.save();
  if (releasedFile) deleteImageQuietly(releasedFile);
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

// PUT /api/profile/avatar  (multipart "image") - upload or replace the profile photo.
exports.uploadAvatar = asyncHandler(async (req, res) => {
  const saved = await saveImage(req.file.buffer, { contentType: req.file.detectedType, kind: 'avatar', owner: req.user._id });
  // The authenticated user is always the target; no user id is accepted from the client.
  const previous = await User.findByIdAndUpdate(
    req.user._id,
    { $set: { avatarUrl: saved.url, avatarFile: saved.key } },
    { new: false }
  ).select('+avatarFile');
  if (previous?.avatarFile) deleteImageQuietly(previous.avatarFile);

  logActivity(req, 'user.avatar_update', { entity: 'User', entityId: req.user._id });
  const user = await User.findById(req.user._id);
  res.json({ success: true, message: 'Profile photo updated.', data: { user } });
});

// DELETE /api/profile/avatar - remove the photo; the app falls back to initials.
exports.removeAvatar = asyncHandler(async (req, res) => {
  const previous = await User.findByIdAndUpdate(req.user._id, { $set: { avatarUrl: '', avatarFile: '' } }, { new: false }).select(
    '+avatarFile'
  );
  if (previous?.avatarFile) deleteImageQuietly(previous.avatarFile);

  logActivity(req, 'user.avatar_remove', { entity: 'User', entityId: req.user._id });
  const user = await User.findById(req.user._id);
  res.json({ success: true, message: 'Profile photo removed.', data: { user } });
});

// PUT /api/profile/notifications  body: { emailReminders?, daysBefore?, timezone? }
exports.updateNotifications = asyncHandler(async (req, res) => {
  const updates = pick(req.body, ['emailReminders', 'daysBefore', 'timezone']);
  const $set = Object.fromEntries(Object.entries(updates).map(([k, v]) => [`notifications.${k}`, v]));
  const user = await User.findByIdAndUpdate(req.user._id, { $set }, { new: true, runValidators: true });
  logActivity(req, 'user.notifications_update', { entity: 'User', entityId: req.user._id });
  res.json({ success: true, message: 'Notification preferences saved.', data: { user } });
});
