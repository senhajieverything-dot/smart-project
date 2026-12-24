const Device = require('../models/Device');
const Parcel = require('../models/Parcel');
const Measurement = require('../models/Measurement');
const Cycle = require('../models/Cycle');
const Command = require('../models/Command');
const alertService = require('../services/alertService');
const { sendConfig } = require('../services/commandService');

function nombre(x, min, max) {
  return typeof x === 'number' && x >= min && x <= max;
}

function telemetrieValide(d) {
  if (!d || typeof d.deviceId !== 'string' || !/^[\w-]{3,40}$/.test(d.deviceId)) return false;
  const ts = Date.parse(d.timestamp);
  if (isNaN(ts) || Math.abs(Date.now() - ts) > 24 * 3600 * 1000) return false;
  if (!['real', 'simulated'].includes(d.source)) return false;
  const v = d.values;
  if (!v || typeof v !== 'object') return false;
  return nombre(v.temperature, -40, 80) && nombre(v.airHumidity, 0, 100) && nombre(v.soilMoisture, 0, 100);
}

async function telemetry(d) {
  if (!telemetrieValide(d)) {
    console.warn('Telemetrie rejetee:', JSON.stringify(d).slice(0, 150));
    return;
  }

  const device = await Device.findOne({ deviceId: d.deviceId });
  const parcel = await Parcel.findOne({ deviceId: d.deviceId });
  if (!device || !parcel) {
    console.warn('Appareil ou parcelle inconnu:', d.deviceId);
    return;
  }

  const v = d.values;
  const ts = new Date(d.timestamp);
  const simule = d.source === 'simulated' ? ' [simule]' : '';

  await Measurement.create({
    timestamp: ts,
    meta: { deviceId: d.deviceId, parcelId: parcel._id, source: d.source },
    temperature: v.temperature,
    airHumidity: v.airHumidity,
    soilMoisture: v.soilMoisture,
    soilRaw: v.soilRaw,
    pump: d.pump,
    mode: d.mode
  });

  const etaitHorsLigne = device.status !== 'online';
  device.status = 'online';
  device.lastSeen = new Date();
  await device.save();
  if (etaitHorsLigne) await alertService.close(parcel, 'DEVICE_OFFLINE');

  await Parcel.updateOne({ _id: parcel._id }, { pump: d.pump, mode: d.mode });
  console.log('Mesure enregistree', d.deviceId, d.source, 'sol=' + v.soilMoisture + '%', 'pompe=' + d.pump);

  // cycles d'irrigation
  const ouvert = await Cycle.findOne({ parcelId: parcel._id, endedAt: null });
  if (d.pump === 'ON' && !ouvert) {
    await Cycle.create({ parcelId: parcel._id, deviceId: d.deviceId, startedAt: ts, mode: d.mode, source: d.source });
  }
  if (d.pump === 'OFF' && ouvert) {
    ouvert.endedAt = ts;
    ouvert.durationSec = Math.round((ts - ouvert.startedAt) / 1000);
    await ouvert.save();
  }

  // alertes selon les seuils de la parcelle
  if (v.soilMoisture < parcel.soilMin) {
    await alertService.open(parcel, 'SOIL_DRY', `Sol trop sec : ${v.soilMoisture}% (seuil ${parcel.soilMin}%)${simule}`);
  } else {
    await alertService.close(parcel, 'SOIL_DRY');
  }
  if (v.temperature > parcel.tempMax) {
    await alertService.open(parcel, 'TEMP_HIGH', `Temperature elevee : ${v.temperature}C (max ${parcel.tempMax}C)${simule}`);
  } else {
    await alertService.close(parcel, 'TEMP_HIGH');
  }
}

async function status(d) {
  if (!d || typeof d.deviceId !== 'string' || !['online', 'offline'].includes(d.status)) return;

  const device = await Device.findOne({ deviceId: d.deviceId });
  if (!device) return;
  device.status = d.status;
  if (d.status === 'online') device.lastSeen = new Date();
  await device.save();

  const parcel = await Parcel.findOne({ deviceId: d.deviceId });
  if (!parcel) return;

  if (d.status === 'offline') {
    await alertService.open(parcel, 'DEVICE_OFFLINE', 'ESP32 hors ligne (Last Will)');
  } else {
    await alertService.close(parcel, 'DEVICE_OFFLINE');
    await sendConfig(parcel);
  }
}

async function ack(d) {
  if (!d || typeof d.commandId !== 'string') return;
  await Command.updateOne(
    { commandId: d.commandId },
    { status: d.status === 'OK' ? 'OK' : 'REJECTED', reason: d.reason, ackAt: new Date() }
  );
}

const traitements = { telemetry, status, ack };

exports.dispatch = (type, data) => {
  if (traitements[type]) {
    traitements[type](data).catch((e) => console.error('handler', type, e.message));
  }
};
