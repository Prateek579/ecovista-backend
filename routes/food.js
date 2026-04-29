const express = require('express');
const { body } = require('express-validator');
const auth = require('../middleware/auth');
const validate = require('../middleware/validate');
const foodController = require('../controllers/foodController');

const router = express.Router();

// GET /api/food
router.get('/', auth, foodController.getFood);

// POST /api/food
router.post('/', auth, [
  body('meal').isIn(['breakfast', 'lunch', 'dinner']).withMessage('Invalid meal type'),
  body('items').isArray({ min: 1 }).withMessage('At least one food item is required'),
  body('type').isIn(['veg', 'non_veg']).withMessage('Type must be veg or non_veg'),
], validate, foodController.submitFood);

// POST /api/food/previous
router.post('/previous', auth, [
  body('meal').isIn(['breakfast', 'lunch', 'dinner']).withMessage('Invalid meal type'),
], validate, foodController.saveAsPrevious);

// POST /api/food/skip
router.post('/skip', auth, [
  body('meal').isIn(['breakfast', 'lunch', 'dinner']).withMessage('Invalid meal type'),
], validate, foodController.skipFood);

module.exports = router;
