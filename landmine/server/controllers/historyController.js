const { v4: uuid } = require('uuid');
const db = require('../db');

const toApiHistory = (row) => row ? ({
  _id:           row.id,
  soldierID:     row.soldier_id,
  soldierName:   row.soldier_name,
  eventType:     row.event_type,
  pressureLevel: row.pressure_level,
  pressureValue: row.pressure_value,
  status:        row.status,
  notes:         row.notes,
  createdAt:     row.created_at,
}) : null;

// ─── GET /api/history ─────────────────────────────────────────────────────────
exports.getHistory = (req, res, next) => {
  try {
    const { soldierID, status, page = 1, limit = 20 } = req.query;
    let where = `WHERE 1=1`;
    const params = [];

    if (soldierID) { where += ` AND soldier_id = ?`; params.push(soldierID); }
    if (status)    { where += ` AND status = ?`;     params.push(status); }

    const total      = db.prepare(`SELECT COUNT(*) as cnt FROM history ${where}`).get(...params).cnt;
    const safeEvents  = db.prepare(`SELECT COUNT(*) as cnt FROM history ${where} AND status = 'Safe'`).get(...params).cnt;
    const alertEvents = db.prepare(`SELECT COUNT(*) as cnt FROM history ${where} AND status = 'Alert'`).get(...params).cnt;

    const offset = (parseInt(page) - 1) * parseInt(limit);
    const records = db.prepare(
      `SELECT * FROM history ${where} ORDER BY created_at DESC LIMIT ? OFFSET ?`
    ).all(...params, parseInt(limit), offset).map(toApiHistory);

    res.json({
      success: true,
      data: records,
      stats: { totalRecords: total, safeEvents, alertEvents },
      pagination: { page: parseInt(page), limit: parseInt(limit), total, pages: Math.ceil(total / parseInt(limit)) },
    });
  } catch (err) { next(err); }
};

// ─── POST /api/history ────────────────────────────────────────────────────────
exports.createHistory = (req, res, next) => {
  try {
    const { soldierID, soldierName, eventType, pressureLevel, pressureValue, status, notes } = req.body;
    const id = uuid();
    db.prepare(`
      INSERT INTO history (id, soldier_id, soldier_name, event_type, pressure_level, pressure_value, status, notes)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?)
    `).run(id, soldierID, soldierName, eventType, pressureLevel, pressureValue, status || 'Safe', notes || '');
    const record = toApiHistory(db.prepare(`SELECT * FROM history WHERE id = ?`).get(id));
    res.status(201).json({ success: true, data: record });
  } catch (err) { next(err); }
};
