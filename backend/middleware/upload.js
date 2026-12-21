const multer = require('multer');
const ApiError = require('../utils/ApiError');
const { env } = require('../config/env');

/**
 * Accepts exactly one image in the multipart field "image" and keeps it in memory.
 * The browser-supplied MIME type and file name are NOT trusted: the first bytes of the
 * file are checked against the PNG, JPEG and WebP signatures. SVG is deliberately not
 * accepted because an SVG file can carry scripts.
 */

const MAX_BYTES = env.uploads.maxImageMb * 1024 * 1024;

const parser = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: MAX_BYTES, files: 1, fields: 5 },
}).single('image');

function detectImageType(buf) {
  if (!buf || buf.length < 12) return null;
  if (buf[0] === 0x89 && buf[1] === 0x50 && buf[2] === 0x4e && buf[3] === 0x47 && buf[4] === 0x0d && buf[5] === 0x0a) {
    return 'image/png';
  }
  if (buf[0] === 0xff && buf[1] === 0xd8 && buf[2] === 0xff) return 'image/jpeg';
  if (buf.toString('ascii', 0, 4) === 'RIFF' && buf.toString('ascii', 8, 12) === 'WEBP') return 'image/webp';
  return null;
}

function imageUpload(req, res, next) {
  parser(req, res, (err) => {
    if (err) {
      if (err.code === 'LIMIT_FILE_SIZE') {
        return next(new ApiError(413, `The image is too large. The maximum size is ${env.uploads.maxImageMb} MB.`, { code: 'FILE_TOO_LARGE' }));
      }
      if (err.code === 'LIMIT_UNEXPECTED_FILE' || err.code === 'LIMIT_FILE_COUNT') {
        return next(new ApiError(400, 'Upload a single image in the "image" field.', { code: 'INVALID_UPLOAD' }));
      }
      return next(new ApiError(400, 'The upload could not be read. Please try again.', { code: 'INVALID_UPLOAD' }));
    }
    if (!req.file) return next(new ApiError(400, 'Choose an image to upload.', { code: 'NO_FILE' }));

    const type = detectImageType(req.file.buffer);
    if (!type) {
      return next(new ApiError(415, 'Only PNG, JPG/JPEG and WebP images are supported.', { code: 'UNSUPPORTED_FILE_TYPE' }));
    }
    req.file.detectedType = type;
    return next();
  });
}

module.exports = { imageUpload, detectImageType, MAX_BYTES };
