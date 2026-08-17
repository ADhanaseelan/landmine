const router = require('express').Router();
const ctrl   = require('../controllers/soldierController');

router.get('/',              ctrl.getAllSoldiers);
router.get('/:id',           ctrl.getSoldierById);
router.post('/',             ctrl.createSoldier);
router.put('/:id',           ctrl.updateSoldier);
router.delete('/:id',        ctrl.deleteSoldier);
router.patch('/:id/status',  ctrl.updateSoldierStatus);

module.exports = router;
