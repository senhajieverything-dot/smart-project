const mongoose = require('mongoose');

// collection Time Series : timeField = timestamp, metaField = meta
const measurementSchema = new mongoose.Schema(
  {
    timestamp: { type: Date, required: true },
    meta: {
      deviceId: String,
      parcelId: mongoose.Schema.Types.ObjectId,
      source: { type: String, enum: ['real', 'simulated'] }
    },
    temperature: Number,
    airHumidity: Number,
    soilMoisture: Number,
    soilRaw: Number,
    pump: String,
    mode: String
  },
  {
    timeseries: { timeField: 'timestamp', metaField: 'meta', granularity: 'seconds' },
    expireAfterSeconds: 60 * 60 * 24 * 90,
    autoCreate: true
  }
);

measurementSchema.index({ 'meta.parcelId': 1, timestamp: -1 });

module.exports = mongoose.model('Measurement', measurementSchema);
