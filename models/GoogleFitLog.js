const mongoose = require('mongoose');

const googleFitLogSchema = new mongoose.Schema({
  userId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true,
  },
  date: {
    type: String, // YYYY-MM-DD
    required: true,
  },
  dataHash: {
    type: String,
    required: true,
  },
  syncedAt: {
    type: Date,
    default: Date.now,
  },
});

// Prevent duplicate syncs for same user/date
googleFitLogSchema.index({ userId: 1, date: 1 }, { unique: true });

module.exports = mongoose.model('GoogleFitLog', googleFitLogSchema);
