const express = require('express');
const auth = require('../middleware/auth');
const analyticsController = require('../controllers/analyticsController');

const router = express.Router();

// GET /api/analytics/summary
router.get('/summary', auth, analyticsController.getSummary);

// GET /api/analytics/daily
router.get('/daily', auth, analyticsController.getDaily);

// GET /api/analytics/range
router.get('/range', auth, analyticsController.getRange);

// GET /api/analytics/predict
router.get('/predict', auth, analyticsController.predict);

// GET /api/analytics/insights
router.get('/insights', auth, analyticsController.getInsights);

module.exports = router;
