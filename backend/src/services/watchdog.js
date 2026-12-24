const Device = require('../models/Device');
const Parcel = require('../models/Parcel');
const alertService = require('./alertService');
const cfg = require('../config/env');

// detection hors ligne par heartbeat (en plus du Last Will)
exports.start = () => {
  setInterval(async () => {
    try {
      const limite = new Date(Date.now() - cfg.offlineAfterSec * 1000);
      const appareils = await Device.find({ status: 'online', lastSeen: { $lt: limite } });
      for (const d of appareils) {
        d.status = 'offline';
        await d.save();
        const parcel = await Parcel.findOne({ deviceId: d.deviceId });
        if (parcel) await alertService.open(parcel, 'DEVICE_OFFLINE', 'ESP32 hors ligne (plus de mesures)');
      }
    } catch (e) {
      console.error('watchdog:', e.message);
    }
  }, 15000);
};
