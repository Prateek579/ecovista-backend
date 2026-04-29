const User = require('../models/User');
const DailyEntry = require('../models/DailyEntry');

/**
 * GET /api/leaderboard
 * Get leaderboard ranked by CO2 savings (descending)
 * Supports filters: country, state, district
 */
exports.getLeaderboard = async (req, res) => {
  try {
    const { country, state, district } = req.query;

    // Build user filter
    const userFilter = {};
    if (country) userFilter.country = { $regex: new RegExp(country, 'i') };
    if (state) userFilter.state = { $regex: new RegExp(state, 'i') };
    if (district) userFilter.district = { $regex: new RegExp(district, 'i') };

    // Get filtered users
    const users = await User.find(userFilter).select('_id name country state district');
    const userIds = users.map((u) => u._id);

    // Aggregate savings per user
    const savingsData = await DailyEntry.aggregate([
      { $match: { userId: { $in: userIds } } },
      {
        $group: {
          _id: '$userId',
          totalCO2Saving: { $sum: '$totalCO2Saving' },
          totalCO2Emission: { $sum: '$totalCO2Emission' },
          daysTracked: { $sum: 1 },
        },
      },
      { $sort: { totalCO2Saving: -1 } },
      { $limit: 100 },
    ]);

    // Map user info to savings
    const userMap = {};
    users.forEach((u) => {
      userMap[u._id.toString()] = u;
    });

    const leaderboard = savingsData.map((entry, index) => {
      const user = userMap[entry._id.toString()];
      return {
        rank: index + 1,
        name: user?.name || 'Unknown',
        country: user?.country || '',
        state: user?.state || '',
        district: user?.district || '',
        totalCO2Saving: parseFloat(entry.totalCO2Saving.toFixed(4)),
        totalCO2Emission: parseFloat(entry.totalCO2Emission.toFixed(4)),
        daysTracked: entry.daysTracked,
      };
    });

    // Get available filter options
    const countries = await User.distinct('country');
    const states = country
      ? await User.distinct('state', { country: { $regex: new RegExp(country, 'i') } })
      : [];
    const districts = state
      ? await User.distinct('district', { state: { $regex: new RegExp(state, 'i') } })
      : [];

    res.json({
      leaderboard,
      filters: { countries, states, districts },
    });
  } catch (error) {
    console.error('Leaderboard error:', error);
    res.status(500).json({ error: 'Failed to fetch leaderboard' });
  }
};
