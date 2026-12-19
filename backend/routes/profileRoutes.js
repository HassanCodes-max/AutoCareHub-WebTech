const router = require('express').Router();
const ctrl = require('../controllers/profileController');
const { protect } = require('../middleware/auth');
const validate = require('../middleware/validate');
const v = require('./validators');

router.use(protect);
router.get('/', ctrl.getProfile);
router.put('/', v.profile.update, validate, ctrl.updateProfile);
router.put('/password', v.profile.password, validate, ctrl.changePassword);

module.exports = router;
