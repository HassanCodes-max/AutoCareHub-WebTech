const Expense = require('../models/Expense');
const Reminder = require('../models/Reminder');
const Vehicle = require('../models/Vehicle');
const MaintenanceRecord = require('../models/MaintenanceRecord');
const { REPAIR_SERVICE_TYPES } = require('../utils/constants');

/**
 * Keeps the data that depends on a maintenance record consistent:
 *  - exactly one linked Expense holds the record's total cost (so reports never double count it)
 *  - the "next service" fields become a linked Reminder
 *  - the vehicle's current mileage moves forward when the service mileage is higher
 */

async function syncExpense(record) {
  if (record.totalCost > 0) {
    const category = REPAIR_SERVICE_TYPES.includes(record.serviceType) ? 'Repairs' : 'Maintenance';
    const description = [record.serviceType, record.workshopName].filter(Boolean).join(' - ');
    await Expense.findOneAndUpdate(
      { maintenanceRecord: record._id },
      {
        owner: record.owner,
        vehicle: record.vehicle,
        category,
        amount: record.totalCost,
        date: record.serviceDate,
        description,
        maintenanceRecord: record._id,
      },
      { upsert: true, new: true, runValidators: true, setDefaultsOnInsert: true }
    );
  } else {
    await Expense.deleteOne({ maintenanceRecord: record._id });
  }
}

async function syncReminder(record) {
  const hasNext = Boolean(record.nextServiceDate) || record.nextServiceMileage != null;
  const existing = await Reminder.findOne({ maintenanceRecord: record._id });

  if (!hasNext) {
    if (existing && !existing.isCompleted) await existing.deleteOne();
    return;
  }
  // A completed follow-up reminder is history; editing the source record does not reopen it.
  if (existing && existing.isCompleted) return;

  const reminder = existing || new Reminder({ owner: record.owner, maintenanceRecord: record._id });
  reminder.vehicle = record.vehicle;
  reminder.title = `Next ${record.serviceType}`;
  reminder.serviceType = record.serviceType;
  reminder.description = `Follow-up scheduled from the service on ${record.serviceDate.toISOString().slice(0, 10)}.`;
  reminder.dueDate = record.nextServiceDate || null;
  reminder.dueMileage = record.nextServiceMileage ?? null;
  await reminder.save();
}

// When a service is performed, earlier pending reminders for the same service on the same vehicle are done.
async function completeEarlierReminders(record) {
  await Reminder.updateMany(
    {
      owner: record.owner,
      vehicle: record.vehicle,
      serviceType: record.serviceType,
      isCompleted: false,
      maintenanceRecord: { $ne: record._id },
      createdAt: { $lt: record.createdAt },
    },
    { $set: { isCompleted: true, completedAt: new Date() } }
  );
}

async function syncVehicleMileage(record) {
  if (!record.mileageAtService) return;
  await Vehicle.updateOne(
    { _id: record.vehicle, currentMileage: { $lt: record.mileageAtService } },
    { $set: { currentMileage: record.mileageAtService } }
  );
}

// A back-dated record (older than an existing record of the same service) must not close or create reminders.
async function isLatestOfType(record) {
  const newer = await MaintenanceRecord.exists({
    _id: { $ne: record._id },
    vehicle: record.vehicle,
    serviceType: record.serviceType,
    serviceDate: { $gt: record.serviceDate },
  });
  return !newer;
}

async function afterRecordCreated(record) {
  await syncExpense(record);
  if (await isLatestOfType(record)) {
    await completeEarlierReminders(record);
    await syncReminder(record);
  }
  await syncVehicleMileage(record);
}

async function afterRecordUpdated(record) {
  await syncExpense(record);
  await syncReminder(record);
  await syncVehicleMileage(record);
}

async function afterRecordDeleted(record) {
  await Expense.deleteOne({ maintenanceRecord: record._id });
  await Reminder.deleteMany({ maintenanceRecord: record._id, isCompleted: false });
  await Reminder.updateMany({ maintenanceRecord: record._id }, { $set: { maintenanceRecord: null } });
}

module.exports = { afterRecordCreated, afterRecordUpdated, afterRecordDeleted };
