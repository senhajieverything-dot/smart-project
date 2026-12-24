const router = require('express').Router();
const { body, param, query } = require('express-validator');
const parcels = require('../controllers/parcelController');
const data = require('../controllers/dataController');
const commands = require('../controllers/commandController');
const validate = require('../middleware/validate');
const { auth, role } = require('../middleware/auth');

const id = param('id').isMongoId();

const champsParcelle = [
  body('soilMin').optional().isInt({ min: 0, max: 100 }).toInt(),
  body('soilMax').optional().isInt({ min: 0, max: 100 }).toInt(),
  body('tempMax').optional().isFloat({ min: 0, max: 80 }).toFloat(),
  body('gainPerMin').optional().isFloat({ min: 0.5, max: 50 }).toFloat(),
  body('users').optional().isArray({ max: 50 }),
  body('users.*').isMongoId()
];

router.use(auth);

router.get('/', parcels.list);

router.post(
  '/',
  role('ADMIN'),
  body('name').isString().trim().isLength({ min: 2, max: 80 }),
  body('deviceId').matches(/^[\w-]{3,40}$/),
  ...champsParcelle,
  validate,
  parcels.create
);

router.get('/:id', id, validate, parcels.get);

router.put(
  '/:id',
  role('ADMIN'),
  id,
  body('name').optional().isString().trim().isLength({ min: 2, max: 80 }),
  body('mode').optional().isIn(['AUTO', 'MANUAL']),
  ...champsParcelle,
  validate,
  parcels.update
);

router.delete('/:id', role('ADMIN'), id, validate, parcels.remove);

router.get('/:id/latest', id, validate, data.latest);
router.get('/:id/measurements', id, query('limit').optional().isInt({ min: 1, max: 500 }), validate, data.measurements);
router.get('/:id/history', id, query('period').optional().isIn(['5m', '15m', '1h', '24h', '7d', '30d']), validate, data.history);
router.get('/:id/cycles', id, validate, data.cycles);
router.get('/:id/recommendation', id, validate, data.recommendation);

router.post(
  '/:id/commands',
  id,
  body('action').isIn(['PUMP', 'MODE']),
  body('value')
    .isString()
    .custom((v, { req }) => {
      const permis = req.body.action === 'PUMP' ? ['ON', 'OFF'] : ['AUTO', 'MANUAL'];
      if (!permis.includes(v)) throw new Error('Valeur invalide pour cette action');
      return true;
    }),
  validate,
  commands.create
);

module.exports = router;
