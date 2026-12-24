const { rateLimit } = require('express-rate-limit');

exports.general = rateLimit({ windowMs: 60 * 1000, limit: 600 });

exports.login = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 15,
  message: { error: 'Trop de tentatives, reessayez plus tard' }
});
