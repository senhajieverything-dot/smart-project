const mongoose = require('mongoose');

const alertSchema = new mongoose.Schema(
  {
    parcelId: { type: mongoose.Schema.Types.ObjectId, ref: 'Parcel', required: true },
    deviceId: String,
    type: { type: String, enum: ['SOIL_DRY', 'TEMP_HIGH', 'DEVICE_OFFLINE'], required: true },
    message: String,
    status: { type: String, enum: ['OPEN', 'ACK', 'CLOSED'], default: 'OPEN' },
    ackBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
    closedAt: Date
  },
  { timestamps: true }
);

alertSchema.index({ parcelId: 1, status: 1, createdAt: -1 });

module.exports = mongoose.model('Alert', alertSchema);
