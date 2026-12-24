const router = require('express').Router();
const { body, param } = require('express-validator');
const ctrl = require('../controllers/userController');
const validate = require('../middleware/validate');
const { auth, role } = require('../middleware/auth');

const motDePasse = (champ) =>
  body(champ)
    .isString()
    .isLength({ min: 8, max: 100 })
    .matches(/[A-Za-z]/)
    .matches(/\d/)
    .withMessage('8 caracteres minimum avec lettres et chiffres');

router.use(auth, role('ADMIN'));

router.get('/', ctrl.list);

router.post(
  '/',
  body('name').isString().trim().isLength({ min: 2, max: 80 }),
  body('email').isEmail().trim().toLowerCase(),
  motDePasse('password'),
  body('role').optional().isIn(['ADMIN', 'USER']),
  validate,
  ctrl.create
);

router.put(
  '/:id',
  param('id').isMongoId(),
  body('name').optional().isString().trim().isLength({ min: 2, max: 80 }),
  body('role').optional().isIn(['ADMIN', 'USER']),
  body('active').optional().isBoolean(),
  body('password').optional().isString().isLength({ min: 8, max: 100 }).matches(/[A-Za-z]/).matches(/\d/),
  validate,
  ctrl.update
);

router.delete('/:id', param('id').isMongoId(), validate, ctrl.remove);

module.exports = router;
