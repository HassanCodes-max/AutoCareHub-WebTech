const router = require('express').Router();
const ctrl = require('../controllers/profileController');
const { protect } = require('../middleware/auth');
const validate = require('../middleware/validate');
const v = require('./validators');
const { imageUpload } = require('../middleware/upload');
const { uploadLimiter } = require('../middleware/rateLimiter');

router.use(protect);
router.get('/', ctrl.getProfile);
router.put('/', v.profile.update, validate, ctrl.updateProfile);
router.put('/password', v.profile.password, validate, ctrl.changePassword);
router.put('/avatar', uploadLimiter, imageUpload, ctrl.uploadAvatar);
router.delete('/avatar', ctrl.removeAvatar);
router.put('/notifications', v.profile.notifications, validate, ctrl.updateNotifications);

module.exports = router;
