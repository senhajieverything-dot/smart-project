const router = require('express').Router();
const { body, param } = require('express-validator');
const ctrl = require('../controllers/deviceController');
const validate = require('../middleware/validate');
const { auth, role } = require('../middleware/auth');

router.use(auth, role('ADMIN'));

router.get('/', ctrl.list);

router.post(
  '/',
  body('deviceId').matches(/^[\w-]{3,40}$/).withMessage('3 a 40 caracteres : lettres, chiffres, - et _'),
  body('name').isString().trim().isLength({ min: 2, max: 80 }),
  validate,
  ctrl.create
);

router.put('/:id', param('id').isMongoId(), body('name').isString().trim().isLength({ min: 2, max: 80 }), validate, ctrl.update);
router.delete('/:id', param('id').isMongoId(), validate, ctrl.remove);

module.exports = router;
