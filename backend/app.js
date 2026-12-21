const fs = require('fs');
const path = require('path');
const express = require('express');
const cors = require('cors');
const helmet = require('helmet');
const morgan = require('morgan');
const { env } = require('./config/env');
const { apiLimiter } = require('./middleware/rateLimiter');
const { notFound, errorHandler } = require('./middleware/errorHandler');
const ApiError = require('./utils/ApiError');

const app = express();

app.disable('x-powered-by');

// Behind a hosting proxy (Render, Railway, Nginx …) the real client IP is in X-Forwarded-For.
// Needed so rate limiting works per user instead of per proxy.
if (env.trustProxy) app.set('trust proxy', env.trustProxy);

app.use(
  helmet({
    contentSecurityPolicy: {
      useDefaults: true,
      directives: {
        'script-src': ["'self'"],
        'style-src': ["'self'", "'unsafe-inline'", 'https://fonts.googleapis.com'],
        'font-src': ["'self'", 'data:', 'https://fonts.gstatic.com'],
        // Uploaded images are served from 'self'; older records may use https links; blob: is the
        // local preview of a file the user just picked (created by the page itself, never remote).
        'img-src': ["'self'", 'data:', 'blob:', 'https:'],
        'frame-src': ['https://www.openstreetmap.org'],
        'connect-src': ["'self'"],
        // The hosting platform redirects to HTTPS; forcing upgrades would break plain-HTTP LAN testing.
        'upgrade-insecure-requests': null,
      },
    },
  })
);

app.use(
  cors((req, callback) => {
    const origin = req.get('origin');
    const sameOrigin = origin && origin === `${req.protocol}://${req.get('host')}`;
    // Requests without an Origin header (Postman, curl, server-to-server) and the app's own
    // origin (frontend served by this server) are always allowed.
    if (!origin || sameOrigin || env.clientUrls.includes(origin)) return callback(null, { origin: true });
    return callback(new ApiError(403, `Origin ${origin} is not allowed by CORS.`, { code: 'CORS_BLOCKED' }));
  })
);
app.use(express.json({ limit: '1mb' }));
if (env.nodeEnv === 'development') app.use(morgan('dev'));
if (env.isProduction) app.use(morgan('tiny'));

app.use('/api', apiLimiter);

app.get('/api/health', (req, res) => {
  res.json({ success: true, status: 'ok', service: 'AutoCare Hub API', time: new Date().toISOString() });
});

app.use('/api/auth', require('./routes/authRoutes'));
app.use('/api/profile', require('./routes/profileRoutes'));
app.use('/api/vehicles', require('./routes/vehicleRoutes'));
app.use('/api/maintenance', require('./routes/maintenanceRoutes'));
app.use('/api/expenses', require('./routes/expenseRoutes'));
app.use('/api/reminders', require('./routes/reminderRoutes'));
app.use('/api/dashboard', require('./routes/dashboardRoutes'));
app.use('/api/providers', require('./routes/providerRoutes'));
app.use('/api/ai', require('./routes/aiRoutes'));
app.use('/api/admin', require('./routes/adminRoutes'));
app.use('/api/files', require('./routes/fileRoutes'));
app.get('/api/branding', require('./controllers/brandingController').getBranding);
app.post('/api/scheduler/reminders', require('./controllers/emailController').schedulerTrigger);

// Single-service hosting: serve the built React app (frontend/dist) from the same server.
const clientDist = path.join(__dirname, '..', 'frontend', 'dist');
const clientIndex = path.join(clientDist, 'index.html');
if (env.serveClient && fs.existsSync(clientIndex)) {
  app.use(
    express.static(clientDist, {
      index: false,
      setHeaders(res, filePath) {
        // Vite file names contain a content hash, so they can be cached for a long time.
        if (filePath.includes(`${path.sep}assets${path.sep}`)) {
          res.setHeader('Cache-Control', 'public, max-age=31536000, immutable');
        }
      },
    })
  );
  // Every non-API GET returns index.html so React Router can handle the URL.
  app.get(/^\/(?!api(\/|$)).*/, (req, res) => {
    res.setHeader('Cache-Control', 'no-cache');
    res.sendFile(clientIndex);
  });
}

app.use(notFound);
app.use(errorHandler);

module.exports = app;
