const Measurement = require('../models/Measurement');
const Cycle = require('../models/Cycle');
const { getParcel } = require('../services/access');

const periodes = {
  '5m': { ms: 5 * 60e3, unit: 'second', bin: 5 },
  '15m': { ms: 15 * 60e3, unit: 'second', bin: 15 },
  '1h': { ms: 3600e3, unit: 'minute', bin: 1 },
  '24h': { ms: 24 * 3600e3, unit: 'minute', bin: 15 },
  '7d': { ms: 7 * 24 * 3600e3, unit: 'hour', bin: 1 },
  '30d': { ms: 30 * 24 * 3600e3, unit: 'hour', bin: 6 }
};

exports.latest = async (req, res) => {
  const parcel = await getParcel(req, res);
  if (!parcel) return;
  res.json(await Measurement.findOne({ 'meta.parcelId': parcel._id }).sort({ timestamp: -1 }));
};

exports.measurements = async (req, res) => {
  const parcel = await getParcel(req, res);
  if (!parcel) return;
  const limit = Math.min(parseInt(req.query.limit) || 100, 500);
  res.json(await Measurement.find({ 'meta.parcelId': parcel._id }).sort({ timestamp: -1 }).limit(limit));
};

// historique agrege : $match + $group ($dateTrunc) pour le filtre par periode
exports.history = async (req, res) => {
  const parcel = await getParcel(req, res);
  if (!parcel) return;

  const p = periodes[req.query.period || '24h'];
  const depuis = new Date(Date.now() - p.ms);

  const lignes = await Measurement.aggregate([
    { $match: { 'meta.parcelId': parcel._id, timestamp: { $gte: depuis } } },
    {
      $group: {
        _id: { $dateTrunc: { date: '$timestamp', unit: p.unit, binSize: p.bin } },
        temperature: { $avg: '$temperature' },
        airHumidity: { $avg: '$airHumidity' },
        soilMoisture: { $avg: '$soilMoisture' },
        n: { $sum: 1 },
        sources: { $addToSet: '$meta.source' }
      }
    },
    { $sort: { _id: 1 } },
    {
      $project: {
        _id: 0,
        time: '$_id',
        temperature: { $round: ['$temperature', 1] },
        airHumidity: { $round: ['$airHumidity', 1] },
        soilMoisture: { $round: ['$soilMoisture', 1] },
        n: 1,
        sources: 1
      }
    }
  ]);
  res.json(lignes);
};

exports.cycles = async (req, res) => {
  const parcel = await getParcel(req, res);
  if (!parcel) return;
  res.json(await Cycle.find({ parcelId: parcel._id }).sort({ startedAt: -1 }).limit(50));
};

// valeur ajoutee : estimation de duree d'irrigation + recommandation
exports.recommendation = async (req, res) => {
  const parcel = await getParcel(req, res);
  if (!parcel) return;

  const m = await Measurement.findOne({ 'meta.parcelId': parcel._id }).sort({ timestamp: -1 });
  if (!m) return res.json({ available: false, message: 'Aucune mesure disponible' });

  if (m.soilMoisture >= parcel.soilMax) {
    return res.json({ available: true, needed: false, estimatedSec: 0, message: 'Sol suffisamment humide, pas d\'irrigation necessaire.' });
  }

  const facteurChaleur = m.temperature > 30 ? 1 + 0.03 * (m.temperature - 30) : 1;
  const minutes = ((parcel.soilMax - m.soilMoisture) / parcel.gainPerMin) * facteurChaleur;
  const estimatedSec = Math.min(Math.round(minutes * 60), 600);
  const urgent = m.soilMoisture < parcel.soilMin;

  res.json({
    available: true,
    needed: true,
    urgent,
    estimatedSec,
    soilMoisture: m.soilMoisture,
    temperature: m.temperature,
    message: urgent
      ? `Irriguer maintenant pendant environ ${estimatedSec} s pour atteindre ${parcel.soilMax}%.`
      : `Humidite proche du seuil : irrigation conseillee bientot (environ ${estimatedSec} s).`
  });
};
