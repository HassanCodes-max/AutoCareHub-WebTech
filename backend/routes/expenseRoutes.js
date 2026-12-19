const router = require('express').Router();
const { query } = require('express-validator');
const ctrl = require('../controllers/expenseController');
const { protect } = require('../middleware/auth');
const validate = require('../middleware/validate');
const v = require('./validators');

router.use(protect);
router.get(
  '/summary',
  v.optionalIdQuery('vehicle'),
  query('year').optional({ values: 'falsy' }).isInt({ min: 1950, max: 2100 }).withMessage('Invalid year.'),
  validate,
  ctrl.getSummary
);
router
  .route('/')
  .get(v.optionalIdQuery('vehicle'), v.listQuery, validate, ctrl.listExpenses)
  .post(v.expense.create, validate, ctrl.createExpense);
router
  .route('/:id')
  .put(v.idParam(), v.expense.update, validate, ctrl.updateExpense)
  .delete(v.idParam(), validate, ctrl.deleteExpense);

module.exports = router;
