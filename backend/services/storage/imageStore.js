const crypto = require('crypto');
const mongoose = require('mongoose');

/**
 * Image storage backed by MongoDB GridFS (bucket "images").
 *
 * Why GridFS: the app is hosted on a platform whose local disk is wiped on every deploy,
 * and it already has a MongoDB database. GridFS stores each file in 255 KB chunks in the
 * same database, so uploads survive restarts without another paid service or new secrets.
 *
 * Every file gets a random 32-character key. Public URLs look like /api/files/<key>, so a
 * file can only be fetched by someone who already knows its URL (keys cannot be guessed).
 */

const BUCKET = 'images';
const KEY_PATTERN = /^[a-f0-9]{32}$/;

function bucket() {
  return new mongoose.mongo.GridFSBucket(mongoose.connection.db, { bucketName: BUCKET });
}

function publicUrl(key) {
  return `/api/files/${key}`;
}

/**
 * @param {Buffer} buffer validated image bytes
 * @param {{ contentType: string, kind: 'avatar'|'vehicle'|'logo'|'hero', owner?: any }} meta
 * @returns {Promise<{ key: string, url: string, size: number }>}
 */
function saveImage(buffer, { contentType, kind, owner }) {
  const key = crypto.randomBytes(16).toString('hex');
  return new Promise((resolve, reject) => {
    const stream = bucket().openUploadStream(key, {
      metadata: { contentType, kind, owner: owner ? String(owner) : null },
    });
    stream.once('error', reject);
    stream.once('finish', () => resolve({ key, url: publicUrl(key), size: buffer.length }));
    stream.end(buffer);
  });
}

async function findImage(key) {
  if (!KEY_PATTERN.test(String(key || ''))) return null;
  const [file] = await bucket().find({ filename: key }).limit(1).toArray();
  return file || null;
}

function openImageStream(file) {
  return bucket().openDownloadStream(file._id);
}

/** Deletes the stored file for a key. Missing files are ignored (nothing to clean up). */
async function deleteImage(key) {
  if (!key) return;
  const file = await findImage(key);
  if (file) await bucket().delete(file._id);
}

/** Best-effort cleanup that never throws (used after a replacement has already been saved). */
function deleteImageQuietly(key) {
  deleteImage(key).catch((err) => console.warn(`[images] Could not delete ${key}: ${err.message}`));
}

module.exports = { saveImage, findImage, openImageStream, deleteImage, deleteImageQuietly, publicUrl, KEY_PATTERN };
