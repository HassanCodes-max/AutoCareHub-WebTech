const router = require('express').Router();
const ctrl = require('../controllers/vehicleController');
const { protect } = require('../middleware/auth');
const validate = require('../middleware/validate');
const v = require('./validators');

router.use(protect);
router.route('/').get(ctrl.listVehicles).post(v.vehicle.create, validate, ctrl.createVehicle);
router
  .route('/:id')
  .get(v.idParam(), validate, ctrl.getVehicle)
  .put(v.idParam(), v.vehicle.update, validate, ctrl.updateVehicle)
  .delete(v.idParam(), validate, ctrl.deleteVehicle);

module.exports = router;
