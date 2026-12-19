/* eslint-disable no-console */
/**
 * Demo mode without installing MongoDB: starts a temporary in-memory MongoDB,
 * seeds it with sample data and runs the API.  ALL DATA IS LOST WHEN IT STOPS.
 *
 *   npm run dev:memory
 *
 * Uses SEED_ADMIN_PASSWORD / SEED_USER_PASSWORD from .env when set; otherwise the
 * seed prints generated passwords in the terminal.
 */
const path = require('path');
const { runNode } = require('./runNode');
const { MongoMemoryServer } = require('mongodb-memory-server');

async function main() {
  console.log('Starting in-memory MongoDB (first run downloads a MongoDB binary, please wait)...');
  const mongo = await MongoMemoryServer.create();
  const uri = mongo.getUri('autocare_hub');
  process.env.MONGO_URI = uri;
  if (!process.env.JWT_SECRET) {
    process.env.JWT_SECRET = require('crypto').randomBytes(48).toString('hex');
  }

  await runNode(path.join(__dirname, '..', 'seed', 'seed.js'), [], {
    env: { ...process.env, MONGO_URI: uri, NODE_ENV: 'development' },
    inherit: true,
  });

  console.log('\nIn-memory database ready. Data will be discarded when this process stops.\n');
  require('../server');

  const stop = async () => {
    await mongo.stop();
    process.exit(0);
  };
  process.on('SIGINT', stop);
  process.on('SIGTERM', stop);
}

main().catch((err) => {
  console.error('dev:memory failed:', err.message);
  process.exit(1);
});
