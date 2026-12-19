const router = require('express').Router();
const ctrl = require('../controllers/dashboardController');
const { protect } = require('../middleware/auth');

router.get('/', protect, ctrl.getDashboard);

module.exports = router;
