const mongoose = require('mongoose');

const SettingsSchema = new mongoose.Schema(
  {
    // Use a fixed key so there's always exactly one settings document
    _id:            { type: String, default: 'system-settings' },

    alertThreshold: { type: Number, default: 40 },       // kPa — above this = alert
    updateInterval: { type: Number, default: 5 },        // seconds between sensor polls
    notifications:  { type: Boolean, default: true },
    darkMode:       { type: Boolean, default: false },

    // Read-only system metrics (updated by the server)
    systemUptime:   { type: String, default: '99.8%' },
    lastSyncTime:   { type: Date, default: Date.now },
    databaseStatus: { type: String, default: 'Connected' },
    sensorHealth:   { type: Number, default: 98 },
  },
  { timestamps: true, _id: false }  // disable auto ObjectId — we use fixed string _id
);

module.exports = mongoose.model('Settings', SettingsSchema);
