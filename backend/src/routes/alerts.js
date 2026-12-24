const router = require('express').Router();
const { param, query } = require('express-validator');
const ctrl = require('../controllers/alertController');
const validate = require('../middleware/validate');
const { auth } = require('../middleware/auth');

router.use(auth);

router.get('/', query('status').optional().isIn(['OPEN', 'ACK', 'CLOSED']), validate, ctrl.list);
router.patch('/:id/ack', param('id').isMongoId(), validate, ctrl.acknowledge);

module.exports = router;
