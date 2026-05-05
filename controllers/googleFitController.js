const crypto = require('crypto');
const axios = require('axios');
const { OAuth2Client } = require('google-auth-library');
const User = require('../models/User');
const DailyEntry = require('../models/DailyEntry');
const GoogleFitLog = require('../models/GoogleFitLog');
const { calculateGoogleFitSavings } = require('../utils/co2Calculator');

const client = new OAuth2Client(
  process.env.GOOGLE_CLIENT_ID,
  process.env.GOOGLE_CLIENT_SECRET,
  'postmessage'
);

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
 * POST /api/googlefit/connect
 * Exchange code for refresh token
 */
exports.connectGoogleFit = async (req, res) => {
  try {
    const { code } = req.body;
    if (!code) return res.status(400).json({ error: 'Code is required' });

    const { tokens } = await client.getToken(code);
    
    // Save refresh token to user
    const user = await User.findById(req.userId);
    user.googleRefreshToken = tokens.refresh_token || user.googleRefreshToken;
    user.isGoogleConnected = true;
    await user.save();

    res.json({ message: 'Google Fit connected successfully', isGoogleConnected: true });
  } catch (error) {
    console.error('Connect Google Fit error:', error);
    res.status(500).json({ error: 'Failed to connect Google Fit' });
  }
};

/**
 * GET /api/googlefit/auto-sync
 * Fetch data using stored refresh token
 */
exports.autoSyncGoogleFit = async (req, res) => {
  try {
    const user = await User.findById(req.userId);
    if (!user || !user.googleRefreshToken) {
      return res.status(400).json({ error: 'Google Fit not connected' });
    }

    // Get fresh access token
    client.setCredentials({ refresh_token: user.googleRefreshToken });
    const { token } = await client.getAccessToken();

    const date = req.query.date || getTodayStr();
    const now = new Date();
    const startOfDay = new Date(now.getFullYear(), now.getMonth(), now.getDate()).getTime();
    let endOfDay = now.getTime();
    
    // Ensure end time is at least 1 second after start time to avoid 400 error
    if (endOfDay <= startOfDay) {
      endOfDay = startOfDay + 1000;
    }

    // Fetch from Google
    let response;
    try {
      response = await axios.post(
        'https://www.googleapis.com/fitness/v1/users/me/dataset:aggregate',
        {
          aggregateBy: [
            { dataTypeName: 'com.google.distance.delta' },
            { dataTypeName: 'com.google.activity.segment' }
          ],
          bucketByActivitySegment: { minDurationMillis: 0 },
          startTimeMillis: startOfDay.toString(),
          endTimeMillis: endOfDay.toString(),
        },
        {
          headers: { Authorization: `Bearer ${token}` }
        }
      );
    } catch (err) {
      if (err.response?.status === 400 && err.response?.data?.error?.message?.includes('unknown datasource')) {
        console.warn('Falling back to simple time-based aggregation due to unknown activity datasource');
        // Fallback: Just get total distance for the day if activity segments are broken
        response = await axios.post(
          'https://www.googleapis.com/fitness/v1/users/me/dataset:aggregate',
          {
            aggregateBy: [{ dataTypeName: 'com.google.distance.delta' }],
            bucketByTime: { durationMillis: 86400000 }, 
            startTimeMillis: startOfDay.toString(),
            endTimeMillis: endOfDay.toString(),
          },
          {
            headers: { Authorization: `Bearer ${token}` }
          }
        );
      } else {
        throw err;
      }
    }
    console.log("Response",response)
    let walkingKm = 0, runningKm = 0, cyclingKm = 0;
    if (response.data.bucket) {
      response.data.bucket.forEach(bucket => {
        const point = bucket.dataset.find(ds => ds.point.length > 0)?.point[0];
        if (point) {
          const value = point.value[0];
          const distance = value?.fpVal || value?.intVal || 0;
          const distKm = distance / 1000;
          
          if (bucket.activity === 7) walkingKm += distKm;
          else if (bucket.activity === 8) runningKm += distKm;
          else if (bucket.activity === 1) cyclingKm += distKm;
          else if (!bucket.activity && distKm > 0) walkingKm += distKm; // Default to walking for non-segmented data
        }
      });
    }

    const { co2Saving } = calculateGoogleFitSavings(walkingKm, runningKm, cyclingKm);
    const entry = await getOrCreateEntry(req.userId, date);
    entry.googleFit = { walkingKm, runningKm, cyclingKm, co2Saving, synced: true };
    entry.recalculateTotals();
    await entry.save();

    res.json({ googleFit: entry.googleFit, isGoogleConnected: true });
  } catch (error) {
    if (error.response) {
      console.error('Google Fit API Error:', JSON.stringify(error.response.data, null, 2));
    } else {
      console.error('Auto sync error:', error.message);
    }
    // If refresh token is invalid, disconnect
    if (error.response?.data?.error === 'invalid_grant' || error.message?.includes('invalid_grant')) {
      await User.findByIdAndUpdate(req.userId, { isGoogleConnected: false, googleRefreshToken: null });
    }
    res.status(500).json({ error: 'Auto sync failed', details: error.response?.data });
  }
};

/**
 * GET /api/googlefit
 * Get today's Google Fit data
 */
exports.getGoogleFit = async (req, res) => {
  try {
    const user = await User.findById(req.userId);
    const date = req.query.date || getTodayStr();
    const entry = await DailyEntry.findOne({ userId: req.userId, date });

    res.json({
      googleFit: entry?.googleFit || null,
      isGoogleConnected: user.isGoogleConnected,
      date,
    });
  } catch (error) {
    console.error('Get Google Fit error:', error);
    res.status(500).json({ error: 'Failed to fetch Google Fit data' });
  }
};
