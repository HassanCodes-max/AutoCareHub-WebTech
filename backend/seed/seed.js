/* eslint-disable no-console */
/**
 * Development seed: creates sample users, vehicles, maintenance history, expenses,
 * reminders and service providers so every page has real MongoDB data to show.
 *
 *   npm run seed              -> only runs on an empty database
 *   npm run seed -- --reset   -> deletes existing AutoCare Hub data first
 *
 * Passwords come from SEED_ADMIN_PASSWORD / SEED_USER_PASSWORD. When they are not set,
 * random passwords are generated and printed once at the end.
 */
const crypto = require('crypto');
const mongoose = require('mongoose');
const { env, validateEnv } = require('../config/env');
const User = require('../models/User');
const Vehicle = require('../models/Vehicle');
const MaintenanceRecord = require('../models/MaintenanceRecord');
const Expense = require('../models/Expense');
const Reminder = require('../models/Reminder');
const ServiceProvider = require('../models/ServiceProvider');
const AIConversation = require('../models/AIConversation');
const ActivityLog = require('../models/ActivityLog');
const sync = require('../services/maintenanceSync');
const providersData = require('./data/providers');

const DAY = 24 * 60 * 60 * 1000;
const daysAgo = (n) => {
  const d = new Date(Date.now() - n * DAY);
  return new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate()));
};
const daysAhead = (n) => daysAgo(-n);

// Deterministic pseudo-random numbers so every seed run produces the same data.
let state = 42;
const rand = () => {
  state = (state * 1664525 + 1013904223) % 4294967296;
  return state / 4294967296;
};
const between = (min, max) => Math.round(min + rand() * (max - min));

function generatePassword() {
  return `${crypto.randomBytes(9).toString('base64url')}7a`;
}

const USERS = [
  { name: 'Ali Raza', email: 'ali.raza@example.com', city: 'Islamabad', phone: '+92 300 0001001', joined: 170 },
  { name: 'Sana Malik', email: 'sana.malik@example.com', city: 'Rawalpindi', phone: '+92 300 0001002', joined: 120 },
  { name: 'Usman Khan', email: 'usman.khan@example.com', city: 'Lahore', phone: '+92 300 0001003', joined: 75 },
  { name: 'Bilal Ahmed', email: 'bilal.ahmed@example.com', city: 'Islamabad', phone: '+92 300 0001004', joined: 30, inactive: true },
];

