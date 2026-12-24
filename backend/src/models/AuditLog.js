const mongoose = require('mongoose');

const auditSchema = new mongoose.Schema(
  {
    userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
    email: String,
    action: { type: String, required: true },
    target: String,
    details: mongoose.Schema.Types.Mixed,
    ip: String
  },
  { timestamps: { createdAt: true, updatedAt: false } }
);

auditSchema.index({ createdAt: -1 });

module.exports = mongoose.model('AuditLog', auditSchema);
