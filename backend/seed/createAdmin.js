/* eslint-disable no-console */
/**
 * Creates the first administrator (works in any environment, no sample data).
 *
 *   npm run create-admin -- --name "Your Name" --email you@example.com --password "StrongPass123"
 *
 * Values can also come from ADMIN_NAME, ADMIN_EMAIL and ADMIN_PASSWORD in backend/.env.
 * If the email already belongs to a user, add --promote to give that user the admin role.
 */
const mongoose = require('mongoose');
const { env, validateEnv } = require('../config/env');
const User = require('../models/User');

function arg(name) {
  const index = process.argv.indexOf(`--${name}`);
  return index > -1 ? process.argv[index + 1] : undefined;
}

async function main() {
  validateEnv({ requireJwt: false });
  const name = arg('name') || process.env.ADMIN_NAME || 'Administrator';
  const email = (arg('email') || process.env.ADMIN_EMAIL || '').trim().toLowerCase();
  const password = arg('password') || process.env.ADMIN_PASSWORD || '';
  const promote = process.argv.includes('--promote');

  if (!email) throw new Error('Provide an email with --email or ADMIN_EMAIL.');

  await mongoose.connect(env.mongoUri);
  const existing = await User.findOne({ email });

  if (existing) {
    if (!promote) {
      throw new Error(`A user with ${email} already exists. Re-run with --promote to make this user an administrator.`);
    }
    existing.role = 'admin';
    existing.isActive = true;
    if (password) existing.password = password;
    await existing.save();
    console.log(`${email} is now an administrator.`);
  } else {
    if (password.length < 8 || !/[A-Za-z]/.test(password) || !/\d/.test(password)) {
      throw new Error('Provide a password of at least 8 characters with letters and numbers (--password or ADMIN_PASSWORD).');
    }
    await User.create({ name, email, password, role: 'admin' });
    console.log(`Administrator account created for ${email}.`);
  }
  await mongoose.disconnect();
}

main().catch(async (err) => {
  console.error(`create-admin failed: ${err.message}`);
  await mongoose.disconnect().catch(() => {});
  process.exit(1);
});
