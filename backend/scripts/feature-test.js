/* eslint-disable no-console */
/**
 * Tests for the enhancement features: image uploads (profile, vehicle, branding), phone
 * normalisation, notification preferences and server-side reminder emails.
 *
 * Runs against a throwaway in-memory MongoDB and a local fake SMTP server, so no real email is
 * ever sent and your database is never touched:   npm run test:features
 */
const net = require('net');
const { MongoMemoryServer } = require('mongodb-memory-server');

let passed = 0;
let failed = 0;
const failures = [];
function check(name, condition, info) {
  if (condition) {
    passed += 1;
    console.log(`  PASS  ${name}`);
  } else {
    failed += 1;
    failures.push(name);
    console.log(`  FAIL  ${name}${info !== undefined ? ` -> ${JSON.stringify(info).slice(0, 300)}` : ''}`);
  }
}

/** Minimal SMTP server that records messages. Rejects any recipient starting with "reject". */
function startSmtpSink() {
  const messages = [];
  const server = net.createServer((socket) => {
    let mode = 'cmd';
    let data = '';
    let current = { from: '', to: [] };
    let buffer = '';
    const reply = (line) => socket.write(`${line}\r\n`);
    reply('220 sink ESMTP');
    socket.on('data', (chunk) => {
      buffer += chunk.toString('utf8');
      let idx;
      while ((idx = buffer.indexOf('\r\n')) !== -1) {
        const line = buffer.slice(0, idx);
        buffer = buffer.slice(idx + 2);
        if (mode === 'data') {
          if (line === '.') {
            messages.push({ ...current, raw: data });
            current = { from: '', to: [] };
            data = '';
            mode = 'cmd';
            reply('250 2.0.0 queued as sink-' + messages.length);
          } else data += `${line.startsWith('..') ? line.slice(1) : line}\n`;
          continue;
        }
        if (mode === 'auth-user') {
          mode = 'auth-pass';
          reply('334 UGFzc3dvcmQ6');
          continue;
        }
        if (mode === 'auth-pass') {
          mode = 'cmd';
          reply('235 2.7.0 Authentication successful');
          continue;
        }
        const cmd = line.toUpperCase();
        if (cmd.startsWith('EHLO')) reply('250-sink\r\n250-AUTH PLAIN LOGIN\r\n250 8BITMIME');
        else if (cmd.startsWith('HELO')) reply('250 sink');
        else if (cmd.startsWith('AUTH PLAIN')) reply('235 2.7.0 Authentication successful');
        else if (cmd.startsWith('AUTH LOGIN')) {
          mode = 'auth-user';
          reply('334 VXNlcm5hbWU6');
        } else if (cmd.startsWith('MAIL FROM')) {
          current.from = line;
          reply('250 OK');
        } else if (cmd.startsWith('RCPT TO')) {
          if (/<reject/i.test(line)) reply('550 5.1.1 Mailbox does not exist');
          else {
            current.to.push(line.replace(/^RCPT TO:\s*/i, ''));
            reply('250 OK');
          }
        } else if (cmd === 'DATA') {
          mode = 'data';
          reply('354 End data with <CR><LF>.<CR><LF>');
        } else if (cmd === 'RSET') {
          current = { from: '', to: [] };
          reply('250 OK');
        } else if (cmd === 'QUIT') {
          reply('221 Bye');
          socket.end();
        } else reply('250 OK');
      }
    });
    socket.on('error', () => {});
  });
  return new Promise((resolve) => server.listen(0, '127.0.0.1', () => resolve({ server, messages, port: server.address().port })));
}

// 1x1 transparent PNG
const PNG = Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNkYPhfDwAChwGA60e6kgAAAABJRU5ErkJggg==', 'base64');
// Minimal JPEG header bytes (enough for the signature check)
const JPEG = Buffer.concat([Buffer.from([0xff, 0xd8, 0xff, 0xe0, 0x00, 0x10, 0x4a, 0x46, 0x49, 0x46, 0x00, 0x01]), Buffer.alloc(64, 1)]);

