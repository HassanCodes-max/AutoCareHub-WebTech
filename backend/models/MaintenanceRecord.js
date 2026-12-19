const mongoose = require('mongoose');
const { SERVICE_TYPES } = require('../utils/constants');

const maintenanceRecordSchema = new mongoose.Schema(
  {
    owner: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    vehicle: { type: mongoose.Schema.Types.ObjectId, ref: 'Vehicle', required: [true, 'Vehicle is required'] },
    serviceType: { type: String, enum: SERVICE_TYPES, required: [true, 'Service type is required'] },
    description: { type: String, trim: true, maxlength: 1000, default: '' },
    serviceDate: { type: Date, required: [true, 'Service date is required'] },
    mileageAtService: { type: Number, min: [0, 'Mileage cannot be negative'], default: 0 },
    workshopName: { type: String, trim: true, maxlength: 100, default: '' },
    provider: { type: mongoose.Schema.Types.ObjectId, ref: 'ServiceProvider', default: null },
    partsReplaced: [{ type: String, trim: true, maxlength: 80 }],
    laborCost: { type: Number, min: [0, 'Labor cost cannot be negative'], default: 0 },
    partsCost: { type: Number, min: [0, 'Parts cost cannot be negative'], default: 0 },
    totalCost: { type: Number, min: 0, default: 0 },
    nextServiceDate: { type: Date, default: null },
    nextServiceMileage: { type: Number, min: 0, default: null },
    notes: { type: String, trim: true, maxlength: 1000, default: '' },
  },
  { timestamps: true }
);

maintenanceRecordSchema.index({ owner: 1, vehicle: 1, serviceDate: -1 });
maintenanceRecordSchema.index({ serviceType: 1 });

// Total cost is always derived on the server so the client cannot send an inconsistent value.
maintenanceRecordSchema.pre('validate', function computeTotal(next) {
  this.totalCost = (Number(this.laborCost) || 0) + (Number(this.partsCost) || 0);
  next();
});

module.exports = mongoose.model('MaintenanceRecord', maintenanceRecordSchema);
