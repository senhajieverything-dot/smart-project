const crypto = require('crypto');
const Command = require('../models/Command');
const mqttClient = require('../mqtt/client');

// envoie une commande a l'ESP32 et attend l'ack (10 s)
exports.sendCommand = async (parcel, userId, action, extra) => {
  if (!mqttClient.isConnected()) {
    const e = new Error('Broker MQTT non connecte');
    e.status = 503;
    throw e;
  }

  const commandId = crypto.randomUUID();
  const cmd = await Command.create({
    commandId,
    parcelId: parcel._id,
    deviceId: parcel.deviceId,
    userId,
    action,
    value: extra.value,
    soilMin: extra.soilMin,
    soilMax: extra.soilMax
  });

  mqttClient.publish('command', { commandId, deviceId: parcel.deviceId, action, ...extra });

  setTimeout(() => {
    Command.updateOne({ commandId, status: 'PENDING' }, { status: 'TIMEOUT' }).catch(() => {});
  }, 10000);

  return cmd;
};

// envoie seuils + mode de la parcelle (quand l'ESP32 se connecte ou apres modification)
exports.sendConfig = async (parcel) => {
  try {
    await exports.sendCommand(parcel, null, 'THRESHOLDS', { soilMin: parcel.soilMin, soilMax: parcel.soilMax });
    await exports.sendCommand(parcel, null, 'MODE', { value: parcel.mode });
  } catch (e) {
    console.warn('sendConfig:', e.message);
  }
};
