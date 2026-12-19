const User = require('../models/User');
const ApiError = require('../utils/ApiError');
const asyncHandler = require('../utils/asyncHandler');
const { generateToken } = require('../utils/token');
const { logActivity } = require('../utils/activity');
const { ROLES } = require('../utils/constants');

// POST /api/auth/register  - public registration always creates a vehicle owner account.
exports.register = asyncHandler(async (req, res) => {
  const { name, email, password, phone, city } = req.body;

  if (await User.exists({ email: email.toLowerCase() })) {
    throw new ApiError(409, 'An account with this email already exists.');
  }

  const user = await User.create({ name, email, password, phone, city, role: ROLES.OWNER });
  logActivity(req, 'user.register', { userId: user._id, entity: 'User', entityId: user._id, details: user.email });

  res.status(201).json({ success: true, data: { token: generateToken(user), user } });
});

// POST /api/auth/login
exports.login = asyncHandler(async (req, res) => {
  const { email, password } = req.body;
  const user = await User.findOne({ email: email.toLowerCase() }).select('+password +tokenVersion');

  if (!user || !(await user.matchPassword(password))) {
    throw new ApiError(401, 'Invalid email or password.');
  }
  if (!user.isActive) {
    throw new ApiError(403, 'Your account has been deactivated. Please contact the administrator.');
  }

  user.lastLoginAt = new Date();
  await user.save();
  logActivity(req, 'user.login', { userId: user._id, entity: 'User', entityId: user._id });

  res.json({ success: true, data: { token: generateToken(user), user } });
});

// POST /api/auth/logout - revokes every token issued for this account.
exports.logout = asyncHandler(async (req, res) => {
  await User.updateOne({ _id: req.user._id }, { $inc: { tokenVersion: 1 } });
  logActivity(req, 'user.logout', { entity: 'User', entityId: req.user._id });
  res.json({ success: true, message: 'Logged out successfully.' });
});

// GET /api/auth/me
exports.me = asyncHandler(async (req, res) => {
  res.json({ success: true, data: { user: req.user } });
});
