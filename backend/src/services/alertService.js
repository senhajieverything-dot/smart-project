const Alert = require('../models/Alert');

const actives = ['OPEN', 'ACK'];

exports.open = async (parcel, type, message) => {
  const existe = await Alert.findOne({ parcelId: parcel._id, type, status: { $in: actives } });
  if (!existe) {
    await Alert.create({ parcelId: parcel._id, deviceId: parcel.deviceId, type, message });
    console.log('ALERTE', type, parcel.name);
  }
};

exports.close = (parcel, type) =>
  Alert.updateMany(
    { parcelId: parcel._id, type, status: { $in: actives } },
    { status: 'CLOSED', closedAt: new Date() }
  );
