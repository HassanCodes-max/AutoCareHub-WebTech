const router = require('express').Router();
const ctrl = require('../controllers/reminderController');
const { protect } = require('../middleware/auth');
const validate = require('../middleware/validate');
const v = require('./validators');

router.use(protect);
router
  .route('/')
  .get(v.optionalIdQuery('vehicle'), v.reminder.list, validate, ctrl.listReminders)
  .post(v.reminder.create, validate, ctrl.createReminder);
router
  .route('/:id')
  .put(v.idParam(), v.reminder.update, validate, ctrl.updateReminder)
  .delete(v.idParam(), validate, ctrl.deleteReminder);
router.patch('/:id/complete', v.idParam(), v.reminder.complete, validate, ctrl.setCompleted);

module.exports = router;
