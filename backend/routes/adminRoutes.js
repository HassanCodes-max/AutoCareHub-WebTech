const router = require('express').Router();
const admin = require('../controllers/adminController');
const providers = require('../controllers/providerController');
const { protect, authorize } = require('../middleware/auth');
const validate = require('../middleware/validate');
const { ROLES } = require('../utils/constants');
const v = require('./validators');
const branding = require('../controllers/brandingController');
const email = require('../controllers/emailController');
const { imageUpload } = require('../middleware/upload');
const { uploadLimiter, emailTestLimiter, adminJobLimiter } = require('../middleware/rateLimiter');

router.use(protect, authorize(ROLES.ADMIN));

router.get('/stats', admin.getStats);

router.get('/users', admin.listUsers);
router.get('/users/:id', v.idParam(), validate, admin.getUser);
router.patch('/users/:id/status', v.idParam(), v.admin.status, validate, admin.setUserStatus);
router.patch('/users/:id/role', v.idParam(), v.admin.role, validate, admin.setUserRole);

router.get('/vehicles', admin.listVehicles);
router.get('/activity', admin.listActivity);

router
  .route('/providers')
  .get(providers.adminListProviders)
  .post(v.provider.create, validate, providers.createProvider);
router
  .route('/providers/:id')
  .get(v.idParam(), validate, providers.adminGetProvider)
  .put(v.idParam(), v.provider.update, validate, providers.updateProvider)
  .delete(v.idParam(), validate, providers.deleteProvider);
router.delete(
  '/providers/:id/reviews/:reviewId',
  v.idParam(),
  v.idParam('reviewId'),
  validate,
  providers.deleteReview
);

// Branding & appearance (logo and landing-page hero image)
router
  .route('/branding/:asset')
  .put(uploadLimiter, imageUpload, branding.uploadAsset)
  .delete(branding.resetAsset);

// Email reminders
router.get('/email/status', email.status);
router.post('/email/test', emailTestLimiter, email.sendTest);
router.post('/email/run', adminJobLimiter, email.runNow);

module.exports = router;
