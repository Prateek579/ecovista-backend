const mongoose = require('mongoose');

const mealSchema = new mongoose.Schema({
  items: [String],
  type: { type: String, enum: ['veg', 'non_veg'] },
  co2Emission: { type: Number, default: 0 },
  skipped: { type: Boolean, default: false },
  submitted: { type: Boolean, default: false },
}, { _id: false });

const travelModeSchema = new mongoose.Schema({
  distance: { type: Number, default: 0 },
  co2Emission: { type: Number, default: 0 },
  skipped: { type: Boolean, default: false },
  submitted: { type: Boolean, default: false },
}, { _id: false });

const wasteEntrySchema = new mongoose.Schema({
  category: { type: String },
  items: [String],
  quantityLabel: { type: String },
  recycled: { type: Boolean, default: false },
  co2Emission: { type: Number, default: 0 },
  co2Saving: { type: Number, default: 0 },
  submitted: { type: Boolean, default: false },
}, { _id: false });

const electricityEntrySchema = new mongoose.Schema({
  appliance: { type: String },
  hours: { type: Number, default: 0 },
  co2Emission: { type: Number, default: 0 },
}, { _id: false });

const googleFitSchema = new mongoose.Schema({
  walkingKm: { type: Number, default: 0 },
  runningKm: { type: Number, default: 0 },
  cyclingKm: { type: Number, default: 0 },
  co2Saving: { type: Number, default: 0 },
  synced: { type: Boolean, default: false },
}, { _id: false });

const dailyEntrySchema = new mongoose.Schema({
  userId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true,
  },
  date: {
    type: String, // Format: YYYY-MM-DD
    required: true,
  },
  travel: {
    bike: { type: travelModeSchema, default: () => ({}) },
    car: { type: travelModeSchema, default: () => ({}) },
    public_transport: { type: travelModeSchema, default: () => ({}) },
  },
  food: {
    breakfast: { type: mealSchema, default: () => ({}) },
    lunch: { type: mealSchema, default: () => ({}) },
    dinner: { type: mealSchema, default: () => ({}) },
  },
  waste: {
    entries: {
      type: [wasteEntrySchema],
      default: [],
    },
    skipped: { type: Boolean, default: false },
    submitted: { type: Boolean, default: false },
    isLocked: { type: Boolean, default: false },
  },
  electricity: {
    entries: {
      type: [electricityEntrySchema],
      default: [],
    },
    skipped: { type: Boolean, default: false },
    submitted: { type: Boolean, default: false },
    isLocked: { type: Boolean, default: false },
  },
  googleFit: {
    type: googleFitSchema,
    default: () => ({}),
  },
  totalCO2Emission: {
    type: Number,
    default: 0,
  },
  totalCO2Saving: {
    type: Number,
    default: 0,
  },
}, {
  timestamps: true,
});

// Compound index for efficient lookups
dailyEntrySchema.index({ userId: 1, date: 1 }, { unique: true });

// Method to recalculate totals
dailyEntrySchema.methods.recalculateTotals = function () {
  let totalEmission = 0;
  let totalSaving = 0;

  // Travel (fixed keys, same pattern as food)
  ['bike', 'car', 'public_transport'].forEach((mode) => {
    if (this.travel?.[mode] && !this.travel[mode].skipped) {
      totalEmission += this.travel[mode].co2Emission || 0;
    }
  });

  // Food
  ['breakfast', 'lunch', 'dinner'].forEach((meal) => {
    if (this.food?.[meal] && !this.food[meal].skipped) {
      totalEmission += this.food[meal].co2Emission || 0;
    }
  });

  // Waste
  if (this.waste?.entries && this.waste.entries.length > 0 && !this.waste.skipped) {
    this.waste.entries.forEach((w) => {
      totalEmission += w?.co2Emission || 0;
      totalSaving += w?.co2Saving || 0;
    });
  }

  // Electricity
  if (this.electricity?.entries && this.electricity.entries.length > 0) {
    this.electricity.entries.forEach((e) => {
      totalEmission += e?.co2Emission || 0;
    });
  }

  // Google Fit savings
  if (this.googleFit) {
    totalSaving += this.googleFit.co2Saving || 0;
  }

  this.totalCO2Emission = parseFloat(totalEmission.toFixed(4));
  this.totalCO2Saving = parseFloat(totalSaving.toFixed(4));
};

module.exports = mongoose.model('DailyEntry', dailyEntrySchema);
