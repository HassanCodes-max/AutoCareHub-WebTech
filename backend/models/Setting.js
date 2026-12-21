const mongoose = require('mongoose');

/**
 * Site-wide settings managed by administrators. One document per key; currently only
 * "branding" (logo and landing-page hero image). Image files live in GridFS; this document
 * stores their public URL and storage key.
 */
const settingSchema = new mongoose.Schema(
  {
    key: { type: String, required: true, unique: true, trim: true },
    logoUrl: { type: String, default: '' },
    logoFile: { type: String, default: '' },
    heroImageUrl: { type: String, default: '' },
    heroImageFile: { type: String, default: '' },
    updatedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User', default: null },
  },
  { timestamps: true }
);

module.exports = mongoose.model('Setting', settingSchema);
