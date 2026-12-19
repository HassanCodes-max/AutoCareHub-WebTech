const Vehicle = require('../../models/Vehicle');
const MaintenanceRecord = require('../../models/MaintenanceRecord');
const Expense = require('../../models/Expense');
const Reminder = require('../../models/Reminder');
const { decorateReminder, sortByUrgency } = require('../../utils/reminderStatus');
const { formatPKR } = require('../../utils/helpers');

const km = (n) => `${Math.round(Number(n) || 0).toLocaleString('en-US')} km`;
const day = (d) => (d ? new Date(d).toISOString().slice(0, 10) : 'n/a');
const label = (v) => `${v.year} ${v.make} ${v.model} (${v.registrationNumber})`;
const STATUS_TEXT = { overdue: 'OVERDUE', due_soon: 'Due soon', upcoming: 'Upcoming', completed: 'Completed' };

async function buildFleetSection(userId) {
  const vehicles = await Vehicle.find({ owner: userId }).sort({ createdAt: 1 }).lean();
  if (!vehicles.length) return { vehicles, text: 'The user has not registered any vehicles yet.' };

  const [recordStats, expenseStats] = await Promise.all([
    MaintenanceRecord.aggregate([
      { $match: { owner: userId } },
      {
        $group: {
          _id: '$vehicle',
          count: { $sum: 1 },
          maintenanceCost: { $sum: '$totalCost' },
          lastService: { $max: '$serviceDate' },
        },
      },
    ]),
    Expense.aggregate([{ $match: { owner: userId } }, { $group: { _id: '$vehicle', total: { $sum: '$amount' } } }]),
  ]);
  const recMap = new Map(recordStats.map((r) => [String(r._id), r]));
  const expMap = new Map(expenseStats.map((e) => [String(e._id), e.total]));

  const lines = vehicles.map((v) => {
    const r = recMap.get(String(v._id)) || { count: 0, maintenanceCost: 0, lastService: null };
    return (
      `- ${label(v)}: ${v.vehicleType}, ${v.fuelType}, ${v.transmission}, odometer ${km(v.currentMileage)}; ` +
      `${r.count} service records, maintenance/repair spend ${formatPKR(r.maintenanceCost)}, ` +
      `all expenses ${formatPKR(expMap.get(String(v._id)) || 0)}, last service ${day(r.lastService)}`
    );
  });
  return { vehicles, text: `Registered vehicles (${vehicles.length}):\n${lines.join('\n')}` };
}

async function buildVehicleSection(userId, vehicle) {
  const [records, reminders, expenseByCategory] = await Promise.all([
    MaintenanceRecord.find({ owner: userId, vehicle: vehicle._id }).sort({ serviceDate: -1 }).limit(20).lean(),
    Reminder.find({ owner: userId, vehicle: vehicle._id, isCompleted: false }).lean(),
    Expense.aggregate([
      { $match: { owner: userId, vehicle: vehicle._id } },
      { $group: { _id: '$category', total: { $sum: '$amount' } } },
      { $sort: { total: -1 } },
    ]),
  ]);

  const v = vehicle;
  const parts = [
    `SELECTED VEHICLE: ${label(v)}`,
    `Type: ${v.vehicleType}; fuel: ${v.fuelType}; transmission: ${v.transmission}; current odometer: ${km(v.currentMileage)}; ` +
      `purchased: ${day(v.purchaseDate)}; age: ${new Date().getFullYear() - v.year} years.`,
  ];

  if (records.length) {
    parts.push(`Service history (latest ${records.length}, newest first):`);
    records.forEach((r) => {
      const extra = [
        r.workshopName && `workshop: ${r.workshopName}`,
        r.partsReplaced?.length && `parts: ${r.partsReplaced.join(', ')}`,
        r.description && `notes: ${r.description}`,
      ]
        .filter(Boolean)
        .join('; ');
      parts.push(`- ${day(r.serviceDate)} | ${r.serviceType} | at ${km(r.mileageAtService)} | ${formatPKR(r.totalCost)}${extra ? ` | ${extra}` : ''}`);
    });
  } else {
    parts.push('Service history: no maintenance records have been added for this vehicle.');
  }

  const decorated = sortByUrgency(reminders.map((r) => decorateReminder({ ...r, vehicle: v })));
  if (decorated.length) {
    parts.push('Pending reminders:');
    decorated.forEach((r) => {
      const due = [r.dueDate && `date ${day(r.dueDate)}`, r.dueMileage != null && `at ${km(r.dueMileage)}`]
        .filter(Boolean)
        .join(' / ');
      parts.push(`- ${r.title}: due ${due} - ${STATUS_TEXT[r.status]}`);
    });
  } else {
    parts.push('Pending reminders: none.');
  }

  if (expenseByCategory.length) {
    parts.push(`Expenses by category: ${expenseByCategory.map((e) => `${e._id} ${formatPKR(e.total)}`).join(', ')}`);
  }

  return parts.join('\n');
}

async function buildUserContext(user, vehicle) {
  const fleet = await buildFleetSection(user._id);
  const sections = [`User: ${user.name}.`, fleet.text];
  if (vehicle) sections.push(await buildVehicleSection(user._id, vehicle));
  else sections.push('No specific vehicle is selected; answer using the fleet overview when relevant.');
  return sections.join('\n\n');
}

module.exports = { buildUserContext };
