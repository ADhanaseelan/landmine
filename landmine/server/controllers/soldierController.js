const { v4: uuid } = require('uuid');
const db = require('../db');

const ALERT_THRESHOLD = 40;

const emit = (req, event, data) => {
  const io = req.app.get('io');
  if (io) io.emit(event, data);
};

const logHistory = (soldierID, soldierName, eventType, pressure, status, notes = '') => {
  db.prepare(`
    INSERT INTO history (id, soldier_id, soldier_name, event_type, pressure_level, pressure_value, status, notes)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?)
  `).run(uuid(), soldierID, soldierName, eventType,
    pressure != null ? `${pressure} kPa` : null, pressure,
    status === 'safe' ? 'Safe' : 'Alert', notes);
};

// Map DB row → API shape expected by the React frontend
const toApiSoldier = (row) => row ? ({
  _id:              row.id,
  soldierId:        row.soldier_id,
  name:             row.name,
  rank:             row.rank,
  email:            row.email,
  phone:            row.phone,
  unit:             row.unit,
  deploymentZone:   row.deployment_zone,
  trainingLevel:    row.training_level,
  sensorId:         row.sensor_id,
  deviceModel:      row.device_model,
  serialNumber:     row.serial_number,
  calibrationDate:  row.calibration_date,
  initialPressure:  row.initial_pressure,
  location:         { latitude: row.latitude, longitude: row.longitude },
  bloodType:        row.blood_type,
  medicalStatus:    row.medical_status,
  emergencyContact: { name: row.emergency_name, phone: row.emergency_phone },
  pressure:         row.pressure,
  status:           row.status,
  isActive:         !!row.is_active,
  lastUpdated:      row.last_updated,
  createdAt:        row.created_at,
}) : null;

// ─── GET /api/soldiers ────────────────────────────────────────────────────────
exports.getAllSoldiers = (req, res, next) => {
  try {
    const { status, unit, deploymentZone } = req.query;
    let sql = `SELECT * FROM soldiers WHERE is_active = 1`;
    const params = [];

    if (status)         { sql += ` AND status = ?`;           params.push(status); }
    if (unit)           { sql += ` AND unit LIKE ?`;           params.push(`%${unit}%`); }
    if (deploymentZone) { sql += ` AND deployment_zone LIKE ?`; params.push(`%${deploymentZone}%`); }

    sql += ` ORDER BY last_updated DESC`;
    const soldiers = db.prepare(sql).all(...params).map(toApiSoldier);
    const total  = soldiers.length;
    const safe   = soldiers.filter(s => s.status === 'safe').length;
    const alerts = soldiers.filter(s => s.status === 'alert').length;

    res.json({ success: true, data: soldiers, stats: { total, safe, alerts } });
  } catch (err) { next(err); }
};

// ─── GET /api/soldiers/:id ────────────────────────────────────────────────────
exports.getSoldierById = (req, res, next) => {
  try {
    const row = db.prepare(`SELECT * FROM soldiers WHERE soldier_id = ? AND is_active = 1`).get(req.params.id);
    if (!row) return res.status(404).json({ success: false, error: 'Soldier not found' });
    res.json({ success: true, data: toApiSoldier(row) });
  } catch (err) { next(err); }
};

// ─── POST /api/soldiers ───────────────────────────────────────────────────────
exports.createSoldier = (req, res, next) => {
  try {
    const {
      name, id: soldierId, rank, email, phone,
      unit, deploymentZone, trainingLevel,
      sensorId, deviceModel, serialNumber, calibrationDate, initialPressure,
      latitude, longitude,
      bloodType, medicalStatus,
      emergencyName, emergencyPhone,
    } = req.body;

    const id = uuid();
    db.prepare(`
      INSERT INTO soldiers
        (id, soldier_id, name, rank, email, phone, unit, deployment_zone, training_level,
         sensor_id, device_model, serial_number, calibration_date, initial_pressure,
         latitude, longitude, blood_type, medical_status, emergency_name, emergency_phone,
         pressure, status)
      VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?)
    `).run(
      id, soldierId, name, rank, email, phone, unit, deploymentZone, trainingLevel,
      sensorId, deviceModel, serialNumber, calibrationDate, parseFloat(initialPressure) || 0,
      parseFloat(latitude) || 0, parseFloat(longitude) || 0,
      bloodType, medicalStatus, emergencyName, emergencyPhone,
      parseFloat(initialPressure) || 0, 'safe'
    );

    logHistory(soldierId, name, 'Soldier Registered', parseFloat(initialPressure) || 0, 'safe', 'Initial registration');
    emit(req, 'sensor:update', { soldierID: soldierId, type: 'registered' });

    const row = db.prepare(`SELECT * FROM soldiers WHERE id = ?`).get(id);
    res.status(201).json({ success: true, data: toApiSoldier(row), message: 'Soldier registered successfully' });
  } catch (err) { next(err); }
};

