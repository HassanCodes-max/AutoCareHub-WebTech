const router = require('express').Router();
const ctrl = require('../controllers/providerController');
const { protect } = require('../middleware/auth');
const validate = require('../middleware/validate');
const v = require('./validators');

// Browsing the directory is public; posting a review requires an account.
router.get('/', v.listQuery, validate, ctrl.listProviders);
router.get('/:id', v.idParam(), validate, ctrl.getProvider);
router.post('/:id/reviews', protect, v.idParam(), v.provider.review, validate, ctrl.addReview);

module.exports = router;
