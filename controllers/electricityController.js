const DailyEntry = require('../models/DailyEntry');
const { calculateElectricityCO2 } = require('../utils/co2Calculator');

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
 * POST /api/electricity
 * Submit electricity usage — appends individual appliance entries.
 * Already-saved appliances are skipped (no duplicates).
 */
exports.submitElectricity = async (req, res) => {
  try {
    const { appliances } = req.body; // Array of { appliance, hours }
    const date = req.body.date || getTodayStr();

    const entry = await getOrCreateEntry(req.userId, date);

    if (entry.electricity.isLocked) {
      return res.status(403).json({ error: 'Electricity section is locked for today' });
    }

    // Build a set of already-saved appliance keys
    const existingKeys = new Set(
      (entry.electricity.entries || []).map((e) => e.appliance)
    );

    for (const item of appliances) {
      // Skip if this appliance was already saved today
      if (existingKeys.has(item.appliance)) continue;

      const { co2Emission } = calculateElectricityCO2(item.appliance, item.hours);
      entry.electricity.entries.push({
        appliance: item.appliance,
        hours: item.hours,
        co2Emission,
      });
      existingKeys.add(item.appliance);
    }

    entry.electricity.skipped = false;
    entry.electricity.submitted = true;

    entry.markModified('electricity');
    entry.recalculateTotals();
    await entry.save();
    console.log(`Saved electricity entries:`, entry.electricity.entries);

    res.json({
      message: 'Electricity data saved',
      electricity: entry.electricity,
      totalCO2Emission: entry.totalCO2Emission,
      totalCO2Saving: entry.totalCO2Saving,
    });
  } catch (error) {
    console.error('Electricity submit error:', error);
    res.status(500).json({ error: 'Failed to save electricity data' });
  }
};

/**
 * POST /api/electricity/previous
 * Copy previous day's electricity data
 */
exports.saveAsPrevious = async (req, res) => {
  try {
    const date = req.body.date || getTodayStr();

    const previousEntry = await DailyEntry.findOne({
      userId: req.userId,
      date: { $lt: date },
      'electricity.submitted': true,
    }).sort({ date: -1 });

    if (!previousEntry?.electricity?.submitted) {
      return res.status(404).json({ error: 'No previous electricity data found' });
    }

    const entry = await getOrCreateEntry(req.userId, date);
    entry.electricity = {
      entries: previousEntry.electricity.entries.map((e) => ({ ...e.toObject() })),
      skipped: false,
      submitted: true,
      isLocked: true,
    };

    entry.recalculateTotals();
    await entry.save();

    res.json({
      message: 'Previous electricity data copied',
      electricity: entry.electricity,
      totalCO2Emission: entry.totalCO2Emission,
      totalCO2Saving: entry.totalCO2Saving,
    });
  } catch (error) {
    console.error('Electricity previous error:', error);
    res.status(500).json({ error: 'Failed to copy previous electricity data' });
  }
};

/**
 * POST /api/electricity/skip
 * Skip electricity for today
 */
exports.skipElectricity = async (req, res) => {
  try {
    const date = req.body.date || getTodayStr();

    const entry = await getOrCreateEntry(req.userId, date);
    entry.electricity = {
      entries: [],
      skipped: true,
      submitted: true,
      isLocked: true,
    };

    entry.recalculateTotals();
    await entry.save();

    res.json({
      message: 'Electricity skipped for today',
      totalCO2Emission: entry.totalCO2Emission,
      totalCO2Saving: entry.totalCO2Saving,
    });
  } catch (error) {
    console.error('Electricity skip error:', error);
    res.status(500).json({ error: 'Failed to skip electricity' });
  }
};

/**
 * GET /api/electricity
 * Get today's electricity data
 */
exports.getElectricity = async (req, res) => {
  try {
    const date = req.query.date || getTodayStr();
    const entry = await DailyEntry.findOne({ userId: req.userId, date });

    res.json({
      electricity: entry?.electricity || { entries: [], skipped: false, submitted: false },
      date,
    });
  } catch (error) {
    console.error('Get electricity error:', error);
    res.status(500).json({ error: 'Failed to fetch electricity data' });
  }
};
