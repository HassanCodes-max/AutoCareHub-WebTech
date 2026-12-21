const path = require('path');
require('dotenv').config({ path: path.join(__dirname, '..', '.env') });

function parseTrustProxy(value, isProduction) {
  if (value === undefined || value === '') return isProduction ? 1 : 0;
  if (value === 'true') return true;
  if (value === 'false') return 0;
  const n = Number(value);
  return Number.isNaN(n) ? value : n;
}

function parseHour(value, fallback) {
  if (value === undefined || String(value).trim() === '') return fallback;
  const n = Number(value);
  return Number.isInteger(n) && n >= 0 && n <= 23 ? n : fallback;
}

const env = {
  nodeEnv: process.env.NODE_ENV || 'development',
  isProduction: process.env.NODE_ENV === 'production',
  port: Number(process.env.PORT) || 5000,
  mongoUri: process.env.MONGO_URI,
  jwtSecret: process.env.JWT_SECRET,
  jwtExpiresIn: process.env.JWT_EXPIRES_IN || '7d',
  clientUrls: [process.env.CLIENT_URL || 'http://localhost:5173', process.env.RENDER_EXTERNAL_URL || '']
    .join(',')
    .split(',')
    .map((url) => url.trim().replace(/\/+$/, ''))
    .filter(Boolean),
  // Number of proxies in front of the app (1 on Render/Railway). Defaults to 1 in production.
  trustProxy: parseTrustProxy(process.env.TRUST_PROXY, process.env.NODE_ENV === 'production'),
  // Serve frontend/dist from Express when it has been built (set SERVE_CLIENT=false to disable).
  serveClient: process.env.SERVE_CLIENT !== 'false',
  // Public address of the website, used for links inside emails.
  appBaseUrl: (process.env.APP_BASE_URL || process.env.RENDER_EXTERNAL_URL || process.env.CLIENT_URL || 'http://localhost:5173')
    .split(',')[0]
    .trim()
    .replace(/\/+$/, ''),
  uploads: {
    maxImageMb: Number(process.env.UPLOAD_MAX_IMAGE_MB) || 5,
  },
  email: {
    // "brevo", "smtp", "resend", "log" (development only: prints instead of sending) or "" (disabled)
    provider: (process.env.EMAIL_PROVIDER || '').trim().toLowerCase(),
    from: (process.env.EMAIL_FROM || '').trim(),
    fromName: (process.env.EMAIL_FROM_NAME || 'AutoCare Hub').trim(),
    replyTo: (process.env.EMAIL_REPLY_TO || '').trim(),
    brevoApiKey: (process.env.BREVO_API_KEY || '').trim(),
    resendApiKey: (process.env.RESEND_API_KEY || '').trim(),
    timeoutMs: Number(process.env.EMAIL_TIMEOUT_MS) || 20000,
    smtp: {
      host: (process.env.SMTP_HOST || '').trim(),
      port: Number(process.env.SMTP_PORT) || 587,
      secure: process.env.SMTP_SECURE === 'true',
      user: (process.env.SMTP_USER || '').trim(),
      pass: process.env.SMTP_PASS || '',
    },
  },
  scheduler: {
    // In-process reminder scan; disable with REMINDER_SCHEDULER=off.
    enabled: (process.env.REMINDER_SCHEDULER || 'on').trim().toLowerCase() !== 'off',
    intervalMinutes: Math.max(1, Number(process.env.REMINDER_INTERVAL_MINUTES) || 15),
    // Emails are only sent from this local hour onwards (user's timezone), so nobody gets one at 3 a.m.
    sendHour: parseHour(process.env.REMINDER_SEND_HOUR, 8),
    // Shared secret for POST /api/scheduler/reminders (external cron services).
    secret: (process.env.SCHEDULER_SECRET || '').trim(),
    defaultTimezone: (process.env.DEFAULT_TIMEZONE || 'Asia/Karachi').trim(),
  },
  ai: {
    provider: (process.env.AI_PROVIDER || 'gemini').trim().toLowerCase(),
    geminiApiKey: (process.env.GEMINI_API_KEY || '').trim(),
    geminiModel: (process.env.GEMINI_MODEL || 'gemini-3.8-flash').trim(),
    openaiApiKey: (process.env.OPENAI_API_KEY || '').trim(),
    openaiModel: (process.env.OPENAI_MODEL || 'gpt-4o-mini').trim(),
    timeoutMs: Number(process.env.AI_TIMEOUT_MS) || 30000,
  },
};

// Scripts that never sign tokens (seed, create-admin) call validateEnv({ requireJwt: false }).
function validateEnv({ requireJwt = true } = {}) {
  const missing = [];
  if (!env.mongoUri) missing.push('MONGO_URI');
  if (requireJwt && !env.jwtSecret) missing.push('JWT_SECRET');
  if (missing.length) {
    throw new Error(
      `Missing required environment variables: ${missing.join(', ')}. ` +
        'Copy backend/.env.example to backend/.env and fill in the values.'
    );
  }
  if (env.jwtSecret && env.jwtSecret.length < 32) {
    const msg = 'JWT_SECRET should be at least 32 characters long.';
    if (env.isProduction) throw new Error(msg);
    console.warn(`[warning] ${msg}`);
  }
}

module.exports = { env, validateEnv };
