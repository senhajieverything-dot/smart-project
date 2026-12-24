const User = require('../models/User');
const Parcel = require('../models/Parcel');
const { hash } = require('../services/password');
const audit = require('../services/audit');

exports.list = async (req, res) => {
  res.json(await User.find().sort({ createdAt: -1 }));
};

exports.create = async (req, res) => {
  const { name, email, password, role } = req.body;
  const user = await User.create({ name, email, password: await hash(password), role: role || 'USER' });
  await audit.log(req, 'CREATE_USER', email, { role: user.role });
  res.status(201).json(user);
};

exports.update = async (req, res) => {
  const user = await User.findById(req.params.id).select('+password');
  if (!user) return res.status(404).json({ error: 'Utilisateur introuvable' });

  const { name, role, active, password } = req.body;
  const moiMeme = user._id.equals(req.user._id);
  if (moiMeme && ((role && role !== user.role) || active === false)) {
    return res.status(400).json({ error: 'Vous ne pouvez pas changer votre propre role ou desactiver votre compte' });
  }

  if (name !== undefined) user.name = name;
  if (role) user.role = role;
  if (active !== undefined) user.active = active;
  if (password) user.password = await hash(password);
  await user.save();

  await audit.log(req, 'UPDATE_USER', user.email, { role: user.role, active: user.active });
  res.json(user);
};

exports.remove = async (req, res) => {
  const user = await User.findById(req.params.id);
  if (!user) return res.status(404).json({ error: 'Utilisateur introuvable' });
  if (user._id.equals(req.user._id)) return res.status(400).json({ error: 'Vous ne pouvez pas supprimer votre compte' });

  await user.deleteOne();
  await Parcel.updateMany({}, { $pull: { users: user._id } });
  await audit.log(req, 'DELETE_USER', user.email);
  res.status(204).end();
};
