const express = require('express');
const { body } = require('express-validator');
const auth = require('../middleware/auth');
const validate = require('../middleware/validate');
const profileController = require('../controllers/profileController');

const router = express.Router();

// GET /api/profile
router.get('/', auth, profileController.getProfile);

// PUT /api/profile
router.put('/', auth, [
  body('name').optional().trim().notEmpty().withMessage('Name cannot be empty'),
  body('age').optional().isInt({ min: 1, max: 120 }).withMessage('Valid age is required'),
  body('gender').optional().isIn(['male', 'female', 'other']).withMessage('Invalid gender'),
  body('country').optional().trim().notEmpty().withMessage('Country cannot be empty'),
  body('state').optional().trim().notEmpty().withMessage('State cannot be empty'),
  body('district').optional().trim().notEmpty().withMessage('District cannot be empty'),
], validate, profileController.updateProfile);

module.exports = router;
