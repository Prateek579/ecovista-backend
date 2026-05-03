const DailyEntry = require('../models/DailyEntry');
const { calculateWasteCO2 } = require('../utils/co2Calculator');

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
 * POST /api/waste
 * Submit waste data
 */
exports.submitWaste = async (req, res) => {
  try {
    const { category, items, quantityLabel, recycled } = req.body;
    const date = req.body.date || getTodayStr();

    const { co2Emission, co2Saving } = calculateWasteCO2(category, items, quantityLabel, recycled);

    const entry = await getOrCreateEntry(req.userId, date);

    if (entry.waste.isLocked) {
      return res.status(403).json({ error: 'Waste section is locked for today' });
    }

    entry.waste.entries.push({
      category,
      items,
      quantityLabel,
      recycled,
      co2Emission,
      co2Saving,
      submitted: true,
    });
    entry.waste.submitted = true;
    entry.waste.skipped = false;

    entry.recalculateTotals();
    await entry.save();

    res.json({
      message: 'Waste data saved',
      wasteEntry: entry.waste.entries[entry.waste.entries.length - 1],
      allWaste: entry.waste.entries,
      totalCO2Emission: entry.totalCO2Emission,
      totalCO2Saving: entry.totalCO2Saving,
    });
  } catch (error) {
    console.error('Waste submit error:', error);
    res.status(500).json({ error: 'Failed to save waste data' });
  }
};

/**
 * POST /api/waste/previous
 * Copy previous day's waste data
 */
exports.saveAsPrevious = async (req, res) => {
  try {
    const date = req.body.date || getTodayStr();

    const previousEntry = await DailyEntry.findOne({
      userId: req.userId,
      date: { $lt: date },
      'waste.0': { $exists: true },
    }).sort({ date: -1 });

    if (!previousEntry || previousEntry.waste.length === 0) {
      return res.status(404).json({ error: 'No previous waste data found' });
    }

    const entry = await getOrCreateEntry(req.userId, date);
    entry.waste.entries = previousEntry.waste.entries.map((w) => ({ ...w.toObject() }));
    entry.waste.submitted = true;
    entry.waste.skipped = false;
    entry.waste.isLocked = true;

    entry.recalculateTotals();
    await entry.save();

    res.json({
      message: 'Previous waste data copied',
      waste: entry.waste,
      totalCO2Emission: entry.totalCO2Emission,
      totalCO2Saving: entry.totalCO2Saving,
    });
  } catch (error) {
    console.error('Waste previous error:', error);
    res.status(500).json({ error: 'Failed to copy previous waste data' });
  }
};

/**
 * POST /api/waste/skip
 * Skip waste for today
 */
exports.skipWaste = async (req, res) => {
  try {
    const date = req.body.date || getTodayStr();

    const entry = await getOrCreateEntry(req.userId, date);
    entry.waste.entries = [];
    entry.waste.skipped = true;
    entry.waste.submitted = true;
    entry.waste.isLocked = true;

    entry.recalculateTotals();
    await entry.save();

    res.json({
      message: 'Waste skipped for today',
      totalCO2Emission: entry.totalCO2Emission,
      totalCO2Saving: entry.totalCO2Saving,
      waste: entry.waste,
    });
  } catch (error) {
    console.error('Waste skip error:', error);
    res.status(500).json({ error: 'Failed to skip waste' });
  }
};

/**
 * GET /api/waste
 * Get today's waste data
 */
exports.getWaste = async (req, res) => {
  try {
    const date = req.query.date || getTodayStr();
    const entry = await DailyEntry.findOne({ userId: req.userId, date });

    res.json({
      waste: entry?.waste || { entries: [], skipped: false, submitted: false },
      date,
    });
  } catch (error) {
    console.error('Get waste error:', error);
    res.status(500).json({ error: 'Failed to fetch waste data' });
  }
};
