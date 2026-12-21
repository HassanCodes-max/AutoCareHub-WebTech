const { body, param, query } = require('express-validator');
const {
  SERVICE_TYPES,
  EXPENSE_CATEGORIES,
  VEHICLE_TYPES,
  FUEL_TYPES,
  TRANSMISSIONS,
  PROVIDER_CATEGORIES,
  REMINDER_STATUSES,
  ROLES,
} = require('../utils/constants');
const { normalizePhone } = require('../utils/phone');

const currentYear = new Date().getFullYear();
const optional = { values: 'falsy' };
const nullable = { values: 'null' };

const idParam = (name = 'id') => param(name).isMongoId().withMessage('Invalid id.');
const optionalIdQuery = (name) => query(name).optional({ values: 'falsy' }).isMongoId().withMessage(`Invalid ${name} id.`);
const money = (field, label) =>
  body(field).optional(nullable).isFloat({ min: 0, max: 100000000 }).withMessage(`${label} must be a positive number.`).toFloat();
const mileage = (field, label) =>
  body(field).optional(optional).isInt({ min: 0, max: 5000000 }).withMessage(`${label} must be a whole number of km.`).toInt();
const date = (field, label) => body(field).optional(optional).isISO8601().withMessage(`${label} must be a valid date.`);
const text = (field, max, label) =>
  body(field).optional(nullable).isString().trim().isLength({ max }).withMessage(`${label} cannot exceed ${max} characters.`);
const url = (field, label) =>
  body(field)
    .optional(optional)
    .trim()
    .isURL({ protocols: ['http', 'https'], require_protocol: true })
    .withMessage(`${label} must be a valid http(s) URL.`);

// Optional phone number, normalised to E.164 (+923001234567). Pakistan is assumed when no "+" is given.
const phone = (field) =>
  body(field)
    .optional({ values: 'falsy' })
    .isString()
    .bail()
    .custom((value) => normalizePhone(value) !== null)
    .withMessage('Enter a valid phone number for the selected country, e.g. +92 300 1234567.')
    .bail()
    .customSanitizer((value) => normalizePhone(value));

const password = (field) =>
  body(field)
    .isString()
    .isLength({ min: 8, max: 128 })
    .withMessage('Password must be 8-128 characters long.')
    .matches(/[A-Za-z]/)
    .withMessage('Password must contain at least one letter.')
    .matches(/\d/)
    .withMessage('Password must contain at least one number.');

const listQuery = [
  query('from').optional({ values: 'falsy' }).isISO8601().withMessage('Invalid "from" date.'),
  query('to').optional({ values: 'falsy' }).isISO8601().withMessage('Invalid "to" date.'),
  query('q').optional().isString().isLength({ max: 100 }),
];

const auth = {
  register: [
    body('name').isString().trim().isLength({ min: 2, max: 60 }).withMessage('Name must be 2-60 characters.'),
    body('email').isString().trim().isEmail().withMessage('Please enter a valid email address.'),
    password('password'),
    phone('phone'),
    text('city', 60, 'City'),
  ],
  login: [
    body('email').isString().trim().isEmail().withMessage('Please enter a valid email address.'),
    body('password').isString().notEmpty().withMessage('Password is required.'),
  ],
};

const profile = {
  update: [
    body('name').optional().isString().trim().isLength({ min: 2, max: 60 }).withMessage('Name must be 2-60 characters.'),
    body('email').optional().isString().trim().isEmail().withMessage('Please enter a valid email address.'),
    phone('phone'),
    text('city', 60, 'City'),
    url('avatarUrl', 'Profile picture'),
  ],
  notifications: [
    body('emailReminders').optional().isBoolean().withMessage('emailReminders must be true or false.').toBoolean(),
    body('daysBefore').optional().isInt({ min: 0, max: 30 }).withMessage('Days before must be between 0 and 30.').toInt(),
    body('timezone')
      .optional()
      .isString()
      .trim()
      .custom((tz) => {
        try {
          new Intl.DateTimeFormat('en-US', { timeZone: tz });
          return true;
        } catch {
          return false;
        }
      })
      .withMessage('Select a valid timezone.'),
  ],
  password: [body('currentPassword').isString().notEmpty().withMessage('Current password is required.'), password('newPassword')],
};

const vehicleFields = (isUpdate) => {
  const req = (chain) => (isUpdate ? chain.optional() : chain);
  return [
    req(body('make')).isString().trim().isLength({ min: 1, max: 40 }).withMessage('Make is required (max 40 characters).'),
    req(body('model')).isString().trim().isLength({ min: 1, max: 40 }).withMessage('Model is required (max 40 characters).'),
    req(body('year'))
      .isInt({ min: 1950, max: currentYear + 1 })
      .withMessage(`Year must be between 1950 and ${currentYear + 1}.`)
      .toInt(),
    req(body('registrationNumber'))
      .isString()
      .trim()
      .isLength({ min: 2, max: 20 })
      .withMessage('Registration number must be 2-20 characters.'),
    req(body('vehicleType')).isIn(VEHICLE_TYPES).withMessage('Select a valid vehicle type.'),
    req(body('fuelType')).isIn(FUEL_TYPES).withMessage('Select a valid fuel type.'),
    req(body('transmission')).isIn(TRANSMISSIONS).withMessage('Select a valid transmission type.'),
    req(body('currentMileage')).isInt({ min: 0, max: 5000000 }).withMessage('Mileage must be a positive whole number.').toInt(),
    text('color', 30, 'Color'),
    url('imageUrl', 'Image URL'),
    date('purchaseDate', 'Purchase date'),
    text('notes', 1000, 'Notes'),
  ];
};

