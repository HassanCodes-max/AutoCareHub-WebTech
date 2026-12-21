const { env } = require('../../config/env');
const { runReminderEmails } = require('./reminderNotifier');

/**
 * Runs the reminder email job on the server, independent of any browser.
 *
 * Two triggers share one guarded runner:
 *  1. An in-process timer (every REMINDER_INTERVAL_MINUTES) while the server is running.
 *  2. POST /api/scheduler/reminders, called by an external cron service. This is required on
 *     hosts that put the server to sleep when idle (for example Render's free plan); the call
 *     also wakes the server up.
 * Duplicate sends are prevented inside the job itself, so overlapping triggers are safe.
 */

const state = { running: false, lastRun: null, lastTrigger: null, timer: null };

async function runOnce(trigger = 'manual') {
  if (state.running) return { skipped: true, message: 'A reminder run is already in progress.' };
  state.running = true;
  try {
    const result = await runReminderEmails();
    state.lastRun = { ...result, trigger };
    if (result.sent || result.failed) {
      console.log(`[reminders] ${trigger} run: ${result.sent} sent, ${result.failed} failed, ${result.skipped} skipped.`);
    }
    return state.lastRun;
  } catch (err) {
    state.lastRun = { trigger, error: err.message, startedAt: new Date().toISOString() };
    console.error(`[reminders] Run failed: ${err.message}`);
    return state.lastRun;
  } finally {
    state.running = false;
  }
}

function startScheduler() {
  if (!env.scheduler.enabled || state.timer) return;
  const everyMs = env.scheduler.intervalMinutes * 60 * 1000;
  // First run shortly after start-up (lets the database connection settle), then on an interval.
  setTimeout(() => runOnce('timer'), 30 * 1000).unref();
  state.timer = setInterval(() => runOnce('timer'), everyMs);
  state.timer.unref();
  console.log(`[reminders] Email scheduler running every ${env.scheduler.intervalMinutes} min.`);
}

function stopScheduler() {
  if (state.timer) clearInterval(state.timer);
  state.timer = null;
}

function getSchedulerStatus() {
  return {
    inProcessEnabled: env.scheduler.enabled,
    intervalMinutes: env.scheduler.intervalMinutes,
    sendHour: env.scheduler.sendHour,
    defaultTimezone: env.scheduler.defaultTimezone,
    externalTriggerEnabled: Boolean(env.scheduler.secret),
    running: state.running,
    lastRun: state.lastRun,
  };
}

module.exports = { runOnce, startScheduler, stopScheduler, getSchedulerStatus };
