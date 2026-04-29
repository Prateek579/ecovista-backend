const DailyEntry = require('../models/DailyEntry');
const { calculateTravelCO2 } = require('../utils/co2Calculator');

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

const VALID_MODES = ['bike', 'car', 'public_transport'];

/**
 * POST /api/travel
 * Submit travel data for a specific mode (bike, car, public_transport)
 * Same pattern as food: entry.travel[mode] = { distance, co2Emission, ... }
 */
exports.submitTravel = async (req, res) => {
  try {
    const { mode, distance } = req.body;
    const date = req.body.date || getTodayStr();

    if (!VALID_MODES.includes(mode)) {
      return res.status(400).json({ error: 'Invalid travel mode' });
    }

    const { co2Emission } = calculateTravelCO2(mode, distance);

    const entry = await getOrCreateEntry(req.userId, date);

    if (!entry.travel) entry.travel = {};

    entry.set(`travel.${mode}`, {
      distance,
      co2Emission,
      skipped: false,
      submitted: true,
    });

    entry.recalculateTotals();
    await entry.save();

    res.json({
      message: `${mode} travel data saved`,
      mode: entry.travel[mode],
      totalCO2Emission: entry.totalCO2Emission,
      totalCO2Saving: entry.totalCO2Saving,
    });
  } catch (error) {
    console.error('Travel submit error:', error);
    res.status(500).json({ error: 'Failed to save travel data' });
  }
};

/**
 * POST /api/travel/previous
 * Copy previous day's travel data for a specific mode
 */
exports.saveAsPrevious = async (req, res) => {
  try {
    const { mode } = req.body;
    const date = req.body.date || getTodayStr();

    if (!VALID_MODES.includes(mode)) {
      return res.status(400).json({ error: 'Invalid travel mode' });
    }

    const previousEntry = await DailyEntry.findOne({
      userId: req.userId,
      date: { $lt: date },
      [`travel.${mode}.submitted`]: true,
    }).sort({ date: -1 });

    if (!previousEntry?.travel?.[mode]?.submitted) {
      return res.status(404).json({ error: `No previous ${mode} data found` });
    }

    const entry = await getOrCreateEntry(req.userId, date);
    if (!entry.travel) entry.travel = {};

    entry.travel[mode] = { ...previousEntry.travel[mode].toObject() };

    entry.recalculateTotals();
    await entry.save();

    res.json({
      message: `Previous ${mode} data copied`,
      mode: entry.travel[mode],
      totalCO2Emission: entry.totalCO2Emission,
      totalCO2Saving: entry.totalCO2Saving,
    });
  } catch (error) {
    console.error('Travel previous error:', error);
    res.status(500).json({ error: 'Failed to copy previous travel data' });
  }
};

/**
 * POST /api/travel/skip
 * Skip a travel mode for today
 */
exports.skipTravel = async (req, res) => {
  try {
    const { mode } = req.body;
    const date = req.body.date || getTodayStr();

    if (!VALID_MODES.includes(mode)) {
      return res.status(400).json({ error: 'Invalid travel mode' });
    }

    const entry = await getOrCreateEntry(req.userId, date);
    if (!entry.travel) entry.travel = {};

    entry.travel[mode] = {
      distance: 0,
      co2Emission: 0,
      skipped: true,
      submitted: true,
    };

    entry.recalculateTotals();
    await entry.save();

    res.json({
      message: `${mode} travel skipped for today`,
      mode: entry.travel[mode],
      totalCO2Emission: entry.totalCO2Emission,
      totalCO2Saving: entry.totalCO2Saving,
    });
  } catch (error) {
    console.error('Travel skip error:', error);
    res.status(500).json({ error: 'Failed to skip travel' });
  }
};

/**
 * GET /api/travel
 * Get today's travel data (object with bike/car/public_transport keys)
 */
exports.getTravel = async (req, res) => {
  try {
    const date = req.query.date || getTodayStr();
    const entry = await DailyEntry.findOne({ userId: req.userId, date });

    res.json({
      travel: entry?.travel || { bike: {}, car: {}, public_transport: {} },
      date,
    });
  } catch (error) {
    console.error('Get travel error:', error);
    res.status(500).json({ error: 'Failed to fetch travel data' });
  }
};
