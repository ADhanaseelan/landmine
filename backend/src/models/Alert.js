const mongoose = require('mongoose');

const AlertSchema = new mongoose.Schema(
  {
    title:         { type: String, required: true },
    message:       { type: String, required: true },
    type:          { type: String, enum: ['critical', 'resolved'], default: 'critical' },
    soldierID:     { type: String, required: true },          // matches Soldier.soldierId
    soldierName:   { type: String },
    pressureLevel: { type: Number, required: true },
    resolvedAt:    { type: Date, default: null },
    resolvedBy:    { type: String, default: null },
  },
  { timestamps: true }  // createdAt = alert trigger time
);

// Index for efficient filtering
AlertSchema.index({ type: 1 });
AlertSchema.index({ soldierID: 1 });
AlertSchema.index({ createdAt: -1 });

module.exports = mongoose.model('Alert', AlertSchema);
