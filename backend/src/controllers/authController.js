const jwt = require('jsonwebtoken');
const User = require('../models/User');
const { compare } = require('../services/password');
const audit = require('../services/audit');
const { jwtSecret, jwtExpires } = require('../config/env');

exports.login = async (req, res) => {
  const { email, password } = req.body;
  const user = await User.findOne({ email }).select('+password');
  const ok = user && user.active && (await compare(password, user.password));

  if (!ok) {
    await audit.log(req, 'LOGIN_FAILED', email);
    return res.status(401).json({ error: 'Email ou mot de passe incorrect' });
  }

  const token = jwt.sign({ id: user._id, role: user.role }, jwtSecret, { expiresIn: jwtExpires });
  req.user = user;
  await audit.log(req, 'LOGIN', email);
  res.json({ token, user });
};

exports.me = (req, res) => res.json(req.user);

exports.updateMe = async (req, res) => {
  const { name, alerts } = req.body;
  if (name !== undefined) req.user.name = name;
  if (alerts !== undefined) req.user.preferences.alerts = alerts;
  await req.user.save();
  await audit.log(req, 'UPDATE_PROFILE', req.user.email);
  res.json(req.user);
};
