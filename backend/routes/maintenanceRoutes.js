const router = require('express').Router();
const ctrl = require('../controllers/maintenanceController');
const { protect } = require('../middleware/auth');
const validate = require('../middleware/validate');
const v = require('./validators');

router.use(protect);
router
  .route('/')
  .get(v.optionalIdQuery('vehicle'), v.listQuery, validate, ctrl.listRecords)
  .post(v.maintenance.create, validate, ctrl.createRecord);
router
  .route('/:id')
  .get(v.idParam(), validate, ctrl.getRecord)
  .put(v.idParam(), v.maintenance.update, validate, ctrl.updateRecord)
  .delete(v.idParam(), validate, ctrl.deleteRecord);

module.exports = router;
