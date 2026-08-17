const router = require('express').Router();
const ctrl   = require('../controllers/historyController');

router.get('/',  ctrl.getHistory);
router.post('/', ctrl.createHistory);

module.exports = router;
