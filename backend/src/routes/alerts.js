const express = require('express');
const router = express.Router();
const ctrl = require('../controllers/alertController');

router.get('/',               ctrl.getAllAlerts);
router.get('/stats',          ctrl.getAlertStats);
router.post('/',              ctrl.createAlert);
router.patch('/:id/resolve',  ctrl.resolveAlert);

module.exports = router;
