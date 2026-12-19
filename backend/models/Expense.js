const mongoose = require('mongoose');
const { EXPENSE_CATEGORIES } = require('../utils/constants');

const expenseSchema = new mongoose.Schema(
  {
    owner: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    vehicle: { type: mongoose.Schema.Types.ObjectId, ref: 'Vehicle', required: [true, 'Vehicle is required'] },
    category: { type: String, enum: EXPENSE_CATEGORIES, required: [true, 'Category is required'] },
    amount: { type: Number, required: [true, 'Amount is required'], min: [0, 'Amount cannot be negative'] },
    date: { type: Date, required: [true, 'Date is required'] },
    description: { type: String, trim: true, maxlength: 300, default: '' },
    // Set when the expense was generated from a maintenance record (prevents double counting).
    maintenanceRecord: { type: mongoose.Schema.Types.ObjectId, ref: 'MaintenanceRecord', default: null },
  },
  { timestamps: true }
);

expenseSchema.index({ owner: 1, date: -1 });
expenseSchema.index({ owner: 1, vehicle: 1, category: 1 });
expenseSchema.index(
  { maintenanceRecord: 1 },
  { unique: true, partialFilterExpression: { maintenanceRecord: { $type: 'objectId' } } }
);

module.exports = mongoose.model('Expense', expenseSchema);
