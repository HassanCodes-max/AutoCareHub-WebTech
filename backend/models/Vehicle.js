const mongoose = require('mongoose');
const { VEHICLE_TYPES, FUEL_TYPES, TRANSMISSIONS } = require('../utils/constants');

const currentYear = new Date().getFullYear();

const vehicleSchema = new mongoose.Schema(
  {
    owner: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    make: { type: String, required: [true, 'Make is required'], trim: true, maxlength: 40 },
    model: { type: String, required: [true, 'Model is required'], trim: true, maxlength: 40 },
    year: {
      type: Number,
      required: [true, 'Manufacturing year is required'],
      min: [1950, 'Year must be 1950 or later'],
      max: [currentYear + 1, `Year cannot be after ${currentYear + 1}`],
    },
    registrationNumber: {
      type: String,
      required: [true, 'Registration number is required'],
      trim: true,
      uppercase: true,
      maxlength: 20,
    },
    vehicleType: { type: String, enum: VEHICLE_TYPES, required: true, default: 'Car' },
    fuelType: { type: String, enum: FUEL_TYPES, required: true, default: 'Petrol' },
    transmission: { type: String, enum: TRANSMISSIONS, required: true, default: 'Manual' },
    currentMileage: { type: Number, required: true, min: [0, 'Mileage cannot be negative'], default: 0 },
    color: { type: String, trim: true, maxlength: 30, default: '' },
    imageUrl: { type: String, trim: true, maxlength: 500, default: '' },
    // Storage key of an uploaded photo (empty when imageUrl is an external link or there is no photo).
    imageFile: { type: String, default: '' },
    purchaseDate: { type: Date },
    notes: { type: String, trim: true, maxlength: 1000, default: '' },
  },
  { timestamps: true }
);

// The same registration number cannot be added twice by one owner.
vehicleSchema.index({ owner: 1, registrationNumber: 1 }, { unique: true });
vehicleSchema.index({ vehicleType: 1 });

module.exports = mongoose.model('Vehicle', vehicleSchema);
