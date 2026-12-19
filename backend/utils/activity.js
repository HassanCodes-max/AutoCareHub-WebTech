const ActivityLog = require('../models/ActivityLog');

// Activity logging must never break the request that triggered it.
function logActivity(req, action, { entity, entityId, details, userId } = {}) {
  const user = userId || (req && req.user && req.user._id);
  ActivityLog.create({
    user: user || null,
    action,
    entity,
    entityId,
    details,
    ip: req ? req.ip : undefined,
  }).catch((err) => console.error('Activity log failed:', err.message));
}

module.exports = { logActivity };
