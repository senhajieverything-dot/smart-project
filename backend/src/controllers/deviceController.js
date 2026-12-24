const Device = require('../models/Device');
const Parcel = require('../models/Parcel');
const audit = require('../services/audit');

exports.list = async (req, res) => {
  res.json(await Device.find().sort({ deviceId: 1 }));
};

exports.create = async (req, res) => {
  const { deviceId, name } = req.body;
  const device = await Device.create({ deviceId, name });
  await audit.log(req, 'CREATE_DEVICE', deviceId);
  res.status(201).json(device);
};

exports.update = async (req, res) => {
  const device = await Device.findById(req.params.id);
  if (!device) return res.status(404).json({ error: 'Equipement introuvable' });
  device.name = req.body.name;
  await device.save();
  await audit.log(req, 'UPDATE_DEVICE', device.deviceId);
  res.json(device);
};

exports.remove = async (req, res) => {
  const device = await Device.findById(req.params.id);
  if (!device) return res.status(404).json({ error: 'Equipement introuvable' });
  if (await Parcel.exists({ deviceId: device.deviceId })) {
    return res.status(409).json({ error: 'Equipement utilise par une parcelle' });
  }
  await device.deleteOne();
  await audit.log(req, 'DELETE_DEVICE', device.deviceId);
  res.status(204).end();
};
