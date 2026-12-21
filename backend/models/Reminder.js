const mongoose = require('mongoose');
const { SERVICE_TYPES } = require('../utils/constants');

const reminderSchema = new mongoose.Schema(
  {
    owner: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    vehicle: { type: mongoose.Schema.Types.ObjectId, ref: 'Vehicle', required: [true, 'Vehicle is required'] },
    title: { type: String, required: [true, 'Title is required'], trim: true, maxlength: 100 },
    serviceType: { type: String, enum: [...SERVICE_TYPES, ''], default: '' },
    description: { type: String, trim: true, maxlength: 500, default: '' },
    dueDate: { type: Date, default: null },
    dueMileage: { type: Number, min: [0, 'Mileage cannot be negative'], default: null },
    isCompleted: { type: Boolean, default: false },
    completedAt: { type: Date, default: null },
    // Email notifications for this reminder (the owner's account-level preference must also be on).
    emailEnabled: { type: Boolean, default: true },
    // Server-side delivery bookkeeping. Never accepted from API clients.
    email: {
      // One key per notification occurrence, e.g. "advance:2026-12-30" or "km-due:90000".
      // A key is only added after a successful send, so the same email is never sent twice.
      sentKeys: { type: [String], default: [] },
      lastStatus: { type: String, enum: ['none', 'sent', 'failed', 'skipped'], default: 'none' },
      lastSentAt: { type: Date, default: null },
      lastAttemptAt: { type: Date, default: null },
      lastError: { type: String, default: '' },
      lastMessageId: { type: String, default: '' },
      failures: { type: Number, default: 0 },
      // Claim lock: while set in the future, another scheduler run will not process this reminder.
      lockUntil: { type: Date, default: null },
    },
    // Set when the reminder was created automatically from a maintenance record's "next service" fields.
    maintenanceRecord: { type: mongoose.Schema.Types.ObjectId, ref: 'MaintenanceRecord', default: null },
  },
  { timestamps: true }
);

reminderSchema.index({ owner: 1, isCompleted: 1, dueDate: 1 });
reminderSchema.index({ vehicle: 1 });
reminderSchema.index({ maintenanceRecord: 1 });
reminderSchema.index({ isCompleted: 1, emailEnabled: 1 });

reminderSchema.pre('validate', function requireDueValue(next) {
  if (!this.dueDate && (this.dueMileage === null || this.dueMileage === undefined)) {
    this.invalidate('dueDate', 'Provide a due date, a due mileage, or both');
  }
  next();
});

module.exports = mongoose.model('Reminder', reminderSchema);
