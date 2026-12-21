const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');
const { ROLES } = require('../utils/constants');

const SALT_ROUNDS = 12;

const userSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: [true, 'Name is required'],
      trim: true,
      minlength: [2, 'Name must be at least 2 characters'],
      maxlength: [60, 'Name cannot exceed 60 characters'],
    },
    email: {
      type: String,
      required: [true, 'Email is required'],
      unique: true,
      lowercase: true,
      trim: true,
      match: [/^\S+@\S+\.\S+$/, 'Please provide a valid email address'],
    },
    password: {
      type: String,
      required: [true, 'Password is required'],
      minlength: [8, 'Password must be at least 8 characters'],
      select: false,
    },
    role: { type: String, enum: Object.values(ROLES), default: ROLES.OWNER },
    // Stored in international E.164 format, e.g. +923001234567 (older accounts may hold free text).
    phone: { type: String, trim: true, maxlength: 20, default: '' },
    city: { type: String, trim: true, maxlength: 60, default: '' },
    avatarUrl: { type: String, trim: true, maxlength: 500, default: '' },
    // Storage key of an uploaded profile photo (empty when the photo is an external URL or none).
    avatarFile: { type: String, default: '', select: false },
    notifications: {
      emailReminders: { type: Boolean, default: true },
      // How many days before a dated reminder the advance email is sent (0 = only on the due date).
      daysBefore: { type: Number, min: 0, max: 30, default: 3 },
      // IANA timezone used to decide which calendar day it is for this user.
      timezone: { type: String, trim: true, maxlength: 60, default: 'Asia/Karachi' },
    },
    isActive: { type: Boolean, default: true },
    tokenVersion: { type: Number, default: 0, select: false },
    lastLoginAt: { type: Date },
  },
  { timestamps: true }
);

userSchema.index({ role: 1, isActive: 1 });
userSchema.index({ createdAt: -1 });

userSchema.pre('save', async function hashPassword() {
  if (!this.isModified('password')) return;
  this.password = await bcrypt.hash(this.password, SALT_ROUNDS);
});

userSchema.methods.matchPassword = function matchPassword(candidate) {
  return bcrypt.compare(candidate, this.password);
};

userSchema.set('toJSON', {
  transform(doc, ret) {
    delete ret.password;
    delete ret.tokenVersion;
    delete ret.avatarFile;
    delete ret.__v;
    return ret;
  },
});

module.exports = mongoose.model('User', userSchema);
