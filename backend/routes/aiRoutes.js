const router = require('express').Router();
const ctrl = require('../controllers/aiController');
const { protect } = require('../middleware/auth');
const validate = require('../middleware/validate');
const { aiLimiter } = require('../middleware/rateLimiter');
const v = require('./validators');

router.use(protect);
router.get('/status', ctrl.getStatus);
router.post('/chat', aiLimiter, v.ai.chat, validate, ctrl.chat);
router.route('/conversations').get(ctrl.listConversations).delete(ctrl.clearConversations);
router
  .route('/conversations/:id')
  .get(v.idParam(), validate, ctrl.getConversation)
  .delete(v.idParam(), validate, ctrl.deleteConversation);

module.exports = router;
