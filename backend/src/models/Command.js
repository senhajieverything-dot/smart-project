const mongoose = require('mongoose');

const commandSchema = new mongoose.Schema(
  {
    commandId: { type: String, required: true, unique: true },
    parcelId: { type: mongoose.Schema.Types.ObjectId, ref: 'Parcel', required: true },
    deviceId: { type: String, required: true },
    userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', default: null },
    action: { type: String, enum: ['PUMP', 'MODE', 'THRESHOLDS'], required: true },
    value: String,
    soilMin: Number,
    soilMax: Number,
    status: { type: String, enum: ['PENDING', 'OK', 'REJECTED', 'TIMEOUT'], default: 'PENDING' },
    reason: String,
    ackAt: Date
  },
  { timestamps: true }
);

commandSchema.index({ userId: 1, createdAt: -1 });
commandSchema.index({ parcelId: 1, createdAt: -1 });

module.exports = mongoose.model('Command', commandSchema);
