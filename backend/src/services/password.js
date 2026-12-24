const bcrypt = require('bcrypt');

exports.hash = (motDePasse) => bcrypt.hash(motDePasse, 10);
exports.compare = (motDePasse, hash) => bcrypt.compare(motDePasse, hash);