// [daysAgo, serviceType, mileage, labor, parts, workshop, parts replaced, description, next {days, km}]
const VEHICLES = [
  {
    user: 0,
    data: {
      make: 'Toyota', model: 'Corolla Altis', year: 2018, registrationNumber: 'ICT-AB-1842', vehicleType: 'Car',
      fuelType: 'Petrol', transmission: 'Automatic', currentMileage: 86400, color: 'White', purchaseDate: daysAgo(2100),
    },
    fuelPerMonth: [14000, 19000],
    history: [
      [330, 'Oil Change', 62500, 1000, 6200, 'Blue Area Lube Express', ['Engine oil 4L', 'Oil filter'], 'Synthetic 5W-30 oil change.', null],
      [300, 'Brake Service', 64800, 2500, 9800, 'Precision Brake & Suspension', ['Front brake pads'], 'Front pads worn to 2 mm, replaced. Discs within limit.', null],
      [240, 'Oil Change', 70200, 1000, 6400, 'Blue Area Lube Express', ['Engine oil 4L', 'Oil filter'], 'Routine oil change.', null],
      [200, 'Battery Replacement', 72900, 500, 21500, 'PowerCell Battery House', ['55Ah battery'], 'Battery failed load test; replaced with 55Ah maintenance-free battery.', null],
      [150, 'Oil Change', 77800, 1000, 6600, 'Blue Area Lube Express', ['Engine oil 4L', 'Oil filter', 'Air filter'], 'Oil change plus air filter.', null],
      [95, 'General Inspection', 81600, 3000, 0, 'Margalla Auto Care Centre', [], '40-point inspection. Rear tyres at 40% tread; suspension fine.', null],
      [70, 'Oil Change', 83900, 1000, 6800, 'Blue Area Lube Express', ['Engine oil 4L', 'Oil filter'], 'Routine oil change.', { days: 80, km: 88900 }],
    ],
  },
  {
    user: 0,
    data: {
      make: 'Honda', model: 'CD 70', year: 2021, registrationNumber: 'RIR-21-5530', vehicleType: 'Motorcycle',
      fuelType: 'Petrol', transmission: 'Manual', currentMileage: 31200, color: 'Red', purchaseDate: daysAgo(1300),
    },
    fuelPerMonth: [2500, 3800],
    history: [
      [260, 'Oil Change', 25100, 200, 950, 'TwinCity Bike & Car Service', ['Engine oil 0.7L'], 'Oil change and chain lubrication.', null],
      [180, 'Tire Replacement', 27300, 300, 4200, 'TwinCity Bike & Car Service', ['Rear tyre'], 'Rear tyre worn out, replaced.', null],
      [120, 'Oil Change', 28900, 200, 1000, 'TwinCity Bike & Car Service', ['Engine oil 0.7L'], 'Routine oil change.', null],
      [45, 'Oil Change', 30700, 200, 1050, 'TwinCity Bike & Car Service', ['Engine oil 0.7L', 'Spark plug'], 'Oil change and new spark plug.', { days: 40, km: 31700 }],
    ],
  },
  {
    user: 1,
    data: {
      make: 'Honda', model: 'Civic Oriel', year: 2020, registrationNumber: 'LEC-20-7781', vehicleType: 'Car',
      fuelType: 'Petrol', transmission: 'CVT', currentMileage: 58300, color: 'Grey', purchaseDate: daysAgo(1650),
    },
    fuelPerMonth: [16000, 23000],
    history: [
      [310, 'Oil Change', 41200, 1200, 7800, 'Blue Area Lube Express', ['Engine oil 4L', 'Oil filter'], 'Oil change, CVT fluid level checked.', null],
      [250, 'Engine Repair', 44300, 8000, 14500, 'Margalla Auto Care Centre', ['Ignition coil', 'Spark plugs x4'], 'Check-engine light on, misfire on cylinder 3. Coil and plugs replaced.', null],
      [210, 'Oil Change', 46900, 1200, 7900, 'Blue Area Lube Express', ['Engine oil 4L', 'Oil filter'], 'Routine oil change.', null],
      [140, 'Air Filter Replacement', 51200, 300, 2600, 'Blue Area Lube Express', ['Engine air filter', 'Cabin filter'], 'Both filters dusty after summer.', null],
      [110, 'Oil Change', 52800, 1200, 8100, 'Blue Area Lube Express', ['Engine oil 4L', 'Oil filter'], 'Routine oil change.', { days: 90, km: 57800 }],
      [35, 'Tire Replacement', 57100, 1500, 68000, 'Capital Tyre & Alignment', ['4 x 215/55 R16 tyres'], 'All four tyres replaced, alignment and balancing done.', null],
    ],
  },
  {
    user: 1,
    data: {
      make: 'Suzuki', model: 'Alto VXL', year: 2022, registrationNumber: 'RIW-22-1094', vehicleType: 'Car',
      fuelType: 'Petrol', transmission: 'Semi-Automatic', currentMileage: 24600, color: 'Silver', purchaseDate: daysAgo(900),
    },
    fuelPerMonth: [8000, 12000],
    history: [
      [220, 'Oil Change', 17800, 600, 3900, 'TwinCity Bike & Car Service', ['Engine oil 3L', 'Oil filter'], 'Routine oil change.', null],
      [130, 'General Inspection', 20900, 1500, 0, 'Margalla Auto Care Centre', [], 'Periodic inspection, all OK.', null],
      [60, 'Oil Change', 23400, 600, 4100, 'TwinCity Bike & Car Service', ['Engine oil 3L', 'Oil filter'], 'Routine oil change.', { days: 120, km: 28400 }],
    ],
  },
  {
    user: 2,
    data: {
      make: 'Toyota', model: 'Hilux Revo', year: 2019, registrationNumber: 'LES-19-3307', vehicleType: 'Pickup',
      fuelType: 'Diesel', transmission: 'Manual', currentMileage: 121500, color: 'Black', purchaseDate: daysAgo(2000),
    },
    fuelPerMonth: [26000, 36000],
    history: [
      [340, 'Oil Change', 98200, 1500, 11800, 'Ravi Diesel & Engine Works', ['Diesel engine oil 7L', 'Oil filter', 'Fuel filter'], 'Oil and fuel filter service.', null],
      [280, 'Brake Service', 103400, 3500, 16500, 'Precision Brake & Suspension', ['Front pads', 'Brake fluid'], 'Front pads and brake fluid flush.', null],
      [230, 'Oil Change', 107900, 1500, 12200, 'Ravi Diesel & Engine Works', ['Diesel engine oil 7L', 'Oil filter'], 'Routine oil change.', null],
      [160, 'Engine Repair', 112600, 18000, 42000, 'Ravi Diesel & Engine Works', ['Injector seals', 'Injector nozzle x2'], 'White smoke on cold start; two injectors serviced and seals replaced.', null],
      [120, 'Oil Change', 115400, 1500, 12400, 'Ravi Diesel & Engine Works', ['Diesel engine oil 7L', 'Oil filter', 'Air filter'], 'Oil change and air filter.', null],
      [50, 'Battery Replacement', 119800, 500, 32000, 'PowerCell Battery House', ['70Ah battery'], 'Slow cranking in the mornings; battery replaced.', null],
      [25, 'Oil Change', 120600, 1500, 12600, 'Ravi Diesel & Engine Works', ['Diesel engine oil 7L', 'Oil filter'], 'Routine oil change.', { days: 65, km: 125600 }],
    ],
  },
  {
    user: 2,
    data: {
      make: 'Kia', model: 'Sportage AWD', year: 2021, registrationNumber: 'LEA-21-6612', vehicleType: 'SUV',
      fuelType: 'Petrol', transmission: 'Automatic', currentMileage: 47900, color: 'Blue', purchaseDate: daysAgo(1400),
    },
    fuelPerMonth: [22000, 30000],
    history: [
      [290, 'Oil Change', 36100, 1500, 9500, 'Blue Area Lube Express', ['Engine oil 5L', 'Oil filter'], 'Routine oil change.', null],
      [190, 'Oil Change', 40800, 1500, 9700, 'Blue Area Lube Express', ['Engine oil 5L', 'Oil filter'], 'Routine oil change.', null],
      [175, 'Other Repair', 41300, 4500, 7800, 'CoolBreeze Car AC Specialists', ['AC gas', 'Condenser fan relay'], 'AC not cooling; relay replaced and gas refilled.', null],
      [100, 'Oil Change', 44900, 1500, 9900, 'Blue Area Lube Express', ['Engine oil 5L', 'Oil filter'], 'Routine oil change.', { days: 105, km: 49900 }],
      [20, 'Brake Service', 47500, 3000, 18500, 'Precision Brake & Suspension', ['Rear brake pads', 'Brake fluid'], 'Rear pads replaced and fluid changed.', { days: 365, km: 67500 }],
    ],
  },
];

