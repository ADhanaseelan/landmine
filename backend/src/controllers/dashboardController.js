const Soldier = require('../models/Soldier');
const Alert = require('../models/Alert');
const History = require('../models/History');
const SensorReading = require('../models/SensorReading');

// ─── GET /api/dashboard/stats ─────────────────────────────────────────────────
exports.getDashboardStats = async (req, res, next) => {
  try {
    const [
      totalSoldiers, safeSoldiers, alertSoldiers,
      criticalAlerts, resolvedAlerts,
      totalHistory
    ] = await Promise.all([
      Soldier.countDocuments({ isActive: true }),
      Soldier.countDocuments({ isActive: true, status: 'safe' }),
      Soldier.countDocuments({ isActive: true, status: 'alert' }),
      Alert.countDocuments({ type: 'critical' }),
      Alert.countDocuments({ type: 'resolved' }),
      History.countDocuments(),
    ]);

    // Zone breakdown — group soldiers by deploymentZone
    const zoneAgg = await Soldier.aggregate([
      { $match: { isActive: true } },
      {
        $group: {
          _id: '$deploymentZone',
          soldiers: { $sum: 1 },
          alerts: { $sum: { $cond: [{ $eq: ['$status', 'alert'] }, 1, 0] } },
        },
      },
      { $sort: { _id: 1 } },
    ]);
    const zones = zoneAgg.map((z) => ({
      name: z._id,
      soldiers: z.soldiers,
      alerts: z.alerts,
      status: z.alerts > 0 ? 'Alert' : 'Active',
    }));

    // Equipment health proxy from sensor readings (latest per soldier)
    const avgPressure = await SensorReading.aggregate([
      { $sort: { createdAt: -1 } },
      {
        $group: {
          _id: '$soldierID',
          latestPressure: { $first: '$pressure' },
        },
      },
      { $group: { _id: null, avg: { $avg: '$latestPressure' } } },
    ]);

    res.json({
      success: true,
      data: {
        soldiers:    { total: totalSoldiers, safe: safeSoldiers, alert: alertSoldiers },
        alerts:      { critical: criticalAlerts, resolved: resolvedAlerts, total: criticalAlerts + resolvedAlerts },
        history:     { total: totalHistory },
        zones,
        averagePressure: avgPressure[0]?.avg?.toFixed(2) || '0.00',
        systemUptime: '99.8%',
      },
    });
  } catch (err) { next(err); }
};

// ─── GET /api/dashboard/pressure-trend ───────────────────────────────────────
exports.getPressureTrend = async (req, res, next) => {
  try {
    const { soldierID, hours = 24 } = req.query;
    const since = new Date(Date.now() - parseInt(hours) * 60 * 60 * 1000);

    const match = { createdAt: { $gte: since } };
    if (soldierID) match.soldierID = soldierID;

    // Hourly average pressure bucketed over the requested window
    const trend = await SensorReading.aggregate([
      { $match: match },
      {
        $group: {
          _id: {
            hour: { $hour: '$createdAt' },
            day:  { $dayOfMonth: '$createdAt' },
          },
          avgPressure: { $avg: '$pressure' },
          maxPressure: { $max: '$pressure' },
          count:       { $sum: 1 },
        },
      },
      { $sort: { '_id.day': 1, '_id.hour': 1 } },
    ]);

    res.json({ success: true, data: trend });
  } catch (err) { next(err); }
};
