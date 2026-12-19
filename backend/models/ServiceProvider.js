const mongoose = require('mongoose');
const { PROVIDER_CATEGORIES } = require('../utils/constants');

const reviewSchema = new mongoose.Schema(
  {
    user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    userName: { type: String, trim: true, maxlength: 60 },
    rating: { type: Number, required: true, min: 1, max: 5 },
    comment: { type: String, trim: true, maxlength: 500, default: '' },
  },
  { timestamps: true }
);

const serviceProviderSchema = new mongoose.Schema(
  {
    name: { type: String, required: [true, 'Provider name is required'], trim: true, maxlength: 100 },
    description: { type: String, trim: true, maxlength: 1000, default: '' },
    categories: {
      type: [{ type: String, enum: PROVIDER_CATEGORIES }],
      validate: [(v) => v.length > 0, 'Select at least one category'],
    },
    services: [{ type: String, trim: true, maxlength: 80 }],
    phone: { type: String, trim: true, maxlength: 30, default: '' },
    email: { type: String, trim: true, lowercase: true, maxlength: 100, default: '' },
    website: { type: String, trim: true, maxlength: 200, default: '' },
    address: { type: String, required: [true, 'Address is required'], trim: true, maxlength: 200 },
    area: { type: String, trim: true, maxlength: 60, default: '' },
    city: { type: String, required: [true, 'City is required'], trim: true, maxlength: 60 },
    location: {
      lat: { type: Number, min: -90, max: 90 },
      lng: { type: Number, min: -180, max: 180 },
    },
    operatingHours: [
      {
        _id: false,
        days: { type: String, trim: true, maxlength: 40 },
        hours: { type: String, trim: true, maxlength: 40 },
      },
    ],
    isActive: { type: Boolean, default: true },
    isVerified: { type: Boolean, default: false },
    reviews: [reviewSchema],
    averageRating: { type: Number, default: 0 },
    reviewCount: { type: Number, default: 0 },
    createdBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
  },
  { timestamps: true }
);

serviceProviderSchema.index({ isActive: 1, city: 1 });
serviceProviderSchema.index({ categories: 1 });

serviceProviderSchema.methods.recalculateRating = function recalculateRating() {
  this.reviewCount = this.reviews.length;
  const sum = this.reviews.reduce((acc, r) => acc + r.rating, 0);
  this.averageRating = this.reviewCount ? Math.round((sum / this.reviewCount) * 10) / 10 : 0;
};

module.exports = mongoose.model('ServiceProvider', serviceProviderSchema);
