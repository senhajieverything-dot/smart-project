const mongoose = require('mongoose');

const cycleSchema = new mongoose.Schema({
  parcelId: { type: mongoose.Schema.Types.ObjectId, ref: 'Parcel', required: true },
  deviceId: String,
  startedAt: { type: Date, required: true },
  endedAt: { type: Date, default: null },
  durationSec: Number,
  mode: String,
  source: String
});

cycleSchema.index({ parcelId: 1, startedAt: -1 });

module.exports = mongoose.model('Cycle', cycleSchema);
