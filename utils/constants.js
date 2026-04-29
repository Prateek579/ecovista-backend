// ========================
// TRAVEL EMISSION FACTORS (kg CO2 per km)
// ========================
const TRAVEL_EMISSION_FACTORS = {
  car: 0.21,
  bike: 0.05,
  public_transport: 0.089,
};

// ========================
// FOOD OPTIONS
// ========================
const FOOD_OPTIONS = {
  breakfast: {
    veg: ['Paratha / Roti', 'Poha', 'Upma', 'Bread & Butter', 'Milk', 'Curd / Yogurt', 'Fruits', 'Tea / Coffee', 'Paneer Dish', 'Veg Sandwich'],
    non_veg: ['Eggs', 'Egg Sandwich', 'Chicken Sandwich', 'Non-veg Roll', 'Bread & Butter', 'Milk / Tea / Coffee', 'Meat (Leftover)'],
  },
  lunch: {
    veg: ['Rice', 'Roti / Chapati', 'Dal', 'Mixed Vegetables', 'Paneer Curry', 'Salad', 'Curd', 'Rajma / Chole', 'Khichdi'],
    non_veg: ['Chicken Curry', 'Mutton Curry', 'Fish Curry', 'Egg Curry', 'Rice', 'Roti / Chapati', 'Salad', 'Dal'],
  },
  dinner: {
    veg: ['Roti / Chapati', 'Rice', 'Dal', 'Vegetables', 'Paneer Dish', 'Salad', 'Curd', 'Khichdi'],
    non_veg: ['Chicken Dish', 'Fish Dish', 'Mutton Dish', 'Egg Curry', 'Rice', 'Roti / Chapati', 'Salad'],
  },
};

// ========================
// FOOD EMISSION FACTORS (kg CO2 per kg of food)
// ========================
const FOOD_EMISSION_FACTORS = {
  'Paratha / Roti': 2.5,
  'Poha': 1.8,
  'Upma': 1.6,
  'Bread & Butter': 2.7,
  'Milk': 3.0,
  'Curd / Yogurt': 2.2,
  'Fruits': 1.1,
  'Tea / Coffee': 4.5,
  'Paneer Dish': 8.0,
  'Veg Sandwich': 2.5,
  'Eggs': 4.5,
  'Egg Sandwich': 3.8,
  'Chicken Sandwich': 6.0,
  'Non-veg Roll': 6.5,
  'Milk / Tea / Coffee': 3.8,
  'Meat (Leftover)': 7.0,
  'Rice': 2.7,
  'Roti / Chapati': 2.5,
  'Dal': 1.8,
  'Mixed Vegetables': 2.0,
  'Vegetables': 2.0,
  'Paneer Curry': 8.0,
  'Salad': 1.0,
  'Curd': 2.2,
  'Rajma / Chole': 2.0,
  'Khichdi': 2.2,
  'Chicken Curry': 6.0,
  'Mutton Curry': 20.0,
  'Fish Curry': 5.0,
  'Egg Curry': 4.5,
  'Chicken Dish': 6.0,
  'Fish Dish': 5.0,
  'Mutton Dish': 20.0,
};

// ========================
// PORTION TABLE (kg per serving)
// Columns: M 18-25, M 26-40, M 41-60, M 60+, F 18-25, F 26-40, F 41-60, F 60+
// ========================
const PORTION_TABLE = {
  'Paratha / Roti': [0.10, 0.10, 0.09, 0.08, 0.08, 0.08, 0.07, 0.06],
  'Poha': [0.18, 0.16, 0.14, 0.12, 0.14, 0.14, 0.12, 0.10],
  'Upma': [0.18, 0.16, 0.14, 0.12, 0.14, 0.14, 0.12, 0.10],
  'Bread & Butter': [0.12, 0.12, 0.10, 0.10, 0.10, 0.10, 0.08, 0.08],
  'Milk': [0.10, 0.10, 0.08, 0.08, 0.10, 0.10, 0.08, 0.08],
  'Curd / Yogurt': [0.05, 0.05, 0.04, 0.04, 0.05, 0.05, 0.04, 0.04],
  'Fruits': [0.10, 0.10, 0.08, 0.08, 0.10, 0.10, 0.08, 0.08],
  'Tea / Coffee': [0.25, 0.25, 0.20, 0.20, 0.20, 0.20, 0.20, 0.15],
  'Paneer Dish': [0.03, 0.03, 0.02, 0.02, 0.02, 0.02, 0.02, 0.01],
  'Veg Sandwich': [0.12, 0.12, 0.10, 0.10, 0.10, 0.10, 0.08, 0.08],
  'Eggs': [0.06, 0.05, 0.05, 0.04, 0.05, 0.05, 0.04, 0.04],
  'Egg Sandwich': [0.12, 0.10, 0.10, 0.08, 0.10, 0.10, 0.08, 0.08],
  'Chicken Sandwich': [0.15, 0.14, 0.12, 0.10, 0.12, 0.12, 0.10, 0.08],
  'Non-veg Roll': [0.18, 0.16, 0.14, 0.12, 0.14, 0.14, 0.12, 0.10],
  'Milk / Tea / Coffee': [0.25, 0.25, 0.20, 0.20, 0.20, 0.20, 0.20, 0.15],
  'Meat (Leftover)': [0.12, 0.10, 0.09, 0.08, 0.10, 0.09, 0.08, 0.07],
  'Rice': [0.20, 0.18, 0.16, 0.14, 0.16, 0.15, 0.14, 0.12],
  'Roti / Chapati': [0.10, 0.10, 0.09, 0.08, 0.08, 0.08, 0.07, 0.06],
  'Dal': [0.05, 0.05, 0.04, 0.04, 0.04, 0.04, 0.04, 0.03],
  'Mixed Vegetables': [0.08, 0.08, 0.07, 0.07, 0.07, 0.07, 0.06, 0.06],
  'Vegetables': [0.08, 0.08, 0.07, 0.07, 0.07, 0.07, 0.06, 0.06],
  'Paneer Curry': [0.03, 0.03, 0.02, 0.02, 0.02, 0.02, 0.02, 0.01],
  'Salad': [0.03, 0.03, 0.03, 0.02, 0.03, 0.03, 0.02, 0.02],
  'Curd': [0.05, 0.05, 0.04, 0.04, 0.05, 0.05, 0.04, 0.04],
  'Rajma / Chole': [0.06, 0.06, 0.05, 0.05, 0.05, 0.05, 0.04, 0.04],
  'Khichdi': [0.18, 0.16, 0.14, 0.12, 0.14, 0.14, 0.12, 0.10],
  'Chicken Curry': [0.12, 0.10, 0.09, 0.08, 0.10, 0.09, 0.08, 0.07],
  'Mutton Curry': [0.08, 0.07, 0.06, 0.05, 0.06, 0.06, 0.05, 0.05],
  'Fish Curry': [0.10, 0.10, 0.08, 0.08, 0.08, 0.08, 0.07, 0.07],
  'Chicken Dish': [0.12, 0.10, 0.09, 0.08, 0.10, 0.09, 0.08, 0.07],
  'Fish Dish': [0.10, 0.10, 0.08, 0.08, 0.08, 0.08, 0.07, 0.07],
  'Mutton Dish': [0.08, 0.07, 0.06, 0.05, 0.06, 0.06, 0.05, 0.05],
  'Egg Curry': [0.06, 0.05, 0.05, 0.04, 0.05, 0.05, 0.04, 0.04],
};