async function main() {
  const smtp = await startSmtpSink();
  const mongo = await MongoMemoryServer.create();
  const uri = mongo.getUri('autocare_features');

  Object.assign(process.env, {
    MONGO_URI: uri,
    JWT_SECRET: 'feature-test-secret-that-is-long-enough-123456',
    NODE_ENV: 'test',
    GEMINI_API_KEY: '',
    OPENAI_API_KEY: '',
    EMAIL_PROVIDER: 'smtp',
    EMAIL_FROM: 'reminders@autocare-hub.dev',
    EMAIL_FROM_NAME: 'AutoCare Hub',
    SMTP_HOST: '127.0.0.1',
    SMTP_PORT: String(smtp.port),
    SMTP_SECURE: 'false',
    SMTP_USER: 'sink-user',
    SMTP_PASS: 'sink-password-should-never-leak',
    SCHEDULER_SECRET: 'scheduler-secret-for-tests',
    REMINDER_SCHEDULER: 'off',
    REMINDER_SEND_HOUR: '0',
    APP_BASE_URL: 'https://autocare.example.app',
    UPLOAD_MAX_IMAGE_MB: '1',
  });

  const mongoose = require('mongoose');
  const { connectDB } = require('../config/db');
  await connectDB(uri);
  const app = require('../app');
  const User = require('../models/User');
  const Reminder = require('../models/Reminder');
  const { runReminderEmails, localNow, pickNotification } = require('../services/reminders/reminderNotifier');
  const { runOnce } = require('../services/reminders/scheduler');
  const { findImage } = require('../services/storage/imageStore');

  const server = app.listen(0);
  const root = `http://127.0.0.1:${server.address().port}`;
  const base = `${root}/api`;

  async function api(method, url, { token, body, headers } = {}) {
    const res = await fetch(base + url, {
      method,
      headers: { 'Content-Type': 'application/json', ...(token ? { Authorization: `Bearer ${token}` } : {}), ...headers },
      body: body ? JSON.stringify(body) : undefined,
    });
    let json = null;
    try {
      json = await res.json();
    } catch {
      json = null;
    }
    return { status: res.status, body: json };
  }

  async function uploadFile(method, url, token, buffer, { filename = 'photo.png', type = 'image/png', field = 'image' } = {}) {
    const form = new FormData();
    form.append(field, new Blob([buffer], { type }), filename);
    const res = await fetch(base + url, { method, headers: token ? { Authorization: `Bearer ${token}` } : {}, body: form });
    return { status: res.status, body: await res.json().catch(() => null) };
  }

  const day = (n) => new Date(Date.now() + n * 86400000).toISOString().slice(0, 10);
  const keyOf = (url) => String(url || '').split('/').pop();

  // ---------------------------------------------------------------------------------------
  console.log('\n[1] Phone numbers (Pakistan +92 default, E.164 storage)');
  let r = await api('POST', '/auth/register', { body: { name: 'Ayesha Khan', email: 'ayesha@autocare-hub.dev', password: 'Password123', phone: '03001234567' } });
  check('register with 03XXXXXXXXX -> stored as +923001234567', r.status === 201 && r.body.data.user.phone === '+923001234567', r.body);
  const ownerToken = r.body?.data?.token;

  r = await api('POST', '/auth/register', { body: { name: 'Bilal', email: 'b1@autocare-hub.dev', password: 'Password123', phone: '+92 300 123' } });
  check('too-short Pakistan number rejected -> 400', r.status === 400 && r.body.details?.[0]?.field === 'phone', r.body);
  r = await api('POST', '/auth/register', { body: { name: 'Bee', email: 'b2@autocare-hub.dev', password: 'Password123', phone: '300abc4567' } });
  check('letters in phone rejected -> 400', r.status === 400, r.body);
  r = await api('POST', '/auth/register', { body: { name: 'Bob Smith', email: 'bob@autocare-hub.dev', password: 'Password123', phone: '+44 7911 123456' } });
  check('international number accepted and normalised', r.status === 201 && r.body.data.user.phone === '+447911123456', r.body);
  const otherToken = r.body?.data?.token;
  r = await api('PUT', '/profile', { token: ownerToken, body: { phone: '+92 321 7654321' } });
  check('profile phone update normalised', r.status === 200 && r.body.data.user.phone === '+923217654321', r.body);

  // ---------------------------------------------------------------------------------------
  console.log('\n[2] Notification preferences');
  r = await api('GET', '/auth/me', { token: ownerToken });
  check('new users default to email reminders on, 3 days before, Asia/Karachi', r.body.data.user.notifications?.emailReminders === true && r.body.data.user.notifications.daysBefore === 3 && r.body.data.user.notifications.timezone === 'Asia/Karachi', r.body.data.user.notifications);
  r = await api('PUT', '/profile/notifications', { token: ownerToken, body: { timezone: 'Mars/Olympus' } });
  check('invalid timezone rejected -> 400', r.status === 400, r.body);
  r = await api('PUT', '/profile/notifications', { token: ownerToken, body: { daysBefore: 99 } });
  check('daysBefore out of range rejected -> 400', r.status === 400, r.body);
  r = await api('PUT', '/profile/notifications', { token: ownerToken, body: { daysBefore: 3, timezone: 'Asia/Karachi', emailReminders: true } });
  check('preferences saved', r.status === 200 && r.body.data.user.notifications.daysBefore === 3, r.body);

  // ---------------------------------------------------------------------------------------
  console.log('\n[3] Profile photo upload');
  r = await uploadFile('PUT', '/profile/avatar', null, PNG);
  check('upload without login -> 401', r.status === 401, r.body);
  r = await uploadFile('PUT', '/profile/avatar', ownerToken, Buffer.from('<svg xmlns="http://www.w3.org/2000/svg"><script>alert(1)</script></svg>'), { filename: 'x.svg', type: 'image/svg+xml' });
  check('SVG rejected -> 415', r.status === 415, r.body);
  r = await uploadFile('PUT', '/profile/avatar', ownerToken, Buffer.from('this is not an image at all, just text'), { filename: 'fake.png', type: 'image/png' });
  check('text file renamed to .png rejected (content checked) -> 415', r.status === 415, r.body);
  r = await uploadFile('PUT', '/profile/avatar', ownerToken, Buffer.concat([PNG, Buffer.alloc(1.2 * 1024 * 1024)]));
  check('file over the size limit -> 413', r.status === 413 && r.body.code === 'FILE_TOO_LARGE', r.body);
  r = await uploadFile('PUT', '/profile/avatar', ownerToken, PNG, { field: 'file' });
  check('wrong form field -> 400', r.status === 400, r.body);

  r = await uploadFile('PUT', '/profile/avatar', ownerToken, PNG);
  check('PNG profile photo uploaded', r.status === 200 && /^\/api\/files\/[a-f0-9]{32}$/.test(r.body.data.user.avatarUrl), r.body);
  check('storage key not exposed in user JSON', r.body?.data?.user && !('avatarFile' in r.body.data.user));
  const firstAvatar = r.body?.data?.user?.avatarUrl;
  let fileRes = await fetch(root + firstAvatar);
  const bytes = Buffer.from(await fileRes.arrayBuffer());
  check('uploaded photo served with correct type and bytes', fileRes.status === 200 && fileRes.headers.get('content-type') === 'image/png' && bytes.equals(PNG));
  check('served with nosniff and long cache', fileRes.headers.get('x-content-type-options') === 'nosniff' && /immutable/.test(fileRes.headers.get('cache-control') || ''));

  r = await uploadFile('PUT', '/profile/avatar', ownerToken, JPEG, { filename: 'p.jpg', type: 'image/jpeg' });
  check('replacing the photo returns a new URL', r.status === 200 && r.body.data.user.avatarUrl !== firstAvatar, r.body);
  await new Promise((res) => setTimeout(res, 200));
  check('old photo file deleted after replacement', !(await findImage(keyOf(firstAvatar))));
  const secondAvatar = r.body?.data?.user?.avatarUrl;
  r = await api('DELETE', '/profile/avatar', { token: ownerToken });
  await new Promise((res) => setTimeout(res, 200));
  check('remove photo clears avatarUrl and deletes file', r.status === 200 && r.body.data.user.avatarUrl === '' && !(await findImage(keyOf(secondAvatar))), r.body);
  fileRes = await fetch(`${base}/files/0123456789abcdef0123456789abcdef`);
  check('unknown file key -> 404', fileRes.status === 404);
  fileRes = await fetch(`${base}/files/..%2F..%2Fetc`);
  check('malformed file key -> 404', fileRes.status === 404);

  // ---------------------------------------------------------------------------------------
  console.log('\n[4] Vehicle photos and ownership');
  r = await api('POST', '/vehicles', {
    token: ownerToken,
    body: { make: 'Toyota', model: 'Corolla', year: 2020, registrationNumber: 'LEA-1234', vehicleType: 'Car', fuelType: 'Petrol', transmission: 'Automatic', currentMileage: 59700 },
  });
  const vehicleId = r.body?.data?._id;
  check('vehicle created', r.status === 201, r.body);
  r = await uploadFile('PUT', `/vehicles/${vehicleId}/image`, otherToken, PNG);
  check("another user cannot set this vehicle's photo -> 404", r.status === 404, r.body);
  r = await uploadFile('PUT', `/vehicles/${vehicleId}/image`, ownerToken, PNG);
  check('owner uploads vehicle photo', r.status === 200 && /^\/api\/files\//.test(r.body.data.imageUrl), r.body);
  const vehiclePhoto = r.body?.data?.imageUrl;
  r = await api('DELETE', `/vehicles/${vehicleId}/image`, { token: otherToken });
  check("another user cannot remove this vehicle's photo -> 404", r.status === 404, r.body);

  // ---------------------------------------------------------------------------------------
  console.log('\n[5] Branding (admin only)');
  r = await api('GET', '/branding');
  check('public branding endpoint (defaults)', r.status === 200 && r.body.data.logoUrl === '' && r.body.data.heroImageUrl === '', r.body);
  r = await uploadFile('PUT', '/admin/branding/logo', ownerToken, PNG);
  check('owner cannot change the site logo -> 403', r.status === 403, r.body);
  r = await api('DELETE', '/admin/branding/logo', { token: ownerToken });
  check('owner cannot reset the site logo -> 403', r.status === 403, r.body);

  await User.create({ name: 'Site Admin', email: 'admin@autocare-hub.dev', password: 'AdminPass123', role: 'admin' });
  r = await api('POST', '/auth/login', { body: { email: 'admin@autocare-hub.dev', password: 'AdminPass123' } });
  const adminToken = r.body?.data?.token;
  r = await uploadFile('PUT', '/admin/branding/unknown', adminToken, PNG);
  check('unknown branding asset -> 404', r.status === 404, r.body);
  r = await uploadFile('PUT', '/admin/branding/logo', adminToken, PNG);
  check('admin uploads logo', r.status === 200 && /^\/api\/files\//.test(r.body.data.logoUrl), r.body);
  const logoUrl = r.body?.data?.logoUrl;
  r = await uploadFile('PUT', '/admin/branding/hero', adminToken, JPEG, { filename: 'hero.jpg', type: 'image/jpeg' });
  check('admin uploads hero image', r.status === 200 && r.body.data.heroImageUrl && r.body.data.logoUrl === logoUrl, r.body);
  r = await api('GET', '/branding');
  check('public branding returns the new logo for every visitor', r.body.data.logoUrl === logoUrl, r.body);
  r = await api('DELETE', '/admin/branding/logo', { token: adminToken });
  await new Promise((res) => setTimeout(res, 200));
  check('logo reset to default and file deleted', r.status === 200 && r.body.data.logoUrl === '' && !(await findImage(keyOf(logoUrl))), r.body);

  // ---------------------------------------------------------------------------------------
  console.log('\n[6] Reminder emails (server-side, deduplicated)');
  const local = localNow(new Date('2026-12-21T20:30:00Z'), 'Asia/Karachi');
  check('timezone: 20:30 UTC is 01:30 next day in Karachi', local.day === '2026-12-22' && local.hour === 1, local);
  const pick = pickNotification({ dueDate: '2026-12-24T00:00:00.000Z', email: { sentKeys: [] } }, { today: '2026-12-22', daysBefore: 3 });
  check('advance notice picked 2 days before (daysBefore=3)', pick?.kind === 'advance' && pick.daysLeft === 2, pick);
  check('no advance notice when daysBefore=0', pickNotification({ dueDate: '2026-12-24T00:00:00.000Z' }, { today: '2026-12-22', daysBefore: 0 }) === null);
  check(
    'very old overdue reminder is not emailed',
    pickNotification({ dueDate: '2026-12-01T00:00:00.000Z' }, { today: '2026-12-22', daysBefore: 3 }) === null
  );

  const mk = (body) => api('POST', '/reminders', { token: ownerToken, body: { vehicle: vehicleId, ...body } });
  const dueToday = (await mk({ title: 'Oil change <script>alert(1)</script>', serviceType: 'Oil Change', dueDate: day(0), description: 'Use 5W-30' })).body.data;
  const dueIn2 = (await mk({ title: 'Brake inspection', dueDate: day(2) })).body.data;
  await mk({ title: 'Tyre rotation', dueDate: day(10) });
  await mk({ title: 'Battery check', dueMileage: 60000 }); // vehicle is at 59,700 km -> within 500 km
  const muted = (await mk({ title: 'Air filter', dueDate: day(0), emailEnabled: false })).body.data;
  check('reminder can be created with email turned off', muted?.emailEnabled === false, muted);
  const done = (await mk({ title: 'Wiper blades', dueDate: day(0) })).body.data;
  await api('PATCH', `/reminders/${done._id}/complete`, { token: ownerToken, body: { completed: true } });

  r = await api('POST', '/admin/email/run', { token: ownerToken });
  check('owners cannot trigger the email job -> 403', r.status === 403, r.body);
  r = await api('POST', '/admin/email/run', { token: adminToken });
  check('job sends 3 emails (due today, due in 2 days, within 500 km)', r.status === 200 && r.body.data.sent === 3 && r.body.data.failed === 0, r.body);
  check('3 messages reached the SMTP server', smtp.messages.length === 3, smtp.messages.length);
  const todayMail = smtp.messages.find((m) => /Due today/.test(m.raw));
  check('due-today email addressed to the owner', todayMail && todayMail.to.some((t) => t.includes('ayesha@autocare-hub.dev')), todayMail?.to);
  check('email names vehicle, links back to reminders, and says nothing was booked', todayMail && /Toyota Corolla/.test(todayMail.raw) && todayMail.raw.includes('https://autocare.example.app/reminders') && /no service has been booked/.test(todayMail.raw));
  const { reminderEmail } = require('../services/email/templates');
  const rendered = reminderEmail({ kind: 'due', firstName: '<b>Ayesha</b>', title: '<script>alert(1)</script>', vehicleName: 'Car', dueDay: day(0), daysLeft: 0, link: 'https://x.app/reminders', profileLink: 'https://x.app/profile' });
  check('user content is HTML-escaped in email HTML', rendered.html.includes('&lt;script&gt;') && !rendered.html.includes('<script>') && !rendered.html.includes('<b>Ayesha'));
  check('no email for completed or email-disabled reminders', !smtp.messages.some((m) => /Wiper blades|Air filter/.test(m.raw)));

  r = await api('POST', '/admin/email/run', { token: adminToken });
  check('second run sends nothing (duplicate prevention)', r.body.data.sent === 0 && smtp.messages.length === 3, r.body.data);
  let saved = await Reminder.findById(dueToday._id).lean();
  check('delivery recorded on the reminder', saved.email.lastStatus === 'sent' && saved.email.lastSentAt && saved.email.sentKeys.includes(`due:${day(0)}`), saved.email);
  r = await api('GET', '/reminders', { token: ownerToken });
  check('reminder list exposes email status to the owner', r.body.data.some((x) => x.email?.lastStatus === 'sent'), null);

  await api('PUT', `/reminders/${dueToday._id}`, { token: ownerToken, body: { dueDate: day(1) } });
  r = await api('POST', '/admin/email/run', { token: adminToken });
  check('rescheduled reminder gets a new advance email', r.body.data.sent === 1 && smtp.messages.length === 4 && /Upcoming/.test(smtp.messages[3].raw), r.body.data);

  // Concurrency: two overlapping runs must not double-send.
  await mk({ title: 'Coolant flush', dueDate: day(0) });
  const [a, b] = await Promise.all([runReminderEmails(), runReminderEmails()]);
  check('overlapping runs send the new reminder exactly once', a.sent + b.sent === 1 && smtp.messages.length === 5, { a: a.sent, b: b.sent });
  const [g1, g2] = await Promise.all([runOnce('t1'), runOnce('t2')]);
  check('scheduler guard rejects a second simultaneous run', g1.skipped === true || g2.skipped === true, { g1: g1.skipped, g2: g2.skipped });

  // Preferences are respected.
  await api('PUT', '/profile/notifications', { token: ownerToken, body: { emailReminders: false } });
  await mk({ title: 'Transmission service', dueDate: day(0) });
  r = await api('POST', '/admin/email/run', { token: adminToken });
  check('no emails after the user turns reminders off', r.body.data.sent === 0 && smtp.messages.length === 5, r.body.data);
  await api('PUT', '/profile/notifications', { token: ownerToken, body: { emailReminders: true } });

  // Reserved example addresses (seed data) are skipped, not attempted.
  const demo = await User.create({ name: 'Demo User', email: 'demo@example.com', password: 'Password123' });
  const demoLogin = await api('POST', '/auth/login', { body: { email: 'demo@example.com', password: 'Password123' } });
  const demoVehicle = (await api('POST', '/vehicles', { token: demoLogin.body.data.token, body: { make: 'Honda', model: 'City', year: 2019, registrationNumber: 'ICT-1', vehicleType: 'Car', fuelType: 'Petrol', transmission: 'Manual', currentMileage: 1000 } })).body.data;
  await api('POST', '/reminders', { token: demoLogin.body.data.token, body: { vehicle: demoVehicle._id, title: 'Demo service', dueDate: day(0) } });

  // A permanent provider rejection is recorded and not retried in a loop.
  const rejectUser = await User.create({ name: 'Reject Me', email: 'reject.me@autocare-hub.dev', password: 'Password123' });
  const rejectLogin = await api('POST', '/auth/login', { body: { email: 'reject.me@autocare-hub.dev', password: 'Password123' } });
  const rejectVehicle = (await api('POST', '/vehicles', { token: rejectLogin.body.data.token, body: { make: 'Suzuki', model: 'Alto', year: 2021, registrationNumber: 'ICT-2', vehicleType: 'Car', fuelType: 'Petrol', transmission: 'Manual', currentMileage: 1000 } })).body.data;
  const rejectReminder = (await api('POST', '/reminders', { token: rejectLogin.body.data.token, body: { vehicle: rejectVehicle._id, title: 'Engine check', dueDate: day(0) } })).body.data;

  r = await api('POST', '/admin/email/run', { token: adminToken });
  check('example.com address skipped (not sent)', r.body.data.skipped >= 1 && !smtp.messages.some((m) => m.to.some((t) => t.includes('example.com'))), r.body.data);
  check('provider failure counted', r.body.data.failed === 1, r.body.data);
  saved = await Reminder.findById(rejectReminder._id).lean();
  check('failure recorded with the provider error', saved.email.lastStatus === 'failed' && /550/.test(saved.email.lastError) && saved.email.sentKeys.length === 0, saved.email);
  check('permanent rejection (550) is not retried', saved.email.failures >= 5, saved.email.failures);
  r = await api('POST', '/admin/email/run', { token: adminToken });
  check('failed reminder is not retried on the next run', r.status === 200 && r.body.data.failed === 0, r.body);

  // A temporary failure is retried after a back-off and then succeeds.
  await Reminder.updateOne({ _id: rejectReminder._id }, { $set: { 'email.failures': 1, 'email.lockUntil': new Date(Date.now() - 1000) } });
  await User.updateOne({ _id: rejectUser._id }, { $set: { email: 'fixed.address@autocare-hub.dev' } });
  r = await api('POST', '/admin/email/run', { token: adminToken });
  saved = await Reminder.findById(rejectReminder._id).lean();
  check('retry after back-off succeeds and resets the failure count', r.body.data.sent === 1 && saved.email.lastStatus === 'sent' && saved.email.failures === 0, saved.email);
  void demo;
  void rejectUser;
  void dueIn2;

  // ---------------------------------------------------------------------------------------
  console.log('\n[7] Scheduler endpoint and admin email tools');
  r = await api('POST', '/scheduler/reminders');
  check('scheduler endpoint without secret -> 401', r.status === 401, r.body);
  r = await api('POST', '/scheduler/reminders', { headers: { 'X-Scheduler-Secret': 'wrong' } });
  check('scheduler endpoint with wrong secret -> 401', r.status === 401, r.body);
  r = await api('POST', '/scheduler/reminders?secret=scheduler-secret-for-tests');
  check('secret in the URL is not accepted -> 401', r.status === 401, r.body);
  r = await api('POST', '/scheduler/reminders', { headers: { 'X-Scheduler-Secret': 'scheduler-secret-for-tests' } });
  check('scheduler endpoint with secret runs and returns counts only', r.status === 200 && typeof r.body.data.checked === 'number' && !JSON.stringify(r.body).includes('@'), r.body);
  r = await api('POST', '/scheduler/reminders', { headers: { Authorization: 'Bearer scheduler-secret-for-tests' } });
  check('scheduler endpoint accepts Bearer secret', r.status === 200, r.body);

  r = await api('GET', '/admin/email/status', { token: adminToken });
  check('email status: configured smtp', r.status === 200 && r.body.data.email.configured && r.body.data.email.provider === 'smtp', r.body);
  check('email status never contains the SMTP password', !JSON.stringify(r.body).includes('sink-password-should-never-leak'));
  r = await api('GET', '/admin/email/status', { token: ownerToken });
  check('owners cannot read email status -> 403', r.status === 403, r.body);
  const before = smtp.messages.length;
  r = await api('POST', '/admin/email/test', { token: adminToken });
  check('admin test email sent to the admin only', r.status === 200 && smtp.messages.length === before + 1 && smtp.messages[before].to.some((t) => t.includes('admin@autocare-hub.dev')), r.body);
  r = await api('POST', '/admin/email/test', { token: ownerToken });
  check('owners cannot send test emails -> 403', r.status === 403, r.body);

  // ---------------------------------------------------------------------------------------
  console.log('\n[8] Clean-up on delete');
  r = await api('DELETE', `/vehicles/${vehicleId}`, { token: ownerToken });
  await new Promise((res) => setTimeout(res, 200));
  check('deleting a vehicle deletes its photo file', r.status === 200 && !(await findImage(keyOf(vehiclePhoto))), r.body);

  server.close();
  smtp.server.close();
  await mongoose.disconnect();
  await mongo.stop();

  console.log(`\n${passed} passed, ${failed} failed`);
  if (failed) {
    console.log('Failed checks:\n - ' + failures.join('\n - '));
    process.exit(1);
  }
  process.exit(0);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
