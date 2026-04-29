const express = require('express');
const { body } = require('express-validator');
const auth = require('../middleware/auth');
const validate = require('../middleware/validate');
const electricityController = require('../controllers/electricityController');

const router = express.Router();

// GET /api/electricity
router.get('/', auth, electricityController.getElectricity);

// POST /api/electricity
router.post('/', auth, [
  body('appliances').isArray({ min: 1 }).withMessage('At least one appliance is required'),
  body('appliances.*.appliance').notEmpty().withMessage('Appliance key is required'),
  body('appliances.*.hours').isFloat({ min: 0 }).withMessage('Hours must be a positive number'),
], validate, electricityController.submitElectricity);

// POST /api/electricity/previous
router.post('/previous', auth, electricityController.saveAsPrevious);

// POST /api/electricity/skip
router.post('/skip', auth, electricityController.skipElectricity);

module.exports = router;
