const mongoose = require('mongoose');

const parcelSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true },
    deviceId: { type: String, required: true, unique: true },
    users: [{ type: mongoose.Schema.Types.ObjectId, ref: 'User' }],
    soilMin: { type: Number, default: 35 },
    soilMax: { type: Number, default: 60 },
    tempMax: { type: Number, default: 35 },
    mode: { type: String, enum: ['AUTO', 'MANUAL'], default: 'AUTO' },
    pump: { type: String, enum: ['ON', 'OFF'], default: 'OFF' },
    gainPerMin: { type: Number, default: 5 }
  },
  { timestamps: true }
);

parcelSchema.index({ users: 1 });

module.exports = mongoose.model('Parcel', parcelSchema);
