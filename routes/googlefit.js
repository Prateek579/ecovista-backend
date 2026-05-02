const express = require('express');
const auth = require('../middleware/auth');
const googleFitController = require('../controllers/googleFitController');

const router = express.Router();

// GET /api/googlefit
router.get('/', auth, googleFitController.getGoogleFit);

// POST /api/googlefit/sync - Manual Sync
router.post('/sync', auth, googleFitController.syncGoogleFit);

// POST /api/googlefit/connect - One-time Setup
router.post('/connect', auth, googleFitController.connectGoogleFit);

// GET /api/googlefit/auto-sync - Background Sync
router.get('/auto-sync', auth, googleFitController.autoSyncGoogleFit);

module.exports = router;
