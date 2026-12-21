const router = require('express').Router();
const asyncHandler = require('../utils/asyncHandler');
const ApiError = require('../utils/ApiError');
const { findImage, openImageStream } = require('../services/storage/imageStore');

// GET /api/files/:key - public, because <img> tags cannot send the login token.
// Keys are 128-bit random values, so a file is only reachable through the URL it was given.
router.get(
  '/:key',
  asyncHandler(async (req, res) => {
    const file = await findImage(req.params.key);
    if (!file) throw new ApiError(404, 'File not found.');

    // A key always points to the same bytes (a replacement gets a new key), so caching is safe.
    res.set({
      'Content-Type': file.metadata?.contentType || 'application/octet-stream',
      'Content-Length': String(file.length),
      'Cache-Control': 'public, max-age=31536000, immutable',
      'Content-Disposition': 'inline',
      'Cross-Origin-Resource-Policy': 'cross-origin',
    });
    openImageStream(file)
      .on('error', () => res.destroy())
      .pipe(res);
  })
);

module.exports = router;
