/**
 * Adds the newer sample details to the demo accounts created by seed.js:
 * vehicle and profile photos, vehicle and service notes, E.164 phone numbers,
 * notification preferences and a sample AI conversation.
 *
 * Safe to run on a live database: it only touches the seeded demo accounts,
 * only fills fields that are still empty, never deletes anything, and running
 * it again changes nothing.
 *
 *   npm run seed:enrich
 */
const fs = require('fs');
const path = require('path');
const mongoose = require('mongoose');
const { env, validateEnv } = require('../config/env');
const User = require('../models/User');
const Vehicle = require('../models/Vehicle');
const MaintenanceRecord = require('../models/MaintenanceRecord');
const Reminder = require('../models/Reminder');
const AIConversation = require('../models/AIConversation');
const { saveImage } = require('../services/storage/imageStore');
const { normalizePhone } = require('../utils/phone');

const IMAGES = path.join(__dirname, 'images');

const OWNERS = {
  'ali.raza@example.com': 'avatar-ali.jpg',
  'sana.malik@example.com': 'avatar-sana.jpg',
  'usman.khan@example.com': 'avatar-usman.jpg',
  'bilal.ahmed@example.com': 'avatar-bilal.jpg',
};

const VEHICLES = {
  'ICT-AB-1842': {
    image: 'vehicle-corolla.jpg',
    notes: 'Family car, mostly city driving in Islamabad. Uses fully synthetic 5W-30. Spare key kept at home.',
  },
  'RIR-21-5530': {
    image: 'vehicle-cd70.jpg',
    notes: 'Daily commute bike. Chain lubricated every 500 km. Rear tyre replaced earlier this year.',
  },
  'LEC-20-7781': {
    image: 'vehicle-civic.jpg',
    notes: 'CVT gearbox: fluid check every 40,000 km. New tyres fitted recently, alignment done.',
  },
  'RIW-22-1094': {
    image: 'vehicle-alto.jpg',
    notes: 'Second car for short trips. Under company warranty until next year.',
  },
  'LES-19-3307': {
    image: 'vehicle-hilux.jpg',
    notes: 'Used for site visits and highway trips to Islamabad. Diesel: fuel filter every 10,000 km.',
  },
  'LEA-21-6612': {
    image: 'vehicle-sportage.jpg',
    notes: 'AWD. AC serviced last summer; check before May. Rear brakes recently done.',
  },
};

const SERVICE_NOTES = {
  'Oil Change': 'Next oil change due in about 5,000 km. Workshop checked tyre pressure and fluid levels.',
  'Brake Service': 'Brakes test-driven after service; no noise. Recheck pads at next oil change.',
  'Battery Replacement': 'Old battery returned for exchange discount. Warranty card kept in glovebox.',
  'General Inspection': 'Inspection report photo saved on phone. No urgent issues found.',
  'Engine Repair': 'Workshop gave a 3-month warranty on the repair.',
  'Tire Replacement': 'Tyre pressure set to manufacturer spec. Rotate tyres every 10,000 km.',
  'Air Filter Replacement': 'Filters were dusty; check again after summer.',
  'Other Repair': 'Keep the invoice for warranty claims.',
};

function readImage(file) {
  return fs.readFileSync(path.join(IMAGES, file));
}

