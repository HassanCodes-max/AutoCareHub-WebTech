export const APP_NAME = 'AutoCare Hub';
export const TAGLINE = 'Your Vehicle. Your Maintenance. One Place.';

export const SERVICE_TYPES = [
  'Oil Change',
  'Engine Repair',
  'Brake Service',
  'Tire Replacement',
  'Battery Replacement',
  'Air Filter Replacement',
  'General Inspection',
  'Other Repair',
];

export const EXPENSE_CATEGORIES = ['Fuel', 'Maintenance', 'Repairs', 'Parts', 'Insurance', 'Registration', 'Other'];
export const VEHICLE_TYPES = ['Car', 'SUV', 'Pickup', 'Van', 'Truck', 'Motorcycle', 'Other'];
export const FUEL_TYPES = ['Petrol', 'Diesel', 'Hybrid', 'Electric', 'CNG', 'LPG'];
export const TRANSMISSIONS = ['Manual', 'Automatic', 'CVT', 'Semi-Automatic'];

export const PROVIDER_CATEGORIES = [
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

export const REMINDER_STATUS = {
  overdue: { label: 'Overdue', tone: 'danger' },
  due_soon: { label: 'Due Soon', tone: 'warning' },
  upcoming: { label: 'Upcoming', tone: 'info' },
  completed: { label: 'Completed', tone: 'success' },
};

// Categorical chart colours: a colour-blind-safe order, fixed per category so a colour
// always means the same category. Red and amber are kept for status indicators only.
export const CATEGORY_COLORS = {
  Fuel: '#257DE0',
  Maintenance: '#F47230',
  Repairs: '#00B894',
  Parts: '#F2A600',
  Insurance: '#EE7FAC',
  Registration: '#008A17',
  Other: '#6A4CE2',
};
export const SERIES_COLORS = ['#257DE0', '#F47230', '#00B894', '#F2A600', '#EE7FAC', '#008A17', '#6A4CE2'];

// Neutral chart colours read the theme tokens, so axes, grid lines and the navy series
// adapt to light and dark mode automatically.
export const CHART = {
  primary: '#22C55E',
  navy: 'rgb(var(--c-chart-navy))',
  grid: 'rgb(var(--c-line))',
  axis: 'rgb(var(--c-muted))',
  cursor: 'rgb(var(--c-heading) / 0.06)',
  // Surface-coloured gap between adjacent segments (pie slices, stacked bars).
  gap: 'rgb(var(--c-surface))',
};
