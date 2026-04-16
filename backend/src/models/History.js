const mongoose = require('mongoose');

const HistorySchema = new mongoose.Schema(
  {
    soldierID:   { type: String, required: true },
    soldierName: { type: String },
    eventType:   {
      type: String,
      required: true,
      enum: ['Pressure Check', 'High Pressure Alert', 'Alert Resolved', 'Soldier Registered', 'Status Update', 'Sensor Calibrated'],
    },
    pressureLevel: { type: String },   // stored as "12.3 kPa" string for display
    pressureValue: { type: Number },   // raw number for sorting/filtering
    status:        { type: String, enum: ['Safe', 'Alert'], required: true },
    notes:         { type: String, default: '' },
  },
  { timestamps: true }  // dateTime = createdAt
);

// Index for fast soldier history lookup and time-range queries
HistorySchema.index({ soldierID: 1 });
HistorySchema.index({ createdAt: -1 });
HistorySchema.index({ status: 1 });

module.exports = mongoose.model('History', HistorySchema);
