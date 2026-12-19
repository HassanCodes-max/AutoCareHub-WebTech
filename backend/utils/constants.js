const ROLES = Object.freeze({ OWNER: 'owner', ADMIN: 'admin' });

const SERVICE_TYPES = [
  'Oil Change',
  'Engine Repair',
  'Brake Service',
  'Tire Replacement',
  'Battery Replacement',
  'Air Filter Replacement',
  'General Inspection',
  'Other Repair',
];

// Service types that are booked as "Repairs" in expense reports; the rest count as "Maintenance".
const REPAIR_SERVICE_TYPES = ['Engine Repair', 'Other Repair'];

const EXPENSE_CATEGORIES = ['Fuel', 'Maintenance', 'Repairs', 'Parts', 'Insurance', 'Registration', 'Other'];

const VEHICLE_TYPES = ['Car', 'SUV', 'Pickup', 'Van', 'Truck', 'Motorcycle', 'Other'];
const FUEL_TYPES = ['Petrol', 'Diesel', 'Hybrid', 'Electric', 'CNG', 'LPG'];
const TRANSMISSIONS = ['Manual', 'Automatic', 'CVT', 'Semi-Automatic'];

const PROVIDER_CATEGORIES = [
  'General Mechanic',
  'Engine Specialist',
  'Oil & Lubricants',
  'Tyres & Wheels',
  'Brakes & Suspension',
  'Battery & Electrical',
  'AC & Cooling',
  'Body & Paint',
  'Diagnostics',
  'Car Wash & Detailing',
];

const REMINDER_STATUSES = ['upcoming', 'due_soon', 'overdue', 'completed'];
const DUE_SOON_DAYS = 14;
const DUE_SOON_KM = 500;

module.exports = {
  ROLES,
  SERVICE_TYPES,
  REPAIR_SERVICE_TYPES,
  EXPENSE_CATEGORIES,
  VEHICLE_TYPES,
  FUEL_TYPES,
  TRANSMISSIONS,
  PROVIDER_CATEGORIES,
  REMINDER_STATUSES,
  DUE_SOON_DAYS,
  DUE_SOON_KM,
};
