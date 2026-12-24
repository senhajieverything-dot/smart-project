const Alert = require('../models/Alert');
const Parcel = require('../models/Parcel');
const audit = require('../services/audit');
const { parcelFilter } = require('../services/access');

exports.list = async (req, res) => {
  const parcels = await Parcel.find(parcelFilter(req.user)).select('_id');
  const filtre = { parcelId: { $in: parcels.map((p) => p._id) } };
  if (req.query.status) filtre.status = req.query.status;
  res.json(await Alert.find(filtre).sort({ createdAt: -1 }).limit(100).populate('parcelId', 'name'));
};

exports.acknowledge = async (req, res) => {
  const alerte = await Alert.findById(req.params.id);
  if (!alerte) return res.status(404).json({ error: 'Alerte introuvable' });

  const autorise = await Parcel.exists({ _id: alerte.parcelId, ...parcelFilter(req.user) });
  if (!autorise) return res.status(403).json({ error: 'Alerte non autorisee' });

  if (alerte.status === 'OPEN') {
    alerte.status = 'ACK';
    alerte.ackBy = req.user._id;
    await alerte.save();
    await audit.log(req, 'ACK_ALERT', alerte.type);
  }
  res.json(alerte);
};
