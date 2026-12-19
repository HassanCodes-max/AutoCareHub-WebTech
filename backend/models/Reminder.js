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
    // Set when the reminder was created automatically from a maintenance record's "next service" fields.
    maintenanceRecord: { type: mongoose.Schema.Types.ObjectId, ref: 'MaintenanceRecord', default: null },
  },
  { timestamps: true }
);

reminderSchema.index({ owner: 1, isCompleted: 1, dueDate: 1 });
reminderSchema.index({ vehicle: 1 });
reminderSchema.index({ maintenanceRecord: 1 });

reminderSchema.pre('validate', function requireDueValue(next) {
  if (!this.dueDate && (this.dueMileage === null || this.dueMileage === undefined)) {
    this.invalidate('dueDate', 'Provide a due date, a due mileage, or both');
  }
  next();
});

module.exports = mongoose.model('Reminder', reminderSchema);
