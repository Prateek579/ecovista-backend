const DailyEntry = require('../models/DailyEntry');
const User = require('../models/User');
const { calculateFoodCO2 } = require('../utils/co2Calculator');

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
 * POST /api/food
 * Submit food data for a specific meal
 */
exports.submitFood = async (req, res) => {
  try {
    const { meal, items, type } = req.body; // meal: breakfast|lunch|dinner, type: veg|non_veg
    const date = req.body.date || getTodayStr();

    if (!['breakfast', 'lunch', 'dinner'].includes(meal)) {
      return res.status(400).json({ error: 'Invalid meal type' });
    }

    // Get user for age/gender
    const user = await User.findById(req.userId);
    if (!user) return res.status(404).json({ error: 'User not found' });

    const { co2Emission, breakdown } = calculateFoodCO2(items, user.age, user.gender);

    const entry = await getOrCreateEntry(req.userId, date);

    if (!entry.food) entry.food = {};

    entry.food[meal] = {
      items,
      type,
      co2Emission,
      skipped: false,
      submitted: true,
    };

    entry.recalculateTotals();
    await entry.save();

    res.json({
      message: `${meal} data saved`,
      meal: entry.food[meal],
      breakdown,
      totalCO2Emission: entry.totalCO2Emission,
      totalCO2Saving: entry.totalCO2Saving,
    });
  } catch (error) {
    console.error('Food submit error:', error);
    res.status(500).json({ error: 'Failed to save food data' });
  }
};

/**
 * POST /api/food/previous
 * Copy previous day's food data for a specific meal
 */
exports.saveAsPrevious = async (req, res) => {
  try {
    const { meal } = req.body;
    const date = req.body.date || getTodayStr();

    if (!['breakfast', 'lunch', 'dinner'].includes(meal)) {
      return res.status(400).json({ error: 'Invalid meal type' });
    }

    const previousEntry = await DailyEntry.findOne({
      userId: req.userId,
      date: { $lt: date },
      [`food.${meal}.submitted`]: true,
    }).sort({ date: -1 });

    if (!previousEntry?.food?.[meal]?.submitted) {
      return res.status(404).json({ error: `No previous ${meal} data found` });
    }

    const entry = await getOrCreateEntry(req.userId, date);
    if (!entry.food) entry.food = {};

    entry.food[meal] = { ...previousEntry.food[meal].toObject() };

    entry.recalculateTotals();
    await entry.save();

    res.json({
      message: `Previous ${meal} data copied`,
      meal: entry.food[meal],
      totalCO2Emission: entry.totalCO2Emission,
      totalCO2Saving: entry.totalCO2Saving,
    });
  } catch (error) {
    console.error('Food previous error:', error);
    res.status(500).json({ error: 'Failed to copy previous food data' });
  }
};

/**
 * POST /api/food/skip
 * Skip a meal for today
 */
exports.skipFood = async (req, res) => {
  try {
    const { meal } = req.body;
    const date = req.body.date || getTodayStr();

    if (!['breakfast', 'lunch', 'dinner'].includes(meal)) {
      return res.status(400).json({ error: 'Invalid meal type' });
    }

    const entry = await getOrCreateEntry(req.userId, date);
    if (!entry.food) entry.food = {};

    entry.food[meal] = {
      items: [],
      type: null,
      co2Emission: 0,
      skipped: true,
      submitted: true,
    };

    entry.recalculateTotals();
    await entry.save();

    res.json({
      message: `${meal} skipped for today`,
      meal: entry.food[meal],
      totalCO2Emission: entry.totalCO2Emission,
      totalCO2Saving: entry.totalCO2Saving,
    });
  } catch (error) {
    console.error('Food skip error:', error);
    res.status(500).json({ error: 'Failed to skip food' });
  }
};

/**
 * GET /api/food
 * Get today's food data
 */
exports.getFood = async (req, res) => {
  try {
    const date = req.query.date || getTodayStr();
    const entry = await DailyEntry.findOne({ userId: req.userId, date });

    res.json({
      food: entry?.food || { breakfast: {}, lunch: {}, dinner: {} },
      date,
    });
  } catch (error) {
    console.error('Get food error:', error);
    res.status(500).json({ error: 'Failed to fetch food data' });
  }
};
