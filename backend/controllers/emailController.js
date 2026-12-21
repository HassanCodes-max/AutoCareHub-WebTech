const crypto = require('crypto');
const ApiError = require('../utils/ApiError');
const asyncHandler = require('../utils/asyncHandler');
const { env } = require('../config/env');
const { sendEmail, getEmailStatus } = require('../services/email/emailService');
const { testEmail } = require('../services/email/templates');
const { runOnce, getSchedulerStatus } = require('../services/reminders/scheduler');
const { logActivity } = require('../utils/activity');

// GET /api/admin/email/status - configuration summary (never returns keys or passwords).
exports.status = asyncHandler(async (req, res) => {
  res.json({
    success: true,
    data: { email: getEmailStatus(), scheduler: getSchedulerStatus(), appBaseUrl: env.appBaseUrl },
  });
});

// POST /api/admin/email/test - sends a test email to the requesting admin's own address only.
exports.sendTest = asyncHandler(async (req, res) => {
  const status = getEmailStatus();
  if (!status.configured) {
    throw new ApiError(503, `Email is not configured. Missing: ${status.missing.join(', ')}.`, { code: 'EMAIL_NOT_CONFIGURED' });
  }
  try {
    const message = testEmail({ firstName: req.user.name.split(' ')[0], provider: status.provider, appUrl: env.appBaseUrl });
    const result = await sendEmail({ to: req.user.email, toName: req.user.name, ...message });
    logActivity(req, 'admin.email_test', { entity: 'User', entityId: req.user._id, details: status.provider });
    res.json({
      success: true,
      message: result.delivered
        ? `Test email sent to ${req.user.email}. Check the inbox (and the spam folder).`
        : 'The "log" provider printed the email in the server console. No real email was sent.',
      data: { provider: result.provider, messageId: result.messageId, delivered: result.delivered },
    });
  } catch (err) {
    throw new ApiError(502, `The email provider returned an error: ${err.message}`, { code: 'EMAIL_SEND_FAILED' });
  }
});

// POST /api/admin/email/run - process due reminders now (same job the scheduler runs).
exports.runNow = asyncHandler(async (req, res) => {
  const result = await runOnce('admin');
  logActivity(req, 'admin.reminder_run', { details: `${result.sent || 0} sent, ${result.failed || 0} failed` });
  res.json({ success: true, data: result });
});

function secretMatches(provided) {
  const expected = env.scheduler.secret;
  if (!expected || !provided) return false;
  const a = crypto.createHash('sha256').update(String(provided)).digest();
  const b = crypto.createHash('sha256').update(expected).digest();
  return crypto.timingSafeEqual(a, b);
}

// POST /api/scheduler/reminders - for external cron services. Requires the shared secret in the
// "X-Scheduler-Secret" header (or "Authorization: Bearer <secret>"); never in the URL, because
// URLs end up in logs.
exports.schedulerTrigger = asyncHandler(async (req, res) => {
  if (!env.scheduler.secret) {
    throw new ApiError(503, 'The external scheduler is disabled. Set SCHEDULER_SECRET to enable it.', { code: 'SCHEDULER_DISABLED' });
  }
  const header = req.get('x-scheduler-secret') || (req.get('authorization') || '').replace(/^Bearer\s+/i, '');
  if (!secretMatches(header)) throw new ApiError(401, 'Invalid scheduler secret.', { code: 'INVALID_SCHEDULER_SECRET' });

  const result = await runOnce('external');
  // Only counts are returned: no user data leaves through this endpoint.
  if (result.skipped === true) return res.json({ success: true, data: { busy: true } });
  if (result.error) throw new ApiError(500, 'The reminder run failed. Check the server logs.');
  const { configured, checked, due, sent, failed, skipped, waiting } = result;
  return res.json({ success: true, data: { configured, checked, due, sent, failed, skipped, waiting } });
});
