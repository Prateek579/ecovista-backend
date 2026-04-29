const crypto = require('crypto');
const DailyEntry = require('../models/DailyEntry');
const GoogleFitLog = require('../models/GoogleFitLog');
const { calculateGoogleFitSavings } = require('../utils/co2Calculator');

async function getOrCreateEntry(userId, date) {
  let entry = await DailyEntry.findOne({ userId, date });
  if (!entry) {
    entry = new DailyEntry({ userId, date });
  }
  return entry;
}

function getTodayStr() {
  return new Date().toISOString().split('T')[0];
}

/**
 * POST /api/googlefit/sync
 * Sync Google Fit data — prevents duplicate counting
 */
exports.syncGoogleFit = async (req, res) => {
  try {
    const { walkingKm, runningKm, cyclingKm } = req.body;
    const date = req.body.date || getTodayStr();

    // Create a hash of the data to detect duplicates
    const dataStr = `${req.userId}-${date}-${walkingKm}-${runningKm}-${cyclingKm}`;
    const dataHash = crypto.createHash('md5').update(dataStr).digest('hex');

    // Check if already synced
    const existingLog = await GoogleFitLog.findOne({ userId: req.userId, date });
    if (existingLog) {
      if (existingLog.dataHash === dataHash) {
        return res.json({ message: 'Data already synced', duplicate: true });
      }
      // Update hash if data changed
      existingLog.dataHash = dataHash;
      existingLog.syncedAt = new Date();
      await existingLog.save();
    } else {
      await GoogleFitLog.create({
        userId: req.userId,
        date,
        dataHash,
      });
    }

    const { co2Saving, totalDistanceKm } = calculateGoogleFitSavings(walkingKm, runningKm, cyclingKm);

    const entry = await getOrCreateEntry(req.userId, date);
    entry.googleFit = {
      walkingKm: walkingKm || 0,
      runningKm: runningKm || 0,
      cyclingKm: cyclingKm || 0,
      co2Saving,
      synced: true,
    };

    entry.recalculateTotals();
    await entry.save();

    res.json({
      message: 'Google Fit data synced',
      googleFit: entry.googleFit,
      totalDistanceKm,
      totalCO2Emission: entry.totalCO2Emission,
      totalCO2Saving: entry.totalCO2Saving,
    });
  } catch (error) {
    console.error('Google Fit sync error:', error);
    res.status(500).json({ error: 'Failed to sync Google Fit data' });
  }
};

/**
 * GET /api/googlefit
 * Get today's Google Fit data
 */
exports.getGoogleFit = async (req, res) => {
  try {
    const date = req.query.date || getTodayStr();
    const entry = await DailyEntry.findOne({ userId: req.userId, date });

    res.json({
      googleFit: entry?.googleFit || null,
      date,
    });
  } catch (error) {
    console.error('Get Google Fit error:', error);
    res.status(500).json({ error: 'Failed to fetch Google Fit data' });
  }
};
