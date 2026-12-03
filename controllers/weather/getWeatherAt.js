const asyncWrapper = require('../../middleware/asyncWrapper');
const ErrorResponse = require('../../utils/ErrorResponse');
const loadConfig = require('../../utils/loadConfig');
const { fetchWeather } = require('../../utils/getExternalWeather');
const {
  parseCoordinates,
  createWeatherCache,
} = require('../../utils/weatherLocation');

// Cache keyed by rounded coordinates; the API key is read per request
let currentSecret = '';
const getCached = createWeatherCache({
  fetcher: (lat, long) => fetchWeather(lat, long, currentSecret),
});

// @desc      Get weather for given coordinates (not stored)
// @route     GET /api/weather/at?lat=&long=
// @access    Public
const getWeatherAt = asyncWrapper(async (req, res, next) => {
  const coords = parseCoordinates(req.query.lat, req.query.long);

  if (!coords) {
    return next(new ErrorResponse('Invalid coordinates', 400));
  }

  const { WEATHER_API_KEY } = await loadConfig();

  if (!WEATHER_API_KEY) {
    return next(new ErrorResponse('Weather API key is not configured', 404));
  }

  currentSecret = WEATHER_API_KEY;

  let data;
  try {
    data = await getCached(coords.lat, coords.long);
  } catch (err) {
    return next(new ErrorResponse('External API request failed', 502));
  }

  res.status(200).json({
    success: true,
    data,
  });
});

module.exports = getWeatherAt;
