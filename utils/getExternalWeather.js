const Weather = require('../models/Weather');
const axios = require('axios');
const loadConfig = require('./loadConfig');

// Request current conditions from WeatherAPI and map them to our fields.
// Does not touch the database.
const fetchWeather = async (lat, long, secret) => {
  const res = await axios.get('https://api.weatherapi.com/v1/current.json', {
    params: { key: secret, q: `${lat},${long}` },
  });

  const cursor = res.data.current;
  return {
    externalLastUpdate: cursor.last_updated,
    tempC: cursor.temp_c,
    tempF: cursor.temp_f,
    isDay: cursor.is_day,
    cloud: cursor.cloud,
    conditionText: cursor.condition.text,
    conditionCode: cursor.condition.code,
    humidity: cursor.humidity,
    windK: cursor.wind_kph,
    windM: cursor.wind_mph,
  };
};

// Fetch weather for the configured (shared) location and save it
const getExternalWeather = async () => {
  const { WEATHER_API_KEY: secret, lat, long } = await loadConfig();

  try {
    const data = await fetchWeather(lat, long, secret);
    return await Weather.create(data);
  } catch (err) {
    throw new Error('External API request failed');
  }
};

module.exports = getExternalWeather;
module.exports.fetchWeather = fetchWeather;
