const express = require('express');
const router = express.Router();
const ctrl = require('../controllers/historyController');

router.get('/',   ctrl.getHistory);
router.post('/',  ctrl.createHistory);

module.exports = router;
