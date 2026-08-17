const db = require('../db');

// ─── GET /api/dashboard/stats ─────────────────────────────────────────────────
exports.getDashboardStats = (req, res, next) => {
  try {
    const totalSoldiers   = db.prepare(`SELECT COUNT(*) as cnt FROM soldiers WHERE is_active = 1`).get().cnt;
    const safeSoldiers    = db.prepare(`SELECT COUNT(*) as cnt FROM soldiers WHERE is_active = 1 AND status = 'safe'`).get().cnt;
    const alertSoldiers   = db.prepare(`SELECT COUNT(*) as cnt FROM soldiers WHERE is_active = 1 AND status = 'alert'`).get().cnt;
    const criticalAlerts  = db.prepare(`SELECT COUNT(*) as cnt FROM alerts WHERE type = 'critical'`).get().cnt;
    const resolvedAlerts  = db.prepare(`SELECT COUNT(*) as cnt FROM alerts WHERE type = 'resolved'`).get().cnt;
    const totalHistory    = db.prepare(`SELECT COUNT(*) as cnt FROM history`).get().cnt;

    // Zone breakdown
    const zoneRows = db.prepare(`
      SELECT deployment_zone, COUNT(*) as soldiers,
             SUM(CASE WHEN status = 'alert' THEN 1 ELSE 0 END) as alerts
      FROM soldiers WHERE is_active = 1
      GROUP BY deployment_zone ORDER BY deployment_zone
    `).all();
    const zones = zoneRows.map(z => ({
      name: z.deployment_zone,
      soldiers: z.soldiers,
      alerts: z.alerts,
      status: z.alerts > 0 ? 'Alert' : 'Active',
    }));

    // Average pressure from latest sensor readings per soldier
    const avgRow = db.prepare(`
      SELECT AVG(pressure) as avg FROM (
        SELECT soldier_id, pressure FROM sensor_readings
        GROUP BY soldier_id
        HAVING MAX(rowid)
      )
    `).get();

    res.json({
      success: true,
      data: {
        soldiers:        { total: totalSoldiers, safe: safeSoldiers, alert: alertSoldiers },
        alerts:          { critical: criticalAlerts, resolved: resolvedAlerts, total: criticalAlerts + resolvedAlerts },
        history:         { total: totalHistory },
        zones,
        averagePressure: avgRow?.avg ? avgRow.avg.toFixed(2) : '0.00',
        systemUptime:    '99.8%',
      },
    });
  } catch (err) { next(err); }
};

// ─── GET /api/dashboard/pressure-trend ───────────────────────────────────────
exports.getPressureTrend = (req, res, next) => {
  try {
    const { soldierID, hours = 24 } = req.query;
    const since = new Date(Date.now() - parseInt(hours) * 3600 * 1000).toISOString();

    let sql = `
      SELECT strftime('%H', created_at) as hour,
             strftime('%d', created_at) as day,
             AVG(pressure) as avgPressure,
             MAX(pressure) as maxPressure,
             COUNT(*) as count
      FROM sensor_readings
      WHERE created_at >= ?
    `;
    const params = [since];
    if (soldierID) { sql += ` AND soldier_id = ?`; params.push(soldierID); }
    sql += ` GROUP BY day, hour ORDER BY day, hour`;

    const trend = db.prepare(sql).all(...params).map(r => ({
      _id:         { hour: parseInt(r.hour), day: parseInt(r.day) },
      avgPressure: r.avgPressure,
      maxPressure: r.maxPressure,
      count:       r.count,
    }));

    res.json({ success: true, data: trend });
  } catch (err) { next(err); }
};
