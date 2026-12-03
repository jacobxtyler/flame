const express = require('express');
const router = express.Router();

const {
  getWeather, updateWeather, getWeatherAt
} = require('../controllers/weather');

router
  .route('/')
  .get(getWeather);

router
  .route('/at')
  .get(getWeatherAt);

router
  .route('/update')
  .get(updateWeather);


module.exports = router;