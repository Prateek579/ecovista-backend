const axios = require('axios');
const DailyEntry = require('../models/DailyEntry');

function getTodayStr() {
  return new Date().toISOString().split('T')[0];
}

/**
 * GET /api/analytics/daily
 * Get daily CO2 data for a specific date
 */
exports.getDaily = async (req, res) => {
  try {
    const date = req.query.date || getTodayStr();
    const entry = await DailyEntry.findOne({ userId: req.userId, date });

    if (!entry) {
      return res.json({ date, data: null });
    }

    res.json({
      date,
      data: {
        travel: entry.travel,
        food: entry.food,
        waste: entry.waste,
        electricity: entry.electricity,
        googleFit: entry.googleFit,
        totalCO2Emission: entry.totalCO2Emission,
        totalCO2Saving: entry.totalCO2Saving,
      },
    });
  } catch (error) {
    console.error('Analytics daily error:', error);
    res.status(500).json({ error: 'Failed to fetch daily analytics' });
  }
};

/**
 * GET /api/analytics/range
 * Get CO2 data for a date range (for charts)
 */
exports.getRange = async (req, res) => {
  try {
    const { start, end } = req.query;

    if (!start || !end) {
      return res.status(400).json({ error: 'Start and end dates are required' });
    }

    const entries = await DailyEntry.find({
      userId: req.userId,
      date: { $gte: start, $lte: end },
    }).sort({ date: 1 });

    const data = entries.map((entry) => ({
      date: entry.date,
      totalCO2Emission: entry.totalCO2Emission,
      totalCO2Saving: entry.totalCO2Saving,
      travel: (entry?.travel?.bike?.co2Emission || 0) +
        (entry?.travel?.car?.co2Emission || 0) +
        (entry?.travel?.public_transport?.co2Emission || 0),
      food: (entry?.food?.breakfast?.co2Emission || 0) +
        (entry?.food?.lunch?.co2Emission || 0) +
        (entry?.food?.dinner?.co2Emission || 0),
      waste: (Array.isArray(entry?.waste) ? entry?.waste : (entry?.waste?.entries || [])).reduce((sum, w) => sum + (w?.co2Emission || 0), 0),
      electricity: (entry?.electricity?.entries || []).reduce((sum, e) => sum + (e?.co2Emission || 0), 0),
    }));

    res.json({ data, start, end });
  } catch (error) {
    console.error('Analytics range error:', error);
    res.status(500).json({ error: 'Failed to fetch analytics range' });
  }
};

/**
 * GET /api/analytics/predict
 * Get ML-based prediction for next N days
 */
exports.predict = async (req, res) => {
  try {
    const days = parseInt(req.query.days) || 10;

    // Get last 90 days of data for prediction
    const endDate = getTodayStr();
    const startDate = new Date();
    startDate.setDate(startDate.getDate() - 90);
    const startStr = startDate.toISOString().split('T')[0];

    const entries = await DailyEntry.find({
      userId: req.userId,
      date: { $gte: startStr, $lte: endDate },
    }).sort({ date: 1 });

    const historicalData = entries.map((e) => ({
      date: e.date,
      emission: e.totalCO2Emission,
      saving: e.totalCO2Saving,
    }));

    if (historicalData.length < 3) {
      // Fallback: need at least 3 days for ML prediction
      console.warn('Insufficient data for ML prediction (< 3 days), using fallback');
      const prediction = generateFallbackPrediction(historicalData, days);
      return res.json({
        prediction,
        method: 'insufficient_data_fallback',
      });
    }

    try {
      // Call ML microservice
      const mlResponse = await axios.post(`${process.env.ML_SERVICE_URL}/predict`, {
        data: historicalData,
        days,
      }, { timeout: 10000 });
      console.log("mlResponse",mlResponse)

      res.json({
        prediction: mlResponse.data.prediction,
        method: mlResponse.data.method,
      });
    } catch (mlError) {
      // Fallback: simple moving average if ML service is down
      const prediction = generateFallbackPrediction(historicalData, days);
      res.json({
        prediction,
        method: 'moving_average_fallback',
      });
    }
  } catch (error) {
    console.error('Prediction error:', error);
    res.status(500).json({ error: 'Failed to generate prediction' });
  }
};

/**
 * Helper to generate fallback prediction
 */
