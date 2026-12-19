/* eslint-disable no-console */
/**
 * End-to-end API test against a throwaway in-memory MongoDB.
 * It does not touch your real database:   npm run test:smoke
 */
const { runNode } = require('./runNode');
const path = require('path');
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

async function main() {
  const mongo = await MongoMemoryServer.create();
  const uri = mongo.getUri('autocare_test');

  process.env.MONGO_URI = uri;
  process.env.JWT_SECRET = 'smoke-test-secret-that-is-long-enough-1234567890';
  process.env.NODE_ENV = 'test';
  process.env.GEMINI_API_KEY = '';
  process.env.OPENAI_API_KEY = '';
  process.env.AI_PROVIDER = 'gemini';

  const mongoose = require('mongoose');
  const { connectDB } = require('../config/db');
  await connectDB(uri);
  const app = require('../app');
  const User = require('../models/User');
  const Expense = require('../models/Expense');
  const Reminder = require('../models/Reminder');

  const server = app.listen(0);
  const base = `http://127.0.0.1:${server.address().port}/api`;

  async function api(method, url, { token, body } = {}) {
    const res = await fetch(base + url, {
      method,
      headers: { 'Content-Type': 'application/json', ...(token ? { Authorization: `Bearer ${token}` } : {}) },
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

  const today = new Date().toISOString().slice(0, 10);
  const plusDays = (n) => new Date(Date.now() + n * 86400000).toISOString().slice(0, 10);

  console.log('\n[1] Authentication & profile');
  let r = await api('GET', '/health');
  check('health endpoint', r.status === 200, r);

  r = await api('POST', '/auth/register', { body: { name: 'Test Owner', email: 'owner@test.dev', password: 'Password123' } });
  check('register owner -> 201', r.status === 201 && r.body.data.token, r);
  let ownerToken = r.body?.data?.token;
  check('register never returns password', r.body?.data?.user && !('password' in r.body.data.user));

  r = await api('POST', '/auth/register', { body: { name: 'Hacker', email: 'h@test.dev', password: 'Password123', role: 'admin' } });
  check('public registration cannot create admin', r.status === 201 && r.body.data.user.role === 'owner', r);

  r = await api('POST', '/auth/register', { body: { name: 'Dup', email: 'owner@test.dev', password: 'Password123' } });
  check('duplicate email -> 409', r.status === 409, r);

  r = await api('POST', '/auth/register', { body: { name: 'Weak', email: 'weak@test.dev', password: 'short' } });
  check('weak password -> 400 validation', r.status === 400, r);

  const stored = await User.findOne({ email: 'owner@test.dev' }).select('+password');
  check('password stored as bcrypt hash', stored.password !== 'Password123' && /^\$2[aby]\$/.test(stored.password));

  r = await api('POST', '/auth/login', { body: { email: 'owner@test.dev', password: 'wrong-pass1' } });
  check('wrong password -> 401', r.status === 401, r);
  r = await api('POST', '/auth/login', { body: { email: 'OWNER@test.dev', password: 'Password123' } });
  check('login (case-insensitive email) -> 200', r.status === 200 && r.body.data.token, r);
  ownerToken = r.body.data.token;

  r = await api('GET', '/auth/me');
  check('protected route without token -> 401', r.status === 401, r);
  r = await api('GET', '/auth/me', { token: 'not-a-real-token' });
  check('protected route with bad token -> 401', r.status === 401, r);
  r = await api('GET', '/auth/me', { token: ownerToken });
  check('GET /auth/me with token', r.status === 200 && r.body.data.user.email === 'owner@test.dev', r);

  r = await api('PUT', '/profile', { token: ownerToken, body: { name: 'Test Owner Updated', city: 'Islamabad' } });
  check('update profile', r.status === 200 && r.body.data.user.city === 'Islamabad', r);

  console.log('\n[2] Vehicles');
  r = await api('POST', '/vehicles', {
    token: ownerToken,
    body: { make: 'Toyota', model: 'Corolla', year: 2018, registrationNumber: 'abc-123', vehicleType: 'Car', fuelType: 'Petrol', transmission: 'Automatic', currentMileage: 50000 },
  });
  check('create vehicle -> 201', r.status === 201, r);
  const vehicleId = r.body?.data?._id;
  check('registration number uppercased', r.body?.data?.registrationNumber === 'ABC-123');

  r = await api('POST', '/vehicles', {
    token: ownerToken,
    body: { make: 'Toyota', model: 'Corolla', year: 2018, registrationNumber: 'ABC-123', vehicleType: 'Car', fuelType: 'Petrol', transmission: 'Automatic', currentMileage: 1 },
  });
  check('duplicate registration for same owner -> 409', r.status === 409, r);

  r = await api('POST', '/vehicles', { token: ownerToken, body: { make: 'X' } });
  check('invalid vehicle -> 400', r.status === 400, r);

  r = await api('POST', '/vehicles', {
    token: ownerToken,
    body: { make: 'Honda', model: 'City', year: 2020, registrationNumber: 'XYZ-9', vehicleType: 'Car', fuelType: 'Petrol', transmission: 'Manual', currentMileage: 20000 },
  });
  const vehicle2Id = r.body?.data?._id;

  r = await api('PUT', `/vehicles/${vehicleId}`, { token: ownerToken, body: { color: 'White' } });
  check('update vehicle', r.status === 200 && r.body.data.color === 'White', r);

  r = await api('GET', '/vehicles', { token: ownerToken });
  check('list vehicles with stats', r.status === 200 && r.body.data.length === 2 && r.body.data[0].stats, r);

  // A second owner must not see the first owner's data.
  r = await api('POST', '/auth/register', { body: { name: 'Other Owner', email: 'other@test.dev', password: 'Password123' } });
  const otherToken = r.body.data.token;
  r = await api('GET', `/vehicles/${vehicleId}`, { token: otherToken });
  check("other user cannot read someone else's vehicle -> 404", r.status === 404, r);
  r = await api('DELETE', `/vehicles/${vehicleId}`, { token: otherToken });
  check("other user cannot delete someone else's vehicle -> 404", r.status === 404, r);
  r = await api('POST', '/maintenance', {
    token: otherToken,
    body: { vehicle: vehicleId, serviceType: 'Oil Change', serviceDate: today },
  });
  check("other user cannot add records to someone else's vehicle -> 404", r.status === 404, r);

  console.log('\n[3] Maintenance records (+ expense / reminder / mileage integration)');
  r = await api('POST', '/reminders', {
    token: ownerToken,
    body: { vehicle: vehicleId, title: 'Old oil change reminder', serviceType: 'Oil Change', dueDate: plusDays(3) },
  });
  const oldReminderId = r.body?.data?._id;
  check('manual reminder created with status due_soon', r.status === 201 && r.body.data.status === 'due_soon', r);

  r = await api('POST', '/maintenance', {
    token: ownerToken,
    body: {
      vehicle: vehicleId,
      serviceType: 'Oil Change',
      serviceDate: today,
      mileageAtService: 52000,
      laborCost: 1000,
      partsCost: 6000,
      partsReplaced: 'Oil filter, Engine oil',
      workshopName: 'Test Workshop',
      nextServiceDate: plusDays(90),
      nextServiceMileage: 57000,
    },
  });
  check('create maintenance record -> 201', r.status === 201, r);
  const recordId = r.body?.data?._id;
  check('total cost computed server-side', r.body?.data?.totalCost === 7000, r.body?.data);
  check('parts list parsed', r.body?.data?.partsReplaced?.length === 2);

  let linked = await Expense.findOne({ maintenanceRecord: recordId });
  check('linked maintenance expense created', linked && linked.amount === 7000 && linked.category === 'Maintenance');
  const autoReminder = await Reminder.findOne({ maintenanceRecord: recordId });
  check('next-service reminder created automatically', autoReminder && autoReminder.dueMileage === 57000);
  const oldReminder = await Reminder.findById(oldReminderId);
  check('earlier pending oil-change reminder auto-completed', oldReminder.isCompleted === true);

  r = await api('GET', `/vehicles/${vehicleId}`, { token: ownerToken });
  check('vehicle mileage advanced to service mileage', r.body.data.vehicle.currentMileage === 52000, r.body.data.vehicle);
  check('vehicle detail includes maintenance history', r.body.data.recentRecords.length === 1);

  r = await api('PUT', `/maintenance/${recordId}`, { token: ownerToken, body: { laborCost: 2000 } });
  check('update maintenance record', r.status === 200 && r.body.data.totalCost === 8000, r);
  linked = await Expense.findOne({ maintenanceRecord: recordId });
  check('linked expense updated (no duplicate)', linked.amount === 8000 && (await Expense.countDocuments({ maintenanceRecord: recordId })) === 1);

  r = await api('PUT', `/expenses/${linked._id}`, { token: ownerToken, body: { amount: 1 } });
  check('linked expense cannot be edited directly -> 400', r.status === 400 && r.body.code === 'LINKED_EXPENSE', r);

  r = await api('GET', `/maintenance?vehicle=${vehicleId}&serviceType=Oil%20Change`, { token: ownerToken });
  check('filter maintenance records', r.status === 200 && r.body.data.length === 1, r);
  r = await api('GET', '/maintenance?q=Test%20Work', { token: ownerToken });
  check('search maintenance records', r.status === 200 && r.body.data.length === 1, r);
  r = await api('GET', '/maintenance', { token: otherToken });
  check('other user sees no maintenance records', r.status === 200 && r.body.data.length === 0, r);

  console.log('\n[4] Expenses & reports');
  r = await api('POST', '/expenses', { token: ownerToken, body: { vehicle: vehicleId, category: 'Fuel', amount: 5000, date: today, description: 'Fuel' } });
  check('create expense', r.status === 201, r);
  const expenseId = r.body?.data?._id;
  r = await api('POST', '/expenses', { token: ownerToken, body: { vehicle: vehicle2Id, category: 'Insurance', amount: 30000, date: today } });
  r = await api('POST', '/expenses', { token: ownerToken, body: { vehicle: vehicleId, category: 'Fuel', amount: -5, date: today } });
  check('negative amount -> 400', r.status === 400, r);
  r = await api('PUT', `/expenses/${expenseId}`, { token: ownerToken, body: { amount: 6000 } });
  check('update expense', r.status === 200 && r.body.data.amount === 6000, r);

  r = await api('GET', '/expenses?category=Fuel', { token: ownerToken });
  check('filter expenses by category', r.status === 200 && r.body.data.length === 1, r);
  r = await api('GET', `/expenses?from=${today}&to=${today}`, { token: ownerToken });
  check('filter expenses by date range', r.status === 200 && r.body.data.length === 3, r);

  r = await api('GET', '/expenses/summary', { token: ownerToken });
  const summary = r.body?.data;
  check('summary total = 8000 + 6000 + 30000 (no double counting)', summary?.total === 44000, summary?.total);
  check('summary highest category = Insurance', summary?.highestCategory?.category === 'Insurance', summary?.highestCategory);
  check('summary has 12 monthly buckets', summary?.monthly?.length === 12);
  check('summary compares vehicles', summary?.byVehicle?.length === 2, summary?.byVehicle);

  r = await api('DELETE', `/expenses/${expenseId}`, { token: ownerToken });
  check('delete expense', r.status === 200, r);

  console.log('\n[5] Reminders & dashboard');
  r = await api('POST', '/reminders', { token: ownerToken, body: { vehicle: vehicleId, title: 'No due values' } });
  check('reminder without date or mileage -> 400', r.status === 400, r);
  r = await api('POST', '/reminders', {
    token: ownerToken,
    body: { vehicle: vehicleId, title: 'Overdue by mileage', dueMileage: 51000 },
  });
  check('mileage-based reminder already reached -> overdue', r.status === 201 && r.body.data.status === 'overdue', r);
  const overdueId = r.body?.data?._id;
  r = await api('POST', '/reminders', {
    token: ownerToken,
    body: { vehicle: vehicleId, title: 'Far future', dueDate: plusDays(200) },
  });
  check('date-based reminder in 200 days -> upcoming', r.status === 201 && r.body.data.status === 'upcoming', r);
  const futureId = r.body?.data?._id;
  r = await api('PUT', `/reminders/${futureId}`, { token: ownerToken, body: { dueDate: plusDays(5) } });
  check('edit reminder -> due_soon', r.status === 200 && r.body.data.status === 'due_soon', r);
  r = await api('PATCH', `/reminders/${overdueId}/complete`, { token: ownerToken, body: { completed: true } });
  check('mark reminder completed', r.status === 200 && r.body.data.status === 'completed', r);
  r = await api('GET', '/reminders?status=completed', { token: ownerToken });
  check('filter reminders by status', r.status === 200 && r.body.data.every((x) => x.status === 'completed'), r);
  r = await api('DELETE', `/reminders/${futureId}`, { token: ownerToken });
  check('delete reminder', r.status === 200, r);

  r = await api('GET', '/dashboard', { token: ownerToken });
  check(
    'dashboard stats from real data',
    r.status === 200 && r.body.data.stats.totalVehicles === 2 && r.body.data.stats.totalRecords === 1 && r.body.data.stats.totalExpenses === 38000,
    r.body?.data?.stats
  );
  check('dashboard includes upcoming reminders', r.body.data.upcomingReminders.length >= 1);
  check('dashboard has 6-month expense overview', r.body.data.expenseOverview.length === 6);

  console.log('\n[6] Admin & service providers');
  const adminUser = await User.create({ name: 'Admin', email: 'admin@test.dev', password: 'AdminPass123', role: 'admin' });
  r = await api('POST', '/auth/login', { body: { email: 'admin@test.dev', password: 'AdminPass123' } });
  const adminToken = r.body.data.token;

  r = await api('GET', '/admin/stats', { token: ownerToken });
  check('owner cannot access admin stats -> 403', r.status === 403, r);
  r = await api('POST', '/admin/providers', { token: ownerToken, body: { name: 'X' } });
  check('owner cannot create provider -> 403', r.status === 403, r);

  r = await api('GET', '/admin/stats', { token: adminToken });
  check('admin stats', r.status === 200 && r.body.data.totals.users === 3 && r.body.data.totals.vehicles === 2, r.body?.data?.totals);

  r = await api('POST', '/admin/providers', {
    token: adminToken,
    body: {
      name: 'Test Garage',
      categories: ['General Mechanic'],
      services: ['Oil change'],
      address: 'Street 1',
      city: 'Islamabad',
      operatingHours: [{ days: 'Mon - Sat', hours: '9 - 5' }],
      location: { lat: 33.7, lng: 73.0 },
    },
  });
  check('admin creates provider', r.status === 201, r);
  const providerId = r.body?.data?._id;

  r = await api('GET', '/providers?q=garage');
  check('public directory lists new provider (no auth needed)', r.status === 200 && r.body.data.some((p) => p._id === providerId), r);
  r = await api('GET', '/providers?category=General%20Mechanic');
  check('filter providers by category', r.status === 200 && r.body.data.length === 1, r);

  r = await api('POST', `/providers/${providerId}/reviews`, { token: ownerToken, body: { rating: 4, comment: 'Good' } });
  check('owner reviews provider', r.status === 201 && r.body.data.averageRating === 4, r);
  r = await api('POST', `/providers/${providerId}/reviews`, { token: ownerToken, body: { rating: 2 } });
  check('second review by same user updates it', r.status === 200 && r.body.data.reviewCount === 1 && r.body.data.averageRating === 2, r);

  r = await api('PUT', `/admin/providers/${providerId}`, { token: adminToken, body: { isActive: false } });
  check('admin deactivates provider listing', r.status === 200 && r.body.data.isActive === false, r);
  r = await api('GET', `/providers/${providerId}`);
  check('inactive provider hidden from public directory', r.status === 404, r);
  r = await api('DELETE', `/admin/providers/${providerId}`, { token: adminToken });
  check('admin deletes provider', r.status === 200, r);

  r = await api('GET', '/admin/users?q=other', { token: adminToken });
  check('admin searches users', r.status === 200 && r.body.data.length === 1, r);
  const otherId = r.body.data[0]._id;
  r = await api('GET', `/admin/users/${otherId}`, { token: adminToken });
  check('admin views user details', r.status === 200 && r.body.data.user.email === 'other@test.dev', r);
  r = await api('PATCH', `/admin/users/${adminUser._id}/status`, { token: adminToken, body: { isActive: false } });
  check('admin cannot deactivate self -> 400', r.status === 400, r);
  r = await api('PATCH', `/admin/users/${otherId}/status`, { token: adminToken, body: { isActive: false } });
  check('admin deactivates user', r.status === 200 && r.body.data.isActive === false, r);
  r = await api('GET', '/auth/me', { token: otherToken });
  check('deactivated user token rejected', r.status === 401 || r.status === 403, r);
  r = await api('POST', '/auth/login', { body: { email: 'other@test.dev', password: 'Password123' } });
  check('deactivated user cannot log in -> 403', r.status === 403, r);

  r = await api('GET', '/admin/vehicles', { token: adminToken });
  check('admin platform vehicle overview', r.status === 200 && r.body.meta.summary.count === 2, r.body?.meta);
  r = await api('GET', '/admin/activity', { token: adminToken });
  check('admin activity log records actions', r.status === 200 && r.body.meta.total > 5 && r.body.meta.dailyActivity.length === 14, r.body?.meta);

  console.log('\n[7] AI assistant (not configured)');
  r = await api('GET', '/ai/status', { token: ownerToken });
  check('AI status reports not configured', r.status === 200 && r.body.data.configured === false && r.body.data.disclaimer, r);
  r = await api('POST', '/ai/chat', { token: ownerToken, body: { message: 'When should I change oil?', vehicleId } });
  check('AI chat without key -> 503 AI_NOT_CONFIGURED', r.status === 503 && r.body.code === 'AI_NOT_CONFIGURED', r);
  r = await api('POST', '/ai/chat', { token: otherToken, body: { message: 'hi', vehicleId } });
  check('AI chat rejects deactivated user', r.status === 401 || r.status === 403, r);
  r = await api('POST', '/ai/chat', { token: ownerToken, body: { message: '' } });
  check('AI chat empty message -> 400', r.status === 400, r);
  const { buildUserContext } = require('../services/ai/contextBuilder');
  const ownerDoc = await User.findOne({ email: 'owner@test.dev' });
  const Vehicle = require('../models/Vehicle');
  const ctx = await buildUserContext(ownerDoc, (await Vehicle.findById(vehicleId)).toObject());
  check('AI context contains real vehicle & service data', ctx.includes('ABC-123') && ctx.includes('Oil Change') && ctx.includes('52,000 km'), ctx);

  console.log('\n[8] Cascades, password change & logout');
  r = await api('DELETE', `/maintenance/${recordId}`, { token: ownerToken });
  check('delete maintenance record', r.status === 200, r);
  check('linked expense removed with record', (await Expense.countDocuments({ maintenanceRecord: recordId })) === 0);
  check('pending linked reminder removed with record', (await Reminder.countDocuments({ maintenanceRecord: recordId })) === 0);

  r = await api('DELETE', `/vehicles/${vehicle2Id}`, { token: ownerToken });
  check('delete vehicle', r.status === 200, r);
  check('vehicle expenses cascade-deleted', (await Expense.countDocuments({ vehicle: vehicle2Id })) === 0);

  r = await api('PUT', '/profile/password', { token: ownerToken, body: { currentPassword: 'wrong-pass1', newPassword: 'NewPassword456' } });
  check('change password with wrong current -> 400', r.status === 400, r);
  r = await api('PUT', '/profile/password', { token: ownerToken, body: { currentPassword: 'Password123', newPassword: 'NewPassword456' } });
  check('change password', r.status === 200 && r.body.data.token, r);
  const oldToken = ownerToken;
  ownerToken = r.body.data.token;
  r = await api('GET', '/auth/me', { token: oldToken });
  check('old token revoked after password change', r.status === 401, r);
  r = await api('POST', '/auth/login', { body: { email: 'owner@test.dev', password: 'NewPassword456' } });
  check('login with new password', r.status === 200, r);
  ownerToken = r.body.data.token;

  r = await api('POST', '/auth/logout', { token: ownerToken });
  check('logout', r.status === 200, r);
  r = await api('GET', '/auth/me', { token: ownerToken });
  check('token rejected after logout', r.status === 401, r);

  r = await api('GET', '/does-not-exist');
  check('unknown route -> 404 JSON', r.status === 404 && r.body.success === false, r);
  r = await api('GET', '/vehicles/not-an-id', { token: adminToken });
  check('invalid id -> 400', r.status === 400, r);

  server.close();
  await mongoose.disconnect();

  console.log('\n[9] Seed script');
  try {
    const output = await runNode(path.join(__dirname, '..', 'seed', 'seed.js'), ['--reset'], {
      env: { ...process.env, MONGO_URI: uri, NODE_ENV: 'development', SEED_ADMIN_PASSWORD: 'SeedAdmin123', SEED_USER_PASSWORD: 'SeedUser123' },
    });
    check('seed script completes', output.includes('Seed completed'), output);
    await mongoose.connect(uri);
    const counts = {
      users: await User.countDocuments(),
      vehicles: await mongoose.connection.db.collection('vehicles').countDocuments(),
      records: await mongoose.connection.db.collection('maintenancerecords').countDocuments(),
      expenses: await Expense.countDocuments(),
      linkedExpenses: await Expense.countDocuments({ maintenanceRecord: { $ne: null } }),
      reminders: await Reminder.countDocuments(),
      providers: await mongoose.connection.db.collection('serviceproviders').countDocuments(),
    };
    check('seed created realistic data', counts.users === 5 && counts.vehicles === 6 && counts.records >= 30 && counts.providers === 12, counts);
    check('every maintenance record has exactly one linked expense', counts.linkedExpenses === counts.records, counts);

    const { decorateReminder } = require('../utils/reminderStatus');
    const reminders = await Reminder.find().populate('vehicle', 'currentMileage').lean();
    const statuses = new Set(reminders.map((x) => decorateReminder(x).status));
    check('seed reminders cover overdue, due soon, upcoming and completed', ['overdue', 'due_soon', 'upcoming', 'completed'].every((s) => statuses.has(s)), [...statuses]);

    const seededAdmin = await User.findOne({ role: 'admin' }).select('+password');
    check('seeded admin password hashed', seededAdmin && (await seededAdmin.matchPassword('SeedAdmin123')));
    await mongoose.disconnect();
  } catch (err) {
    check('seed script completes', false, err.stdout || err.message);
  }

  await mongo.stop();

  console.log(`\n${passed} passed, ${failed} failed`);
  if (failed) {
    console.log('Failed checks:\n - ' + failures.join('\n - '));
    process.exit(1);
  }
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
