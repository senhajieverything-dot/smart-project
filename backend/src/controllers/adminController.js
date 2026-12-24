const User = require('../models/User');
const Parcel = require('../models/Parcel');
const Device = require('../models/Device');
const Alert = require('../models/Alert');
const Command = require('../models/Command');
const Cycle = require('../models/Cycle');
const Measurement = require('../models/Measurement');
const AuditLog = require('../models/AuditLog');

exports.audit = async (req, res) => {
  const limit = Math.min(parseInt(req.query.limit) || 100, 500);
  res.json(await AuditLog.find().sort({ createdAt: -1 }).limit(limit));
};

exports.stats = async (req, res) => {
  const depuis = new Date(Date.now() - 24 * 3600e3);

  const [users, parcels, devices, online, alertesOuvertes, mesures24h, commandes, repartitionSol, parSource, dureeParParcelle] =
    await Promise.all([
      User.countDocuments(),
      Parcel.countDocuments(),
      Device.countDocuments(),
      Device.countDocuments({ status: 'online' }),
      Alert.countDocuments({ status: { $in: ['OPEN', 'ACK'] } }),
      Measurement.countDocuments({ timestamp: { $gte: depuis } }),
      Command.aggregate([{ $group: { _id: '$status', count: { $sum: 1 } } }]),
      Measurement.aggregate([
        { $match: { timestamp: { $gte: depuis } } },
        { $bucket: { groupBy: '$soilMoisture', boundaries: [0, 25, 50, 75, 101], default: 'autre', output: { count: { $sum: 1 } } } }
      ]),
      Measurement.aggregate([
        { $match: { timestamp: { $gte: depuis } } },
        { $group: { _id: '$meta.source', count: { $sum: 1 } } }
      ]),
      Cycle.aggregate([
        { $match: { durationSec: { $gt: 0 } } },
        { $group: { _id: '$parcelId', cycles: { $sum: 1 }, totalSec: { $sum: '$durationSec' } } },
        { $lookup: { from: 'parcels', localField: '_id', foreignField: '_id', as: 'parcel' } },
        { $project: { _id: 0, parcel: { $arrayElemAt: ['$parcel.name', 0] }, cycles: 1, totalSec: 1 } }
      ])
    ]);

  res.json({ users, parcels, devices, online, alertesOuvertes, mesures24h, commandes, repartitionSol, parSource, dureeParParcelle });
};
