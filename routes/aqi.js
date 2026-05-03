const express = require('express');
const auth = require('../middleware/auth');
const aqiController = require('../controllers/aqiController');

const router = express.Router();

// GET /api/aqi
router.get('/', auth, aqiController.getAQI);

module.exports = router;
