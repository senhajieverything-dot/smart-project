const AuditLog = require('../models/AuditLog');

exports.log = (req, action, target, details) =>
  AuditLog.create({
    userId: req.user ? req.user._id : undefined,
    email: req.user ? req.user.email : undefined,
    action,
    target,
    details,
    ip: req.ip
  }).catch((e) => console.error('audit:', e.message));