const maintenanceFields = (isUpdate) => {
  const req = (chain) => (isUpdate ? chain.optional() : chain);
  return [
    req(body('vehicle')).isMongoId().withMessage('Select a vehicle.'),
    req(body('serviceType')).isIn(SERVICE_TYPES).withMessage('Select a valid service type.'),
    req(body('serviceDate')).isISO8601().withMessage('Service date is required.'),
    text('description', 1000, 'Description'),
    mileage('mileageAtService', 'Mileage at service'),
    text('workshopName', 100, 'Workshop name'),
    body('provider').optional(optional).isMongoId().withMessage('Invalid service provider.'),
    body('partsReplaced').optional(),
    money('laborCost', 'Labor cost'),
    money('partsCost', 'Parts cost'),
    date('nextServiceDate', 'Next service date'),
    mileage('nextServiceMileage', 'Next service mileage'),
    text('notes', 1000, 'Notes'),
  ];
};

const expenseFields = (isUpdate) => {
  const req = (chain) => (isUpdate ? chain.optional() : chain);
  return [
    req(body('vehicle')).isMongoId().withMessage('Select a vehicle.'),
    req(body('category')).isIn(EXPENSE_CATEGORIES).withMessage('Select a valid category.'),
    req(body('amount')).isFloat({ min: 0.01, max: 100000000 }).withMessage('Amount must be greater than 0.').toFloat(),
    req(body('date')).isISO8601().withMessage('Date is required.'),
    text('description', 300, 'Description'),
  ];
};

const reminderFields = (isUpdate) => {
  const req = (chain) => (isUpdate ? chain.optional() : chain);
  return [
    req(body('vehicle')).isMongoId().withMessage('Select a vehicle.'),
    req(body('title')).isString().trim().isLength({ min: 2, max: 100 }).withMessage('Title must be 2-100 characters.'),
    body('serviceType').optional().isIn([...SERVICE_TYPES, '']).withMessage('Select a valid service type.'),
    text('description', 500, 'Description'),
    date('dueDate', 'Due date'),
    mileage('dueMileage', 'Due mileage'),
    body('emailEnabled').optional().isBoolean().withMessage('emailEnabled must be true or false.').toBoolean(),
  ];
};

const providerFields = (isUpdate) => {
  const req = (chain) => (isUpdate ? chain.optional() : chain);
  return [
    req(body('name')).isString().trim().isLength({ min: 2, max: 100 }).withMessage('Name must be 2-100 characters.'),
    req(body('categories')).isArray({ min: 1 }).withMessage('Select at least one category.'),
    body('categories.*').isIn(PROVIDER_CATEGORIES).withMessage('Invalid provider category.'),
    body('services').optional().isArray({ max: 30 }).withMessage('Services must be a list.'),
    req(body('address')).isString().trim().isLength({ min: 3, max: 200 }).withMessage('Address is required.'),
    req(body('city')).isString().trim().isLength({ min: 2, max: 60 }).withMessage('City is required.'),
    text('description', 1000, 'Description'),
    text('area', 60, 'Area'),
    text('phone', 30, 'Phone'),
    body('email').optional(optional).isEmail().withMessage('Provider email is not valid.'),
    url('website', 'Website'),
    body('location.lat').optional(optional).isFloat({ min: -90, max: 90 }).withMessage('Latitude must be between -90 and 90.').toFloat(),
    body('location.lng')
      .optional(optional)
      .isFloat({ min: -180, max: 180 })
      .withMessage('Longitude must be between -180 and 180.')
      .toFloat(),
    body('operatingHours').optional().isArray({ max: 7 }),
    body('isActive').optional().isBoolean().toBoolean(),
    body('isVerified').optional().isBoolean().toBoolean(),
  ];
};

module.exports = {
  idParam,
  optionalIdQuery,
  listQuery,
  auth,
  profile,
  vehicle: { create: vehicleFields(false), update: vehicleFields(true) },
  maintenance: { create: maintenanceFields(false), update: maintenanceFields(true) },
  expense: { create: expenseFields(false), update: expenseFields(true) },
  reminder: {
    create: reminderFields(false),
    update: reminderFields(true),
    complete: [body('completed').optional().isBoolean().toBoolean()],
    list: [query('status').optional({ values: 'falsy' }).isIn(REMINDER_STATUSES).withMessage('Invalid status.')],
  },
  provider: {
    create: providerFields(false),
    update: providerFields(true),
    review: [
      body('rating').isInt({ min: 1, max: 5 }).withMessage('Rating must be between 1 and 5.').toInt(),
      text('comment', 500, 'Comment'),
    ],
  },
  admin: {
    emailTest: [body('reminderPreview').optional().isBoolean().toBoolean()],
    status: [body('isActive').isBoolean().withMessage('isActive must be true or false.').toBoolean()],
    role: [body('role').isIn(Object.values(ROLES)).withMessage('Invalid role.')],
  },
  ai: {
    chat: [
      body('message').isString().trim().isLength({ min: 1, max: 2000 }).withMessage('Message must be 1-2000 characters.'),
      body('vehicleId').optional(optional).isMongoId().withMessage('Invalid vehicle.'),
      body('conversationId').optional(optional).isMongoId().withMessage('Invalid conversation.'),
    ],
  },
};
