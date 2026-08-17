const Soldier       = require('../models/Soldier');
const Alert         = require('../models/Alert');
const History       = require('../models/History');
const SensorReading = require('../models/SensorReading');
const telegram      = require('../services/telegram');

const ALERT_THRESHOLD = parseFloat(process.env.ALERT_THRESHOLD) || 40;

// ─── Helper: emit Socket.IO event ─────────────────────────────────────────────
const emit = (req, event, data) => {
  const io = req.app.get('io');
  if (io) io.emit(event, data);
};

// ─── Helper: create history record ────────────────────────────────────────────
const logHistory = async (soldierID, soldierName, eventType, pressure, status, notes = '') => {
  await History.create({
    soldierID,
    soldierName,
    eventType,
    pressureLevel: pressure != null ? `${pressure} kPa` : undefined,
    pressureValue: pressure,
    status: status === 'safe' ? 'Safe' : 'Alert',
    notes,
  });
};

// ─── GET /api/soldiers ────────────────────────────────────────────────────────
exports.getAllSoldiers = async (req, res, next) => {
  try {
    const { status, unit, deploymentZone } = req.query;
    const filter = { isActive: true };
    if (status) filter.status = status;
    if (unit) filter.unit = new RegExp(unit, 'i');
    if (deploymentZone) filter.deploymentZone = new RegExp(deploymentZone, 'i');

    const soldiers = await Soldier.find(filter).sort({ lastUpdated: -1 });
    const total = soldiers.length;
    const safe = soldiers.filter((s) => s.status === 'safe').length;
    const alerts = soldiers.filter((s) => s.status === 'alert').length;

    res.json({ success: true, data: soldiers, stats: { total, safe, alerts } });
  } catch (err) { next(err); }
};

// ─── GET /api/soldiers/:id ────────────────────────────────────────────────────
exports.getSoldierById = async (req, res, next) => {
  try {
    const soldier = await Soldier.findOne({ soldierId: req.params.id, isActive: true });
    if (!soldier) return res.status(404).json({ success: false, error: 'Soldier not found' });
    res.json({ success: true, data: soldier });
  } catch (err) { next(err); }
};

// ─── POST /api/soldiers ───────────────────────────────────────────────────────
exports.createSoldier = async (req, res, next) => {
  try {
    const {
      name, id: soldierId, rank, email, phone,
      unit, deploymentZone, trainingLevel,
      sensorId, deviceModel, serialNumber, calibrationDate, initialPressure,
      latitude, longitude,
      bloodType, medicalStatus,
      emergencyName, emergencyPhone,
    } = req.body;

    const soldier = await Soldier.create({
      name, soldierId, rank, email, phone,
      unit, deploymentZone, trainingLevel,
      sensorId, deviceModel, serialNumber,
      calibrationDate: new Date(calibrationDate),
      initialPressure: parseFloat(initialPressure) || 0,
      location: { latitude: parseFloat(latitude), longitude: parseFloat(longitude) },
      bloodType, medicalStatus,
      emergencyContact: { name: emergencyName, phone: emergencyPhone },
      pressure: parseFloat(initialPressure) || 0,
      status: 'safe',
    });

    await logHistory(soldierId, name, 'Soldier Registered', parseFloat(initialPressure) || 0, 'safe', 'Initial registration');

    emit(req, 'sensor:update', { soldierID: soldierId, type: 'registered' });

    res.status(201).json({ success: true, data: soldier, message: 'Soldier registered successfully' });
  } catch (err) { next(err); }
};

// ─── PUT /api/soldiers/:id ────────────────────────────────────────────────────
exports.updateSoldier = async (req, res, next) => {
  try {
    const soldier = await Soldier.findOneAndUpdate(
      { soldierId: req.params.id },
      { ...req.body, lastUpdated: new Date() },
      { new: true, runValidators: true }
    );
    if (!soldier) return res.status(404).json({ success: false, error: 'Soldier not found' });
    res.json({ success: true, data: soldier });
  } catch (err) { next(err); }
};

// ─── DELETE /api/soldiers/:id ─────────────────────────────────────────────────
exports.deleteSoldier = async (req, res, next) => {
  try {
    const soldier = await Soldier.findOneAndUpdate(
      { soldierId: req.params.id },
      { isActive: false },
      { new: true }
    );
    if (!soldier) return res.status(404).json({ success: false, error: 'Soldier not found' });
    res.json({ success: true, message: 'Soldier deactivated' });
  } catch (err) { next(err); }
};

// ─── PATCH /api/soldiers/:id/status ── Sensor Ping ───────────────────────────
exports.updateSoldierStatus = async (req, res, next) => {
  try {
    const { pressure, latitude, longitude } = req.body;
    const parsedPressure = parseFloat(pressure);
    const newStatus = parsedPressure >= ALERT_THRESHOLD ? 'alert' : 'safe';

    const soldier = await Soldier.findOneAndUpdate(
      { soldierId: req.params.id, isActive: true },
      {
        pressure: parsedPressure,
        status: newStatus,
        lastUpdated: new Date(),
        ...(latitude && longitude ? { 'location.latitude': parseFloat(latitude), 'location.longitude': parseFloat(longitude) } : {}),
      },
      { new: true }
    );
    if (!soldier) return res.status(404).json({ success: false, error: 'Soldier not found' });

    // Store raw sensor reading
    await SensorReading.create({
      soldierID: soldier.soldierId,
      sensorId: soldier.sensorId,
      pressure: parsedPressure,
      status: newStatus,
      latitude: parseFloat(latitude) || soldier.location.latitude,
      longitude: parseFloat(longitude) || soldier.location.longitude,
    });

    // Create alert + Telegram notification if threshold exceeded
    if (newStatus === 'alert') {
      const alert = await Alert.create({
        title:         'High Pressure Detected',
        message:       `${soldier.name}: Pressure Level ${parsedPressure} kPa - CRITICAL`,
        type:          'critical',
        soldierID:     soldier.soldierId,
        soldierName:   soldier.name,
        pressureLevel: parsedPressure,
      });
      emit(req, 'alert:created', alert);

      // 📨 Send Telegram alert
      telegram.sendAlert({
        soldierName:   soldier.name,
        soldierID:     soldier.soldierId,
        pressureLevel: parsedPressure,
        latitude:      parseFloat(latitude) || soldier.location.latitude,
        longitude:     parseFloat(longitude) || soldier.location.longitude,
      });
    }

    // Log history
    await logHistory(
      soldier.soldierId, soldier.name,
      newStatus === 'alert' ? 'High Pressure Alert' : 'Pressure Check',
      parsedPressure, newStatus
    );

    emit(req, 'sensor:update', { soldierID: soldier.soldierId, pressure: parsedPressure, status: newStatus });

    res.json({ success: true, data: soldier, alertTriggered: newStatus === 'alert' });
  } catch (err) { next(err); }
};
