const router = require('express').Router();
const { query } = require('express-validator');
const ctrl = require('../controllers/adminController');
const validate = require('../middleware/validate');
const { auth, role } = require('../middleware/auth');

router.use(auth, role('ADMIN'));

router.get('/audit', query('limit').optional().isInt({ min: 1, max: 500 }), validate, ctrl.audit);
router.get('/stats', ctrl.stats);

module.exports = router;
