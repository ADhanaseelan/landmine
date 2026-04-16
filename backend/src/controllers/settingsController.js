const Settings = require('../models/Settings');

const SETTINGS_ID = 'system-settings';

// ─── GET /api/settings ────────────────────────────────────────────────────────
exports.getSettings = async (req, res, next) => {
  try {
    // Upsert: create defaults if not yet seeded
    let settings = await Settings.findById(SETTINGS_ID);
    if (!settings) {
      settings = await Settings.create({ _id: SETTINGS_ID });
    }
    res.json({ success: true, data: settings });
  } catch (err) { next(err); }
};

// ─── PUT /api/settings ────────────────────────────────────────────────────────
exports.updateSettings = async (req, res, next) => {
  try {
    const allowedFields = ['alertThreshold', 'updateInterval', 'notifications', 'darkMode'];
    const updates = {};
    allowedFields.forEach((f) => { if (req.body[f] !== undefined) updates[f] = req.body[f]; });
    updates.lastSyncTime = new Date();

    const settings = await Settings.findByIdAndUpdate(
      SETTINGS_ID,
      { $set: updates },
      { new: true, upsert: true }
    );
    res.json({ success: true, data: settings, message: 'Settings updated' });
  } catch (err) { next(err); }
};