async function main() {
  validateEnv({ requireJwt: false });
  await mongoose.connect(env.mongoUri);
  console.log(`Connected to ${mongoose.connection.name}`);

  const owners = await User.find({ email: { $in: Object.keys(OWNERS) } }).select('+avatarFile');
  if (!owners.length) {
    console.log('No demo accounts found. Run "npm run seed" first.');
    await mongoose.disconnect();
    return;
  }
  const ownerIds = owners.map((u) => u._id);
  const changes = { avatars: 0, phones: 0, preferences: 0, vehiclePhotos: 0, vehicleNotes: 0, serviceNotes: 0, conversations: 0 };

  for (const user of owners) {
    const update = {};
    if (!user.avatarUrl) {
      const saved = await saveImage(readImage(OWNERS[user.email]), { contentType: 'image/jpeg', kind: 'avatar', owner: user._id });
      update.avatarUrl = saved.url;
      update.avatarFile = saved.key;
      changes.avatars += 1;
    }
    const phone = normalizePhone(user.phone);
    if (phone && phone !== user.phone) {
      update.phone = phone;
      changes.phones += 1;
    }
    const raw = await User.collection.findOne({ _id: user._id }, { projection: { notifications: 1 } });
    if (!raw.notifications) {
      update.notifications = { emailReminders: true, daysBefore: 3, timezone: 'Asia/Karachi' };
      changes.preferences += 1;
    }
    if (Object.keys(update).length) await User.updateOne({ _id: user._id }, { $set: update });
  }

  const vehicles = await Vehicle.find({ owner: { $in: ownerIds }, registrationNumber: { $in: Object.keys(VEHICLES) } });
  for (const vehicle of vehicles) {
    const def = VEHICLES[vehicle.registrationNumber];
    const update = {};
    if (!vehicle.imageUrl) {
      const saved = await saveImage(readImage(def.image), { contentType: 'image/jpeg', kind: 'vehicle', owner: vehicle.owner });
      update.imageUrl = saved.url;
      update.imageFile = saved.key;
      changes.vehiclePhotos += 1;
    }
    if (!vehicle.notes) {
      update.notes = def.notes;
      changes.vehicleNotes += 1;
    }
    if (Object.keys(update).length) await Vehicle.updateOne({ _id: vehicle._id }, { $set: update });
  }

  const vehicleIds = vehicles.map((v) => v._id);
  for (const [serviceType, notes] of Object.entries(SERVICE_NOTES)) {
    const res = await MaintenanceRecord.updateMany(
      { vehicle: { $in: vehicleIds }, serviceType, $or: [{ notes: '' }, { notes: { $exists: false } }] },
      { $set: { notes } }
    );
    changes.serviceNotes += res.modifiedCount;
  }

  // Older reminders predate the email fields; give them explicit defaults.
  await Reminder.updateMany({ owner: { $in: ownerIds }, emailEnabled: { $exists: false } }, { $set: { emailEnabled: true } });

  const ali = owners.find((u) => u.email === 'ali.raza@example.com');
  const corolla = vehicles.find((v) => v.registrationNumber === 'ICT-AB-1842');
  if (ali && corolla && !(await AIConversation.exists({ owner: ali._id }))) {
    await AIConversation.create({
      owner: ali._id,
      vehicle: corolla._id,
      title: 'When is my next Corolla service?',
      provider: 'sample',
      messages: [
        { role: 'user', content: 'When should I schedule the next service for my Corolla?' },
        {
          role: 'assistant',
          content:
            '**Next service: oil change**\n\n' +
            '- Your last oil change was at **83,900 km** and the next one is planned at **88,900 km**. ' +
            'At about 86,400 km now, you have roughly **2,500 km** left.\n' +
            '- A **rear tyre replacement** reminder is set for **87,000 km**, because the last inspection found the rear tyres at 40% tread. ' +
            'It makes sense to do both in the same visit.\n' +
            '- Your **insurance renewal** is also coming up in a few weeks.\n\n' +
            '*This is general guidance based on your records. Always follow your owner\'s manual and a qualified mechanic.*',
        },
        { role: 'user', content: 'Roughly how much will the oil change cost?' },
        {
          role: 'assistant',
          content:
            'Your last three oil changes at Blue Area Lube Express cost **Rs 7,200 to Rs 7,800** (labour about Rs 1,000 plus oil and filter). ' +
            'Budget around **Rs 8,000**. If you also replace the air filter, as you did in one earlier visit, add about Rs 1,500.',
        },
      ],
    });
    changes.conversations += 1;
  }

  console.log('Added:', changes);
  await mongoose.disconnect();
}

main().catch(async (err) => {
  console.error('Enrich failed:', err.message);
  await mongoose.disconnect().catch(() => {});
  process.exit(1);
});
