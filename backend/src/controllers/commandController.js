const Command = require('../models/Command');
const audit = require('../services/audit');
const { getParcel } = require('../services/access');
const { sendCommand } = require('../services/commandService');

exports.create = async (req, res) => {
  const parcel = await getParcel(req, res);
  if (!parcel) return;

  const { action, value } = req.body;
  const cmd = await sendCommand(parcel, req.user._id, action, { value });
  await audit.log(req, 'SEND_COMMAND', parcel.name, { action, value, commandId: cmd.commandId });
  res.status(202).json(cmd);
};

exports.list = async (req, res) => {
  const filtre = req.user.role === 'ADMIN' ? {} : { userId: req.user._id };
  const limit = Math.min(parseInt(req.query.limit) || 50, 200);
  res.json(await Command.find(filtre).sort({ createdAt: -1 }).limit(limit).populate('parcelId', 'name').populate('userId', 'name'));
};
