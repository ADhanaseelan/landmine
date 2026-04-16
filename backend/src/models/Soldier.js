const mongoose = require('mongoose');

const SoldierSchema = new mongoose.Schema(
  {
    // ─── Personal Information ───────────────────────────────────────────
    name:          { type: String, required: true, trim: true },
    soldierId:     { type: String, required: true, unique: true, trim: true }, // e.g. SOLD-001
    rank:          { type: String, required: true, enum: ['Private', 'Corporal', 'Sergeant', 'Lieutenant', 'Captain', 'Major'] },
    email:         { type: String, required: true, lowercase: true, trim: true },
    phone:         { type: String, required: true, trim: true },

    // ─── Unit & Deployment ──────────────────────────────────────────────
    unit:           { type: String, required: true, trim: true },
    deploymentZone: { type: String, required: true, trim: true },
    trainingLevel:  { type: String, required: true, enum: ['Basic', 'Intermediate', 'Advanced', 'Expert'] },

    // ─── Sensor & Equipment ─────────────────────────────────────────────
    sensorId:        { type: String, required: true, unique: true, trim: true }, // e.g. SENS-001
    deviceModel:     { type: String, required: true, enum: ['MDS-2000', 'MDS-3000', 'MDS-4000', 'LR-Pro'] },
    serialNumber:    { type: String, required: true, trim: true },
    calibrationDate: { type: Date, required: true },
    initialPressure: { type: Number, default: 0 },

    // ─── Location ───────────────────────────────────────────────────────
    location: {
      latitude:  { type: Number, required: true },
      longitude: { type: Number, required: true },
    },

    // ─── Health & Safety ────────────────────────────────────────────────
    bloodType:    { type: String, required: true, enum: ['O+', 'O-', 'A+', 'A-', 'B+', 'B-', 'AB+', 'AB-'] },
    medicalStatus:{ type: String, required: true, enum: ['Fit', 'Restricted', 'Under Review'] },

    // ─── Emergency Contact ──────────────────────────────────────────────
    emergencyContact: {
      name:  { type: String, required: true, trim: true },
      phone: { type: String, required: true, trim: true },
    },

    // ─── Live Sensor State ──────────────────────────────────────────────
    pressure:    { type: Number, default: 0 },
    status:      { type: String, enum: ['safe', 'alert'], default: 'safe' },
    lastUpdated: { type: Date, default: Date.now },
    isActive:    { type: Boolean, default: true },
  },
  { timestamps: true }
);

// Virtual: full display name with rank
SoldierSchema.virtual('displayName').get(function () {
  return `${this.rank} ${this.name}`;
});

// Index for fast queries
SoldierSchema.index({ status: 1 });
SoldierSchema.index({ unit: 1 });
SoldierSchema.index({ deploymentZone: 1 });

module.exports = mongoose.model('Soldier', SoldierSchema);
