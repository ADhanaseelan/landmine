const Alert = require('../models/Alert');
const History = require('../models/History');

const emit = (req, event, data) => {
  const io = req.app.get('io');
  if (io) io.emit(event, data);
};

// ─── GET /api/alerts ──────────────────────────────────────────────────────────
exports.getAllAlerts = async (req, res, next) => {
  try {
    const { type, soldierID, limit = 50, page = 1 } = req.query;
    const filter = {};
    if (type) filter.type = type;
    if (soldierID) filter.soldierID = soldierID;

    const skip = (parseInt(page) - 1) * parseInt(limit);
    const [alerts, total] = await Promise.all([
      Alert.find(filter).sort({ createdAt: -1 }).skip(skip).limit(parseInt(limit)),
      Alert.countDocuments(filter),
    ]);

    res.json({ success: true, data: alerts, total, page: parseInt(page), limit: parseInt(limit) });
  } catch (err) { next(err); }
};

// ─── GET /api/alerts/stats ────────────────────────────────────────────────────
exports.getAlertStats = async (req, res, next) => {
  try {
    const [critical, resolved, total] = await Promise.all([
      Alert.countDocuments({ type: 'critical' }),
      Alert.countDocuments({ type: 'resolved' }),
      Alert.countDocuments(),
    ]);
    res.json({ success: true, data: { critical, resolved, total } });
  } catch (err) { next(err); }
};

// ─── POST /api/alerts ─────────────────────────────────────────────────────────
exports.createAlert = async (req, res, next) => {
  try {
    const alert = await Alert.create(req.body);
    emit(req, 'alert:created', alert);
    res.status(201).json({ success: true, data: alert });
  } catch (err) { next(err); }
};

// ─── PATCH /api/alerts/:id/resolve ───────────────────────────────────────────
exports.resolveAlert = async (req, res, next) => {
  try {
    const { resolvedBy } = req.body;
    const alert = await Alert.findByIdAndUpdate(
      req.params.id,
      {
        type: 'resolved',
        resolvedAt: new Date(),
        resolvedBy: resolvedBy || 'System',
        message: `${req.body.message || 'Alert resolved'} — Pressure normalized`,
      },
      { new: true }
    );
    if (!alert) return res.status(404).json({ success: false, error: 'Alert not found' });

    // Log resolution in history
    await History.create({
      soldierID: alert.soldierID,
      soldierName: alert.soldierName,
      eventType: 'Alert Resolved',
      pressureLevel: `${alert.pressureLevel} kPa`,
      pressureValue: alert.pressureLevel,
      status: 'Safe',
      notes: `Resolved by ${resolvedBy || 'System'}`,
    });

    emit(req, 'alert:resolved', alert);
    res.json({ success: true, data: alert });
  } catch (err) { next(err); }
};
