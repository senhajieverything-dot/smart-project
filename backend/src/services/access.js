const Parcel = require('../models/Parcel');

// ADMIN voit tout, USER seulement ses parcelles
exports.parcelFilter = (user) => (user.role === 'ADMIN' ? {} : { users: user._id });

// renvoie la parcelle, ou envoie 404 / 403 et renvoie null
exports.getParcel = async (req, res) => {
  const parcel = await Parcel.findById(req.params.id);
  if (!parcel) {
    res.status(404).json({ error: 'Parcelle introuvable' });
    return null;
  }
  if (req.user.role !== 'ADMIN' && !parcel.users.some((u) => u.equals(req.user._id))) {
    res.status(403).json({ error: 'Parcelle non autorisee' });
    return null;
  }
  return parcel;
};