function generateFallbackPrediction(historicalData, days) {
  const recentDays = historicalData.slice(-7);
  const avgEmission = recentDays.length > 0
    ? recentDays.reduce((s, d) => s + d.emission, 0) / recentDays.length
    : 0;
  const avgSaving = recentDays.length > 0
    ? recentDays.reduce((s, d) => s + d.saving, 0) / recentDays.length
    : 0;

  const prediction = [];
  const today = new Date();
  for (let i = 1; i <= days; i++) {
    const futureDate = new Date(today);
    futureDate.setDate(today.getDate() + i);
    const variance = 1 + (Math.random() - 0.5) * 0.2; // ±10% variation
    prediction.push({
      date: futureDate.toISOString().split('T')[0],
      emission: parseFloat((avgEmission * variance).toFixed(4)),
      saving: parseFloat((avgSaving * variance).toFixed(4)),
    });
  }
  return prediction;
}

/**
 * GET /api/analytics/insights
 * Get insights for a date: highest emission, spike detection, avg vs spike
 */
exports.getInsights = async (req, res) => {
  try {
    const date = req.query.date || getTodayStr();

    // Get today's entry
    const entry = await DailyEntry.findOne({ userId: req.userId, date });

    // Get last 30 days for comparison
    const thirtyDaysAgo = new Date();
    thirtyDaysAgo.setDate(thirtyDaysAgo.getDate() - 30);
    const entries = await DailyEntry.find({
      userId: req.userId,
      date: { $gte: thirtyDaysAgo.toISOString().split('T')[0], $lte: date },
    });

    // Category breakdown for selected date
    const categoryBreakdown = {
      travel: (entry?.travel?.bike?.co2Emission || 0) +
        (entry?.travel?.car?.co2Emission || 0) +
        (entry?.travel?.public_transport?.co2Emission || 0),
      food: (entry?.food?.breakfast?.co2Emission || 0) +
        (entry?.food?.lunch?.co2Emission || 0) +
        (entry?.food?.dinner?.co2Emission || 0),
      waste: (Array.isArray(entry?.waste) ? entry?.waste : (entry?.waste?.entries || [])).reduce((sum, w) => sum + (w?.co2Emission || 0), 0),
      electricity: (entry?.electricity?.entries || []).reduce((sum, e) => sum + (e?.co2Emission || 0), 0),
    };

    // Find highest emission category
    const categories = Object.entries(categoryBreakdown);
    const highestCategory = categories.reduce((max, [cat, val]) =>
      val > max.value ? { category: cat, value: val } : max,
      { category: 'none', value: 0 }
    );

    // Calculate average daily emission
    const avgEmission = entries.length > 0
      ? entries.reduce((sum, e) => sum + e.totalCO2Emission, 0) / entries.length
      : 0;

    // Spike detection (> 1.5x average)
    const todayEmission = entry?.totalCO2Emission || 0;
    const isSpike = avgEmission > 0 && todayEmission > avgEmission * 1.5;
    const spikePercentage = avgEmission > 0
      ? parseFloat(((todayEmission / avgEmission - 1) * 100).toFixed(1))
      : 0;

    res.json({
      date,
      categoryBreakdown,
      highestCategory,
      insights: {
        averageDailyEmission: parseFloat(avgEmission.toFixed(4)),
        todayEmission,
        isSpike,
        spikePercentage,
        todaySaving: entry?.totalCO2Saving || 0,
      },
    });
  } catch (error) {
    console.error('Insights error:', error);
    res.status(500).json({ error: 'Failed to generate insights' });
  }
};

/**
 * GET /api/analytics/summary
 * Get overall totals for home page
 */
exports.getSummary = async (req, res) => {
  try {
    const result = await DailyEntry.aggregate([
      { $match: { userId: req.userId } },
      {
        $group: {
          _id: null,
          totalCO2Emission: { $sum: '$totalCO2Emission' },
          totalCO2Saving: { $sum: '$totalCO2Saving' },
          daysTracked: { $sum: 1 },
        },
      },
    ]);

    // Need to convert userId string to ObjectId for aggregate
    const entries = await DailyEntry.find({ userId: req.userId });
    const totalCO2Emission = entries.reduce((sum, e) => sum + e.totalCO2Emission, 0);
    const totalCO2Saving = entries.reduce((sum, e) => sum + e.totalCO2Saving, 0);

    res.json({
      totalCO2Emission: parseFloat(totalCO2Emission.toFixed(4)),
      totalCO2Saving: parseFloat(totalCO2Saving.toFixed(4)),
      daysTracked: entries.length,
    });
  } catch (error) {
    console.error('Summary error:', error);
    res.status(500).json({ error: 'Failed to fetch summary' });
  }
};
