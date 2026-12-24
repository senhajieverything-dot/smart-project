const router = require('express').Router();
const { body } = require('express-validator');
const ctrl = require('../controllers/authController');
const validate = require('../middleware/validate');
const { auth } = require('../middleware/auth');
const { login } = require('../middleware/rateLimit');

router.post(
  '/login',
  login,
  body('email').isEmail().trim().toLowerCase(),
  body('password').isString().isLength({ min: 1, max: 100 }),
  validate,
  ctrl.login
);

router.get('/me', auth, ctrl.me);

router.put(
  '/me',
  auth,
  body('name').optional().isString().trim().isLength({ min: 2, max: 80 }),
  body('alerts').optional().isBoolean(),
  validate,
  ctrl.updateMe
);

module.exports = router;
