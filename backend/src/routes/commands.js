const router = require('express').Router();
const { query } = require('express-validator');
const ctrl = require('../controllers/commandController');
const validate = require('../middleware/validate');
const { auth } = require('../middleware/auth');

router.get('/', auth, query('limit').optional().isInt({ min: 1, max: 200 }), validate, ctrl.list);

module.exports = router;
