const express = require('express');
const { body } = require('express-validator');
const auth = require('../middleware/auth');
const validate = require('../middleware/validate');
const wasteController = require('../controllers/wasteController');

const router = express.Router();

// GET /api/waste
router.get('/', auth, wasteController.getWaste);

// POST /api/waste
router.post('/', auth, [
  body('category').isIn(['food', 'plastic', 'paper', 'metal', 'glass', 'e_waste', 'other']).withMessage('Invalid waste category'),
  body('items').isArray({ min: 1 }).withMessage('At least one waste item is required'),
  body('quantityLabel').notEmpty().withMessage('Quantity is required'),
  body('recycled').isBoolean().withMessage('Recycled must be true or false'),
], validate, wasteController.submitWaste);

// POST /api/waste/previous
router.post('/previous', auth, wasteController.saveAsPrevious);

// POST /api/waste/skip
router.post('/skip', auth, wasteController.skipWaste);

module.exports = router;
