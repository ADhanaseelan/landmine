const db = require('../db');

const getAll = () => {
  const rows = db.prepare(`SELECT key, value FROM settings`).all();
  const obj = {};
  rows.forEach(r => { obj[r.key] = r.value; });
  return {
    alertThreshold:  parseFloat(obj.alertThreshold) || 40,
    updateInterval:  parseInt(obj.updateInterval)   || 5,
    notifications:   obj.notifications === 'true',
    darkMode:        obj.darkMode === 'true',
    systemUptime:    obj.systemUptime    || '99.8%',
    lastSyncTime:    obj.lastSyncTime    || new Date().toISOString(),
    databaseStatus:  obj.databaseStatus  || 'Connected',
    sensorHealth:    parseInt(obj.sensorHealth) || 98,
  };
};

// ─── GET /api/settings ────────────────────────────────────────────────────────
exports.getSettings = (req, res, next) => {
  try {
    res.json({ success: true, data: getAll() });
  } catch (err) { next(err); }
};

// ─── PUT /api/settings ────────────────────────────────────────────────────────
exports.updateSettings = (req, res, next) => {
  try {
    const allowed = ['alertThreshold', 'updateInterval', 'notifications', 'darkMode'];
    const upsert  = db.prepare(`INSERT OR REPLACE INTO settings (key, value) VALUES (?, ?)`);
    const batch   = db.transaction((updates) => updates.forEach(([k, v]) => upsert.run(k, String(v))));

    const updates = allowed
      .filter(k => req.body[k] !== undefined)
      .map(k => [k, req.body[k]]);
    updates.push(['lastSyncTime', new Date().toISOString()]);
    batch(updates);

    res.json({ success: true, data: getAll(), message: 'Settings updated' });
  } catch (err) { next(err); }
};