// ─── PUT /api/soldiers/:id ────────────────────────────────────────────────────
exports.updateSoldier = (req, res, next) => {
  try {
    db.prepare(`UPDATE soldiers SET last_updated = datetime('now') WHERE soldier_id = ?`).run(req.params.id);
    const row = db.prepare(`SELECT * FROM soldiers WHERE soldier_id = ?`).get(req.params.id);
    if (!row) return res.status(404).json({ success: false, error: 'Soldier not found' });
    res.json({ success: true, data: toApiSoldier(row) });
  } catch (err) { next(err); }
};

// ─── DELETE /api/soldiers/:id ─────────────────────────────────────────────────
exports.deleteSoldier = (req, res, next) => {
  try {
    const info = db.prepare(`UPDATE soldiers SET is_active = 0 WHERE soldier_id = ?`).run(req.params.id);
    if (info.changes === 0) return res.status(404).json({ success: false, error: 'Soldier not found' });
    res.json({ success: true, message: 'Soldier deactivated' });
  } catch (err) { next(err); }
};

// ─── PATCH /api/soldiers/:id/status ──────────────────────────────────────────
exports.updateSoldierStatus = (req, res, next) => {
  try {
    const { pressure, latitude, longitude } = req.body;
    const parsedPressure = parseFloat(pressure);
    const newStatus = parsedPressure >= ALERT_THRESHOLD ? 'alert' : 'safe';

    const row = db.prepare(`SELECT * FROM soldiers WHERE soldier_id = ? AND is_active = 1`).get(req.params.id);
    if (!row) return res.status(404).json({ success: false, error: 'Soldier not found' });

    db.prepare(`
      UPDATE soldiers
      SET pressure = ?, status = ?, last_updated = datetime('now'),
          latitude = COALESCE(?, latitude), longitude = COALESCE(?, longitude)
      WHERE soldier_id = ?
    `).run(parsedPressure, newStatus,
      latitude ? parseFloat(latitude) : null,
      longitude ? parseFloat(longitude) : null,
      req.params.id);

    // Store sensor reading
    db.prepare(`
      INSERT INTO sensor_readings (soldier_id, sensor_id, pressure, status, latitude, longitude)
      VALUES (?, ?, ?, ?, ?, ?)
    `).run(row.soldier_id, row.sensor_id, parsedPressure, newStatus,
      parseFloat(latitude) || row.latitude, parseFloat(longitude) || row.longitude);

    if (newStatus === 'alert') {
      const alertId = uuid();
      db.prepare(`
        INSERT INTO alerts (id, title, message, type, soldier_id, soldier_name, pressure_level)
        VALUES (?, ?, ?, ?, ?, ?, ?)
      `).run(alertId,
        'High Pressure Detected',
        `${row.name}: Pressure Level ${parsedPressure} kPa - CRITICAL`,
        'critical', row.soldier_id, row.name, parsedPressure);

      const alert = db.prepare(`SELECT * FROM alerts WHERE id = ?`).get(alertId);
      emit(req, 'alert:created', alert);
    }

    logHistory(row.soldier_id, row.name,
      newStatus === 'alert' ? 'High Pressure Alert' : 'Pressure Check',
      parsedPressure, newStatus);

    const updated = db.prepare(`SELECT * FROM soldiers WHERE soldier_id = ?`).get(req.params.id);
    emit(req, 'sensor:update', { soldierID: row.soldier_id, pressure: parsedPressure, status: newStatus });
    res.json({ success: true, data: toApiSoldier(updated), alertTriggered: newStatus === 'alert' });
  } catch (err) { next(err); }
};
