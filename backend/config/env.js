const path = require('path');
require('dotenv').config({ path: path.join(__dirname, '..', '.env') });

function parseTrustProxy(value, isProduction) {
  if (value === undefined || value === '') return isProduction ? 1 : 0;
  if (value === 'true') return true;
  if (value === 'false') return 0;
  const n = Number(value);
  return Number.isNaN(n) ? value : n;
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
  ai: {
    provider: (process.env.AI_PROVIDER || 'gemini').trim().toLowerCase(),
    geminiApiKey: (process.env.GEMINI_API_KEY || '').trim(),
    geminiModel: (process.env.GEMINI_MODEL || 'gemini-2.5-flash').trim(),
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
