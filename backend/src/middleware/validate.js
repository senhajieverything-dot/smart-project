const { validationResult } = require('express-validator');

module.exports = (req, res, next) => {
  const erreurs = validationResult(req);
  if (!erreurs.isEmpty()) {
    return res.status(400).json({
      error: 'Donnees invalides',
      details: erreurs.array().map((e) => ({ champ: e.path, message: e.msg }))
    });
  }
  next();
};
