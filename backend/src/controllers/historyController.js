const History = require('../models/History');

// ─── GET /api/history ─────────────────────────────────────────────────────────
exports.getHistory = async (req, res, next) => {
  try {
    const { soldierID, status, eventType, page = 1, limit = 20 } = req.query;
    const filter = {};
    if (soldierID) filter.soldierID = soldierID;
    if (status) filter.status = status;
    if (eventType) filter.eventType = new RegExp(eventType, 'i');

    const skip = (parseInt(page) - 1) * parseInt(limit);
    const [records, total] = await Promise.all([
      History.find(filter).sort({ createdAt: -1 }).skip(skip).limit(parseInt(limit)),
      History.countDocuments(filter),
    ]);

    const safeEvents = await History.countDocuments({ ...filter, status: 'Safe' });
    const alertEvents = await History.countDocuments({ ...filter, status: 'Alert' });

    res.json({
      success: true,
      data: records,
      stats: { totalRecords: total, safeEvents, alertEvents },
      pagination: { page: parseInt(page), limit: parseInt(limit), total, pages: Math.ceil(total / parseInt(limit)) },
    });
  } catch (err) { next(err); }
};

// ─── POST /api/history ────────────────────────────────────────────────────────
exports.createHistory = async (req, res, next) => {
  try {
    const record = await History.create(req.body);
    res.status(201).json({ success: true, data: record });
  } catch (err) { next(err); }
};
