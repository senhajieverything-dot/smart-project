const Parcel = require('../models/Parcel');
const Device = require('../models/Device');
const User = require('../models/User');
const Measurement = require('../models/Measurement');
const audit = require('../services/audit');
const { parcelFilter, getParcel } = require('../services/access');
const { sendCommand, sendConfig } = require('../services/commandService');

async function enrichir(parcel, estAdmin) {
  const device = await Device.findOne({ deviceId: parcel.deviceId });
  const latest = await Measurement.findOne({ 'meta.parcelId': parcel._id }).sort({ timestamp: -1 });
  const obj = parcel.toObject();
  if (!estAdmin) delete obj.users;
  return { ...obj, device, latest };
}

function seuilsValides(min, max) {
  return min >= 0 && max <= 100 && max - min >= 5;
}

exports.list = async (req, res) => {
  const estAdmin = req.user.role === 'ADMIN';
  let requete = Parcel.find(parcelFilter(req.user)).sort({ name: 1 });
  if (estAdmin) requete = requete.populate('users', 'name email');
  const parcels = await requete;
  res.json(await Promise.all(parcels.map((p) => enrichir(p, estAdmin))));
};

exports.get = async (req, res) => {
  const parcel = await getParcel(req, res);
  if (!parcel) return;
  if (req.user.role === 'ADMIN') await parcel.populate('users', 'name email');
  res.json(await enrichir(parcel, req.user.role === 'ADMIN'));
};

exports.create = async (req, res) => {
  const { name, deviceId, soilMin, soilMax, tempMax, users, gainPerMin } = req.body;

  if (!(await Device.exists({ deviceId }))) return res.status(400).json({ error: 'Equipement inconnu' });
  const min = soilMin ?? 35;
  const max = soilMax ?? 60;
  if (!seuilsValides(min, max)) return res.status(400).json({ error: 'Seuils invalides (0-100, ecart minimum 5)' });

  const ids = users || [];
  if ((await User.countDocuments({ _id: { $in: ids } })) !== ids.length) {
    return res.status(400).json({ error: 'Utilisateur inconnu' });
  }

  const parcel = await Parcel.create({ name, deviceId, soilMin: min, soilMax: max, tempMax, users: ids, gainPerMin });
  await audit.log(req, 'CREATE_PARCEL', name, { deviceId });
  await sendConfig(parcel);
  res.status(201).json(parcel);
};

exports.update = async (req, res) => {
  const parcel = await Parcel.findById(req.params.id);
  if (!parcel) return res.status(404).json({ error: 'Parcelle introuvable' });

  const { name, soilMin, soilMax, tempMax, mode, users, gainPerMin } = req.body;
  const avant = { soilMin: parcel.soilMin, soilMax: parcel.soilMax, mode: parcel.mode };

  if (name !== undefined) parcel.name = name;
  if (soilMin !== undefined) parcel.soilMin = soilMin;
  if (soilMax !== undefined) parcel.soilMax = soilMax;
  if (tempMax !== undefined) parcel.tempMax = tempMax;
  if (mode !== undefined) parcel.mode = mode;
  if (gainPerMin !== undefined) parcel.gainPerMin = gainPerMin;
  if (users !== undefined) {
    if ((await User.countDocuments({ _id: { $in: users } })) !== users.length) {
      return res.status(400).json({ error: 'Utilisateur inconnu' });
    }
    parcel.users = users;
  }
  if (!seuilsValides(parcel.soilMin, parcel.soilMax)) {
    return res.status(400).json({ error: 'Seuils invalides (0-100, ecart minimum 5)' });
  }

  await parcel.save();
  await audit.log(req, 'UPDATE_PARCEL', parcel.name, req.body);

  // previent l'ESP32 si seuils ou mode ont change
  try {
    if (parcel.soilMin !== avant.soilMin || parcel.soilMax !== avant.soilMax) {
      await sendCommand(parcel, req.user._id, 'THRESHOLDS', { soilMin: parcel.soilMin, soilMax: parcel.soilMax });
    }
    if (parcel.mode !== avant.mode) {
      await sendCommand(parcel, req.user._id, 'MODE', { value: parcel.mode });
    }
  } catch (e) {
    console.warn('Commande non envoyee:', e.message);
  }

  res.json(parcel);
};

exports.remove = async (req, res) => {
  const parcel = await Parcel.findById(req.params.id);
  if (!parcel) return res.status(404).json({ error: 'Parcelle introuvable' });
  await parcel.deleteOne();
  await audit.log(req, 'DELETE_PARCEL', parcel.name);
  res.status(204).end();
};
