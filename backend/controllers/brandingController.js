const Setting = require('../models/Setting');
const ApiError = require('../utils/ApiError');
const asyncHandler = require('../utils/asyncHandler');
const { saveImage, deleteImageQuietly } = require('../services/storage/imageStore');
const { logActivity } = require('../utils/activity');

const KEY = 'branding';
// Maps the URL segment to the fields it controls.
const ASSETS = {
  logo: { url: 'logoUrl', file: 'logoFile', label: 'Logo' },
  hero: { url: 'heroImageUrl', file: 'heroImageFile', label: 'Hero image' },
};

function toPublic(doc) {
  return {
    logoUrl: doc?.logoUrl || '',
    heroImageUrl: doc?.heroImageUrl || '',
    updatedAt: doc?.updatedAt || null,
  };
}

function assetFor(req) {
  const asset = ASSETS[req.params.asset];
  if (!asset) throw new ApiError(404, 'Unknown branding asset. Use "logo" or "hero".');
  return asset;
}

// GET /api/branding  (public: every page needs the logo, including the login page)
exports.getBranding = asyncHandler(async (req, res) => {
  const doc = await Setting.findOne({ key: KEY }).lean();
  res.set('Cache-Control', 'no-cache');
  res.json({ success: true, data: toPublic(doc) });
});

// PUT /api/admin/branding/:asset  (multipart "image")
exports.uploadAsset = asyncHandler(async (req, res) => {
  const asset = assetFor(req);
  const saved = await saveImage(req.file.buffer, { contentType: req.file.detectedType, kind: req.params.asset, owner: req.user._id });

  const previous = await Setting.findOneAndUpdate(
    { key: KEY },
    { $set: { [asset.url]: saved.url, [asset.file]: saved.key, updatedBy: req.user._id } },
    { upsert: true, new: false }
  ).lean();
  if (previous?.[asset.file]) deleteImageQuietly(previous[asset.file]);

  logActivity(req, `admin.branding_${req.params.asset}_update`, { entity: 'Setting', details: asset.label });
  const doc = await Setting.findOne({ key: KEY }).lean();
  res.json({ success: true, message: `${asset.label} updated.`, data: toPublic(doc) });
});

// DELETE /api/admin/branding/:asset  - restores the built-in default.
exports.resetAsset = asyncHandler(async (req, res) => {
  const asset = assetFor(req);
  const previous = await Setting.findOneAndUpdate(
    { key: KEY },
    { $set: { [asset.url]: '', [asset.file]: '', updatedBy: req.user._id } },
    { upsert: true, new: false }
  ).lean();
  if (previous?.[asset.file]) deleteImageQuietly(previous[asset.file]);

  logActivity(req, `admin.branding_${req.params.asset}_reset`, { entity: 'Setting', details: asset.label });
  const doc = await Setting.findOne({ key: KEY }).lean();
  res.json({ success: true, message: `${asset.label} reset to the default.`, data: toPublic(doc) });
});
