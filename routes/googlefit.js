const express = require('express');
const auth = require('../middleware/auth');
const googleFitController = require('../controllers/googleFitController');

const router = express.Router();

// GET /api/googlefit
router.get('/', auth, googleFitController.getGoogleFit);

// POST /api/googlefit/sync
router.post('/sync', auth, googleFitController.syncGoogleFit);

module.exports = router;
