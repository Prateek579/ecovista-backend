const {
  TRAVEL_EMISSION_FACTORS,
  FOOD_EMISSION_FACTORS,
  PORTION_TABLE,
  WASTE_ITEM_FACTORS,
  WASTE_QUANTITY_LABELS,
  ELECTRICITY_APPLIANCES,
  CAR_EMISSION_PER_KM,
} = require('./constants');

/**
 * Get the portion index based on age and gender.
 * Columns: M 18-25, M 26-40, M 41-60, M 60+, F 18-25, F 26-40, F 41-60, F 60+
 */
function getPortionIndex(age, gender) {
  const isMale = gender?.toLowerCase() === 'male';
  const offset = isMale ? 0 : 4;

  if (age >= 18 && age <= 25) return offset + 0;
  if (age >= 26 && age <= 40) return offset + 1;
  if (age >= 41 && age <= 60) return offset + 2;
  return offset + 3; // 60+
}

/**
 * Calculate CO2 emission from travel.
 * @param {string} mode - 'car', 'bike', or 'public_transport'
 * @param {number} distance - distance in km
 * @returns {{ co2Emission: number }}
 */
function calculateTravelCO2(mode, distance) {
  const factor = TRAVEL_EMISSION_FACTORS[mode] || 0;
  const co2Emission = parseFloat((factor * distance).toFixed(4));
  return { co2Emission };
}

/**
 * Calculate CO2 emission from food items for a meal.
 * @param {string[]} items - array of food item names
 * @param {number} age - user's age
 * @param {string} gender - 'male' or 'female'
 * @returns {{ co2Emission: number, breakdown: object[] }}
 */
function calculateFoodCO2(items, age, gender) {
  const portionIdx = getPortionIndex(age, gender);
  let totalCO2 = 0;
  const breakdown = [];

  for (const item of items) {
    const emissionFactor = FOOD_EMISSION_FACTORS[item];
    const portionRow = PORTION_TABLE[item];

    if (emissionFactor !== undefined && portionRow) {
      const portion = portionRow[portionIdx] || 0.1;
      const co2 = parseFloat((emissionFactor * portion).toFixed(4));
      totalCO2 += co2;
      breakdown.push({ item, portion, emissionFactor, co2 });
    }
  }

  return {
    co2Emission: parseFloat(totalCO2.toFixed(4)),
    breakdown,
  };
}

/**
 * Calculate CO2 emission and savings from waste.
 * @param {string} category - e.g. 'food', 'plastic', 'paper', etc.
 * @param {string[]} items - selected waste sub-items
 * @param {string} quantityLabel - e.g. '<0.25kg', '0.25-0.5kg', etc.
 * @param {boolean} recycled - whether waste was recycled
 * @returns {{ co2Emission: number, co2Saving: number }}
 */
function calculateWasteCO2(category, items, quantityLabel, recycled) {
  const categoryFactors = WASTE_ITEM_FACTORS[category];
  const quantityMap = WASTE_QUANTITY_LABELS[category];

  if (!categoryFactors || !quantityMap) {
    return { co2Emission: 0, co2Saving: 0 };
  }

  const quantityKg = quantityMap[quantityLabel] || 0;

  // Average emission factor across selected items
  let totalFactor = 0;
  let count = 0;
  for (const item of items) {
    if (categoryFactors[item] !== undefined) {
      totalFactor += categoryFactors[item];
      count++;
    }
  }
  const avgFactor = count > 0 ? totalFactor / count : 0;

  const rawEmission = avgFactor * quantityKg;

  if (recycled) {
    // Recycled: 40% emission, 60% saving
    return {
      co2Emission: parseFloat((rawEmission * 0.4).toFixed(4)),
      co2Saving: parseFloat((rawEmission * 0.6).toFixed(4)),
    };
  }

  return {
    co2Emission: parseFloat(rawEmission.toFixed(4)),
    co2Saving: 0,
  };
}

/**
 * Calculate CO2 emission from electricity usage.
 * @param {string} applianceKey - key from ELECTRICITY_APPLIANCES
 * @param {number} hours - hours of usage
 * @returns {{ co2Emission: number }}
 */
function calculateElectricityCO2(applianceKey, hours) {
  const appliance = ELECTRICITY_APPLIANCES[applianceKey];
  if (!appliance) {
    return { co2Emission: 0 };
  }

  // CO2 = power (kW) × hours × emission factor (kg CO2/kWh)
  const co2Emission = parseFloat((appliance.power * hours * appliance.factor).toFixed(4));
  return { co2Emission };
}

/**
 * Calculate CO2 savings from Google Fit activities.
 * Savings = what would have been emitted if driven by car.
 * @param {number} walkingKm
 * @param {number} runningKm
 * @param {number} cyclingKm
 * @returns {{ co2Saving: number, totalDistanceKm: number }}
 */
function calculateGoogleFitSavings(walkingKm, runningKm, cyclingKm) {
  const totalDistanceKm = (walkingKm || 0) + (runningKm || 0) + (cyclingKm || 0);
  const co2Saving = parseFloat((totalDistanceKm * CAR_EMISSION_PER_KM).toFixed(4));
  return { co2Saving, totalDistanceKm };
}

module.exports = {
  calculateTravelCO2,
  calculateFoodCO2,
  calculateWasteCO2,
  calculateElectricityCO2,
  calculateGoogleFitSavings,
  getPortionIndex,
};