// ========================
// WASTE ITEM EMISSION FACTORS (kg CO2 per kg)
// ========================
const WASTE_ITEM_FACTORS = {
  food: { 'Cooked leftovers': 2.5, 'Raw vegetables/fruits': 2.0, 'Expired food': 3.0 },
  plastic: { 'Bottles': 6.0, 'Carry bags': 5.5, 'Food packaging': 6.5, 'Containers': 6.0, 'Wrappers': 6.5 },
  paper: { 'Newspaper': 1.3, 'Cardboard': 1.5, 'Tissue': 1.7, 'Office': 1.5 },
  metal: { 'Aluminium cans': 9.0, 'Scrap': 2.5, 'Food tins': 3.0, 'Cans': 9.0, 'Foil': 3.0 },
  glass: { 'Bottles': 1.2, 'Broken glass': 1.0, 'Jars': 1.2 },
  e_waste: { 'Mobile accessories': 5, 'Batteries': 10, 'Electronics': 25, 'Devices': 25, 'Cables': 5 },
  other: { 'Other': 2.0 },
};

// ========================
// WASTE QUANTITY LABELS (maps label to kg)
// ========================
const WASTE_QUANTITY_LABELS = {
  food: { '<0.25kg': 0.2, '0.25-0.5kg': 0.375, '0.5-1kg': 0.75, '>1kg': 1.2 },
  plastic: { '<0.1kg': 0.08, '0.1-0.25kg': 0.18, '0.25-0.5kg': 0.38, '>0.5kg': 0.65 },
  paper: { '<0.25kg': 0.2, '0.25-0.5kg': 0.375, '0.5-1kg': 0.75, '>1kg': 1.2 },
  metal: { '<0.1kg': 0.08, '0.1-0.25kg': 0.18, '0.25-0.5kg': 0.38, '>0.5kg': 0.65 },
  glass: { '<0.25kg': 0.2, '0.25-0.5kg': 0.375, '0.5-1kg': 0.75, '>1kg': 1.2 },
  e_waste: { '1': 1, '2-3': 2.5, 'More': 4 },
};

// ========================
// ELECTRICITY APPLIANCES
// ========================
const ELECTRICITY_APPLIANCES = {
  ac: { label: 'AC', power: 1.5, factor: 0.85 },
  refrigerator: { label: 'Refrigerator', power: 0.2, factor: 0.85 },
  washing_machine: { label: 'Washing Machine', power: 0.5, factor: 0.85 },
  microwave: { label: 'Microwave', power: 1.2, factor: 0.85 },
  desktop: { label: 'Desktop', power: 0.2, factor: 0.85 },
  tv: { label: 'TV', power: 0.1, factor: 0.85 },
  lights: { label: 'Lights', power: 0.06, factor: 0.85 },
  fans: { label: 'Fans', power: 0.07, factor: 0.85 },
  laptop: { label: 'Laptop', power: 0.06, factor: 0.85 },
  mobile_charging: { label: 'Mobile Charging', power: 0.01, factor: 0.85 },
  iron: { label: 'Iron', power: 1.0, factor: 0.85 },
  geyser: { label: 'Geyser', power: 2.0, factor: 0.85 },
  kettle: { label: 'Kettle', power: 1.5, factor: 0.85 },
  mixer: { label: 'Mixer', power: 0.5, factor: 0.85 },
};

// ========================
// GOOGLE FIT - CO2 SAVINGS
// Average car emission used as baseline for savings calculation
// ========================
const CAR_EMISSION_PER_KM = 0.21;

module.exports = {
  TRAVEL_EMISSION_FACTORS,
  FOOD_OPTIONS,
  FOOD_EMISSION_FACTORS,
  PORTION_TABLE,
  WASTE_ITEM_FACTORS,
  WASTE_QUANTITY_LABELS,
  ELECTRICITY_APPLIANCES,
  CAR_EMISSION_PER_KM,
};
