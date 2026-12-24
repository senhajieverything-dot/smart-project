const jwt = require('jsonwebtoken');
const User = require('../models/User');
const { jwtSecret } = require('../config/env');

exports.auth = async (req, res, next) => {
  const entete = req.headers.authorization || '';
  const token = entete.startsWith('Bearer ') ? entete.slice(7) : null;
  if (!token) return res.status(401).json({ error: 'Token manquant' });

  let payload;
  try {
    payload = jwt.verify(token, jwtSecret, { algorithms: ['HS256'] });
  } catch (e) {
    return res.status(401).json({ error: 'Token invalide ou expire' });
  }

  const user = await User.findById(payload.id);
  if (!user || !user.active) return res.status(401).json({ error: 'Compte introuvable ou desactive' });

  req.user = user;
  next();
};

exports.role = (...roles) => (req, res, next) => {
  if (!roles.includes(req.user.role)) return res.status(403).json({ error: 'Acces interdit' });
  next();
};
