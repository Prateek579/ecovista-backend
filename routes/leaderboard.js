const express = require('express');
const auth = require('../middleware/auth');
const leaderboardController = require('../controllers/leaderboardController');

const router = express.Router();

// GET /api/leaderboard
router.get('/', auth, leaderboardController.getLeaderboard);

module.exports = router;
