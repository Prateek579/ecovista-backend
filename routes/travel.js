const express = require('express');
const { body } = require('express-validator');
const auth = require('../middleware/auth');
const validate = require('../middleware/validate');
const travelController = require('../controllers/travelController');

const router = express.Router();

// GET /api/travel
router.get('/', auth, travelController.getTravel);

// POST /api/travel
router.post('/', auth, [
  body('mode').isIn(['car', 'bike', 'public_transport']).withMessage('Invalid travel mode'),
  body('distance').isFloat({ min: 0 }).withMessage('Distance must be a positive number'),
], validate, travelController.submitTravel);

// POST /api/travel/previous
router.post('/previous', auth, travelController.saveAsPrevious);

// POST /api/travel/skip
router.post('/skip', auth, travelController.skipTravel);

module.exports = router;
