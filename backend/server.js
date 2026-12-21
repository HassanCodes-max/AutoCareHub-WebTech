const { env, validateEnv } = require('./config/env');
const { connectDB, disconnectDB } = require('./config/db');

async function start() {
  try {
    validateEnv();
  } catch (err) {
    console.error(`\n[config] ${err.message}\n`);
    process.exit(1);
  }

  try {
    await connectDB(env.mongoUri);
  } catch (err) {
    console.error(`\n[database] Could not connect to MongoDB: ${err.message}`);
    console.error('Check MONGO_URI in backend/.env and make sure MongoDB is running (or Atlas allows your IP).\n');
    process.exit(1);
  }

  const app = require('./app');
  require('./services/reminders/scheduler').startScheduler();
  const server = app.listen(env.port, () => {
    console.log(`AutoCare Hub API running on http://localhost:${env.port} (${env.nodeEnv})`);
  });

  const shutdown = async (signal) => {
    console.log(`\n${signal} received, shutting down...`);
    server.close(async () => {
      await disconnectDB();
      process.exit(0);
    });
  };
  process.on('SIGINT', () => shutdown('SIGINT'));
  process.on('SIGTERM', () => shutdown('SIGTERM'));
}

start();
