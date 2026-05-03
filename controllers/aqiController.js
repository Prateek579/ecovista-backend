const axios = require('axios');
const User = require('../models/User');

/**
 * GET /api/aqi
 * Fetch AQI for current user's stored location
 */
exports.getAQI = async (req, res) => {
  try {
    const user = await User.findById(req.userId);
    if (!user || !user.location || !user.location.lat) {
      return res.status(400).json({ error: 'User location not set' });
    }

    const { lat, lon } = user.location;
    
    // Using WAQI API as a primary choice (User should add WAQI_TOKEN to .env)
    // Fallback to a mock or message if no token
    const token = process.env.WAQI_TOKEN;
    
    if (!token) {
      // If no token, we can try a public one or return a specific error
      // For demonstration, let's try to use a demo token if possible or just return a message
      return res.status(200).json({ 
        message: 'WAQI_TOKEN missing in .env. Please add it to fetch real-time AQI.',
        mockData: true,
        aqi: 42,
        city: 'Sample City',
        dominantPollutant: 'pm25',
        status: 'Good'
      });
    }

    const response = await axios.get(`https://api.waqi.info/feed/geo:${lat};${lon}/?token=${token}`);
    
    if (response.data.status !== 'ok') {
      return res.status(400).json({ error: 'Failed to fetch AQI from service' });
    }

    const data = response.data.data;
    
    res.json({
      aqi: data.aqi,
      city: data.city.name,
      dominantPollutant: data.dominentpol,
      time: data.time.s,
      status: getAQIStatus(data.aqi)
    });

  } catch (error) {
    console.error('AQI Fetch Error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
};

function getAQIStatus(aqi) {
  if (aqi <= 50) return 'Good';
  if (aqi <= 100) return 'Moderate';
  if (aqi <= 150) return 'Unhealthy for Sensitive Groups';
  if (aqi <= 200) return 'Unhealthy';
  if (aqi <= 300) return 'Very Unhealthy';
  return 'Hazardous';
}
