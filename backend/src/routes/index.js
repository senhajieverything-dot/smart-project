const router = require('express').Router();

router.get('/health', (req, res) => res.json({ status: 'ok' }));

router.use('/auth', require('./auth'));
router.use('/users', require('./users'));
router.use('/devices', require('./devices'));
router.use('/parcels', require('./parcels'));
router.use('/commands', require('./commands'));
router.use('/alerts', require('./alerts'));
router.use('/admin', require('./admin'));

module.exports = router;
