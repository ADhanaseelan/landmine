const express = require('express');
const router = express.Router();
const { body } = require('express-validator');
const validate = require('../middleware/validate');
const ctrl = require('../controllers/soldierController');

// Validation rules for POST /api/soldiers
const soldierRules = [
  body('name').notEmpty().withMessage('Name is required'),
  body('id').notEmpty().withMessage('Soldier ID is required'),
  body('rank').isIn(['Private', 'Corporal', 'Sergeant', 'Lieutenant', 'Captain', 'Major']).withMessage('Invalid rank'),
  body('email').isEmail().withMessage('Valid email is required'),
  body('phone').notEmpty().withMessage('Phone is required'),
  body('unit').notEmpty().withMessage('Unit is required'),
  body('deploymentZone').notEmpty().withMessage('Deployment zone is required'),
  body('trainingLevel').isIn(['Basic', 'Intermediate', 'Advanced', 'Expert']).withMessage('Invalid training level'),
  body('sensorId').notEmpty().withMessage('Sensor ID is required'),
  body('deviceModel').notEmpty().withMessage('Device model is required'),
  body('serialNumber').notEmpty().withMessage('Serial number is required'),
  body('calibrationDate').isDate().withMessage('Valid calibration date is required'),
  body('latitude').isFloat({ min: -90, max: 90 }).withMessage('Valid latitude required'),
  body('longitude').isFloat({ min: -180, max: 180 }).withMessage('Valid longitude required'),
  body('bloodType').isIn(['O+', 'O-', 'A+', 'A-', 'B+', 'B-', 'AB+', 'AB-']).withMessage('Invalid blood type'),
  body('medicalStatus').isIn(['Fit', 'Restricted', 'Under Review']).withMessage('Invalid medical status'),
  body('emergencyName').notEmpty().withMessage('Emergency contact name is required'),
  body('emergencyPhone').notEmpty().withMessage('Emergency contact phone is required'),
];

router.get('/',        ctrl.getAllSoldiers);
router.get('/:id',     ctrl.getSoldierById);
router.post('/',       soldierRules, validate, ctrl.createSoldier);
router.put('/:id',     ctrl.updateSoldier);
router.delete('/:id',  ctrl.deleteSoldier);
router.patch('/:id/status', [
  body('pressure').isFloat({ min: 0 }).withMessage('Pressure must be a positive number'),
], validate, ctrl.updateSoldierStatus);

module.exports = router;
