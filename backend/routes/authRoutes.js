const router = require('express').Router();
const ctrl = require('../controllers/authController');
const { protect } = require('../middleware/auth');
const validate = require('../middleware/validate');
const { authLimiter } = require('../middleware/rateLimiter');
const v = require('./validators');

router.post('/register', authLimiter, v.auth.register, validate, ctrl.register);
router.post('/login', authLimiter, v.auth.login, validate, ctrl.login);
router.post('/logout', protect, ctrl.logout);
router.get('/me', protect, ctrl.me);

module.exports = router;
