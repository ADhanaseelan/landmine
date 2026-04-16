const mongoose = require('mongoose');

const SensorReadingSchema = new mongoose.Schema(
  {
    soldierID:  { type: String, required: true, index: true },
    sensorId:   { type: String, required: true },
    pressure:   { type: Number, required: true },
    status:     { type: String, enum: ['safe', 'alert'], required: true },
    latitude:   { type: Number },
    longitude:  { type: Number },
  },
  { timestamps: true }  // createdAt = reading timestamp
);

// TTL index — auto-delete readings older than 30 days (keeps collection lean)
SensorReadingSchema.index({ createdAt: 1 }, { expireAfterSeconds: 30 * 24 * 60 * 60 });

// Compound index for time-range queries per soldier
SensorReadingSchema.index({ soldierID: 1, createdAt: -1 });

module.exports = mongoose.model('SensorReading', SensorReadingSchema);