async function main() {
  validateEnv({ requireJwt: false });
  if (env.isProduction) {
    console.error('Refusing to seed sample data while NODE_ENV=production.');
    process.exit(1);
  }

  await mongoose.connect(env.mongoUri);
  console.log(`Connected to ${mongoose.connection.name}`);

  const reset = process.argv.includes('--reset');
  if ((await User.estimatedDocumentCount()) > 0 && !reset) {
    console.error('\nThe database already contains users. Run "npm run seed -- --reset" to delete existing data and reseed.\n');
    await mongoose.disconnect();
    process.exit(1);
  }

  if (reset) console.log('Deleting existing AutoCare Hub data...');
  await Promise.all(
    [User, Vehicle, MaintenanceRecord, Expense, Reminder, ServiceProvider, AIConversation, ActivityLog].map((M) =>
      M.deleteMany({})
    )
  );
  await Promise.all([User, Vehicle, Expense, Reminder].map((M) => M.syncIndexes()));

  const adminEmail = (process.env.SEED_ADMIN_EMAIL || 'admin@autocarehub.test').toLowerCase();
  const adminPassword = process.env.SEED_ADMIN_PASSWORD || generatePassword();
  const userPassword = process.env.SEED_USER_PASSWORD || generatePassword();

  const admin = await User.create({ name: 'Platform Administrator', email: adminEmail, password: adminPassword, role: 'admin', city: 'Islamabad' });
  await User.collection.updateOne({ _id: admin._id }, { $set: { createdAt: daysAgo(200) } });

  const users = [];
  for (const u of USERS) {
    const user = await User.create({ name: u.name, email: u.email, password: userPassword, city: u.city, phone: u.phone, isActive: !u.inactive });
    await User.collection.updateOne({ _id: user._id }, { $set: { createdAt: daysAgo(u.joined) } });
    await ActivityLog.create({ user: user._id, action: 'user.register', entity: 'User', entityId: user._id, details: user.email });
    users.push(user);
  }
  console.log(`Created 1 administrator and ${users.length} vehicle owners`);

  const providers = await ServiceProvider.insertMany(providersData.map((p) => ({ ...p, createdBy: admin._id })));
  const providerByName = new Map(providers.map((p) => [p.name, p]));
  console.log(`Created ${providers.length} service providers`);

  let recordCount = 0;
  let expenseCount = 0;
  const vehicles = [];

  for (const def of VEHICLES) {
    const owner = users[def.user];
    // Start from the earliest service mileage; records move the odometer forward.
    const vehicle = await Vehicle.create({ ...def.data, owner: owner._id, currentMileage: def.history[0][2] });
    vehicles.push(vehicle);

    for (const [ago, serviceType, mileage, labor, parts, workshop, partsReplaced, description, next] of def.history) {
      const record = await MaintenanceRecord.create({
        owner: owner._id,
        vehicle: vehicle._id,
        serviceType,
        description,
        serviceDate: daysAgo(ago),
        mileageAtService: mileage,
        workshopName: workshop,
        provider: providerByName.get(workshop)?._id || null,
        partsReplaced,
        laborCost: labor,
        partsCost: parts,
        nextServiceDate: next ? daysAhead(next.days - ago) : null,
        nextServiceMileage: next ? next.km : null,
      });
      await sync.afterRecordCreated(record);
      recordCount += 1;
    }
    await Vehicle.updateOne({ _id: vehicle._id }, { $set: { currentMileage: def.data.currentMileage } });

    // Twelve months of fuel, plus yearly insurance and registration/token tax.
    const expenses = [];
    for (let m = 0; m < 12; m += 1) {
      const date = daysAgo(m * 30 + between(2, 12));
      expenses.push({ category: 'Fuel', amount: between(...def.fuelPerMonth), date, description: 'Monthly fuel' });
    }
    if (def.data.vehicleType !== 'Motorcycle') {
      expenses.push({ category: 'Insurance', amount: between(28000, 65000), date: daysAgo(between(150, 250)), description: 'Annual comprehensive insurance' });
      expenses.push({ category: 'Other', amount: between(1500, 4500), date: daysAgo(between(20, 200)), description: 'Car wash and interior cleaning' });
    }
    expenses.push({ category: 'Registration', amount: between(1500, 12000), date: daysAgo(between(40, 300)), description: 'Annual token tax' });
    if (rand() > 0.4) {
      expenses.push({ category: 'Parts', amount: between(1800, 9000), date: daysAgo(between(10, 280)), description: 'Wiper blades and accessories' });
    }
    await Expense.insertMany(expenses.map((e) => ({ ...e, owner: owner._id, vehicle: vehicle._id })));
    expenseCount += expenses.length;
  }
  expenseCount += await Expense.countDocuments({ maintenanceRecord: { $ne: null } });
  console.log(`Created ${vehicles.length} vehicles, ${recordCount} maintenance records and ${expenseCount} expenses`);

  // Manual reminders covering each status.
  const [corolla, cd70, civic, alto, hilux, sportage] = vehicles;
  await Reminder.insertMany([
    { owner: users[0]._id, vehicle: corolla._id, title: 'Insurance renewal', description: 'Comprehensive policy expires; compare quotes.', dueDate: daysAhead(25) },
    { owner: users[0]._id, vehicle: corolla._id, title: 'Rear tyre replacement', serviceType: 'Tire Replacement', description: 'Inspection noted rear tyres at 40% tread.', dueMileage: 87000 },
    { owner: users[0]._id, vehicle: cd70._id, title: 'Token tax payment', dueDate: daysAgo(6), description: 'Annual token tax for motorcycle.' },
    { owner: users[1]._id, vehicle: civic._id, title: 'CVT fluid change', serviceType: 'General Inspection', dueDate: daysAhead(9), dueMileage: 60000 },
    { owner: users[1]._id, vehicle: alto._id, title: 'Battery health check', serviceType: 'Battery Replacement', dueDate: daysAhead(75) },
    { owner: users[1]._id, vehicle: civic._id, title: 'Wheel alignment check', serviceType: 'Tire Replacement', dueDate: daysAgo(30), isCompleted: true, completedAt: daysAgo(35) },
    { owner: users[2]._id, vehicle: hilux._id, title: 'Timing belt inspection', serviceType: 'Engine Repair', dueMileage: 122000, description: 'Recommended inspection interval reached soon.' },
    { owner: users[2]._id, vehicle: sportage._id, title: 'AC service before summer', serviceType: 'Other Repair', dueDate: daysAhead(110) },
  ]);

  // Sample reviews from seeded users.
  const reviews = [
    ['Margalla Auto Care Centre', 0, 5, 'Explained the problem clearly and gave an estimate before starting.'],
    ['Margalla Auto Care Centre', 1, 4, 'Good diagnostics, slightly busy on Saturdays.'],
    ['Blue Area Lube Express', 0, 5, 'Quick oil change, done in 25 minutes.'],
    ['Blue Area Lube Express', 2, 4, 'Fair prices and genuine filters.'],
    ['Capital Tyre & Alignment', 1, 5, 'Alignment fixed the pulling to the left.'],
    ['Precision Brake & Suspension', 2, 4, 'Solid work on the brakes.'],
    ['Ravi Diesel & Engine Works', 2, 5, 'Fixed the injector smoke issue properly.'],
    ['TwinCity Bike & Car Service', 0, 4, 'Reliable for bike servicing.'],
    ['PowerCell Battery House', 2, 3, 'Battery was fine but delivery took a while.'],
  ];
  for (const [name, userIndex, rating, comment] of reviews) {
    const provider = providerByName.get(name);
    provider.reviews.push({ user: users[userIndex]._id, userName: users[userIndex].name, rating, comment });
  }
  await Promise.all(
    providers.map((p) => {
      p.recalculateRating();
      return p.save();
    })
  );

  console.log('\nSeed completed. Development accounts:');
  console.log('------------------------------------------------------------');
  console.log(`Administrator : ${adminEmail}`);
  console.log(`Password      : ${process.env.SEED_ADMIN_PASSWORD ? '(value of SEED_ADMIN_PASSWORD)' : adminPassword}`);
  console.log(`Vehicle owners: ${USERS.filter((u) => !u.inactive).map((u) => u.email).join(', ')}`);
  console.log(`Password      : ${process.env.SEED_USER_PASSWORD ? '(value of SEED_USER_PASSWORD)' : userPassword}`);
  console.log(`Deactivated   : ${USERS.find((u) => u.inactive).email} (shows the admin deactivate feature)`);
  console.log('------------------------------------------------------------');
  if (!process.env.SEED_ADMIN_PASSWORD || !process.env.SEED_USER_PASSWORD) {
    console.log('Generated passwords are shown only once. Set SEED_ADMIN_PASSWORD and SEED_USER_PASSWORD in .env to choose your own.');
  }

  await mongoose.disconnect();
}

main().catch(async (err) => {
  console.error('Seed failed:', err.message);
  await mongoose.disconnect().catch(() => {});
  process.exit(1);
});
