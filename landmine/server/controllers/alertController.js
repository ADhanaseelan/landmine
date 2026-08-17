const { v4: uuid } = require('uuid');
const db = require('../db');

const emit = (req, event, data) => {
  const io = req.app.get('io');
  if (io) io.emit(event, data);
};

const toApiAlert = (row) => row ? ({
  _id:           row.id,
  title:         row.title,
  message:       row.message,
  type:          row.type,
  soldierID:     row.soldier_id,
  soldierName:   row.soldier_name,
  pressureLevel: row.pressure_level,
  resolvedAt:    row.resolved_at,
  resolvedBy:    row.resolved_by,
  createdAt:     row.created_at,
}) : null;

// ─── GET /api/alerts ──────────────────────────────────────────────────────────
exports.getAllAlerts = (req, res, next) => {
  try {
    const { type, soldierID, limit = 50, page = 1 } = req.query;
    let sql = `SELECT * FROM alerts WHERE 1=1`;
    const params = [];

    if (type)      { sql += ` AND type = ?`;       params.push(type); }
    if (soldierID) { sql += ` AND soldier_id = ?`; params.push(soldierID); }

    const total = db.prepare(`SELECT COUNT(*) as cnt FROM alerts WHERE 1=1`
      + (type      ? ` AND type = '${type}'` : '')
      + (soldierID ? ` AND soldier_id = '${soldierID}'` : '')
    ).get().cnt;

    const offset = (parseInt(page) - 1) * parseInt(limit);
    sql += ` ORDER BY created_at DESC LIMIT ? OFFSET ?`;
    params.push(parseInt(limit), offset);

    const alerts = db.prepare(sql).all(...params).map(toApiAlert);
    res.json({ success: true, data: alerts, total, page: parseInt(page), limit: parseInt(limit) });
  } catch (err) { next(err); }
};

// ─── GET /api/alerts/stats ────────────────────────────────────────────────────
exports.getAlertStats = (req, res, next) => {
  try {
    const critical = db.prepare(`SELECT COUNT(*) as cnt FROM alerts WHERE type = 'critical'`).get().cnt;
    const resolved = db.prepare(`SELECT COUNT(*) as cnt FROM alerts WHERE type = 'resolved'`).get().cnt;
    const total    = db.prepare(`SELECT COUNT(*) as cnt FROM alerts`).get().cnt;
    res.json({ success: true, data: { critical, resolved, total } });
  } catch (err) { next(err); }
};

// ─── POST /api/alerts ─────────────────────────────────────────────────────────
exports.createAlert = (req, res, next) => {
  try {
    const { title, message, type = 'critical', soldierID, soldierName, pressureLevel } = req.body;
    const id = uuid();
    db.prepare(`
      INSERT INTO alerts (id, title, message, type, soldier_id, soldier_name, pressure_level)
      VALUES (?, ?, ?, ?, ?, ?, ?)
    `).run(id, title, message, type, soldierID, soldierName, pressureLevel);
    const alert = toApiAlert(db.prepare(`SELECT * FROM alerts WHERE id = ?`).get(id));
    emit(req, 'alert:created', alert);
    res.status(201).json({ success: true, data: alert });
  } catch (err) { next(err); }
};

// ─── PATCH /api/alerts/:id/resolve ───────────────────────────────────────────
exports.resolveAlert = (req, res, next) => {
  try {
    const { resolvedBy = 'System' } = req.body;
    const info = db.prepare(`
      UPDATE alerts
      SET type = 'resolved', resolved_at = datetime('now'), resolved_by = ?
      WHERE id = ?
    `).run(resolvedBy, req.params.id);

    if (info.changes === 0) return res.status(404).json({ success: false, error: 'Alert not found' });

    const alert = toApiAlert(db.prepare(`SELECT * FROM alerts WHERE id = ?`).get(req.params.id));

    // Log resolution in history
    db.prepare(`
      INSERT INTO history (id, soldier_id, soldier_name, event_type, pressure_level, pressure_value, status, notes)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?)
    `).run(uuid(), alert.soldierID, alert.soldierName, 'Alert Resolved',
      `${alert.pressureLevel} kPa`, alert.pressureLevel, 'Safe', `Resolved by ${resolvedBy}`);

    emit(req, 'alert:resolved', alert);
    res.json({ success: true, data: alert });
  } catch (err) { next(err); }
};
