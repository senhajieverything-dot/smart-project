exports.notFound = (req, res) => {
  res.status(404).json({ error: 'Route introuvable' });
};

exports.errorHandler = (err, req, res, next) => {
  if (err.type === 'entity.parse.failed') return res.status(400).json({ error: 'JSON invalide' });
  if (err.code === 11000) return res.status(409).json({ error: 'Valeur deja utilisee' });
  if (err.status) return res.status(err.status).json({ error: err.message });
  console.error(err);
  res.status(500).json({ error: 'Erreur serveur' });
};
