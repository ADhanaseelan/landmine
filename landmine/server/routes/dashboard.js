const router = require('express').Router();
const ctrl   = require('../controllers/dashboardController');

router.get('/stats',          ctrl.getDashboardStats);
router.get('/pressure-trend', ctrl.getPressureTrend);

module.exports = router;
