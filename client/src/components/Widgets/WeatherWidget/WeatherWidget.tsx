import axios from 'axios';
import { Fragment, useEffect, useRef, useState } from 'react';
import { useSelector } from 'react-redux';

import { ApiResponse, Weather } from '../../../interfaces';
import { State } from '../../../store/reducers';
import { weatherTemplate } from '../../../utility/templateObjects/weatherTemplate';
import { WeatherIcon } from '../../UI';
import classes from './WeatherWidget.module.css';

// Redux
// Typescript
// CSS
// UI
export const WeatherWidget = (): JSX.Element => {
  const { loading: configLoading, config } = useSelector(
    (state: State) => state.config
  );

  const [weather, setWeather] = useState<Weather>(weatherTemplate);
  const [isLoading, setIsLoading] = useState(true);

  // True while showing this visitor's own weather. A ref so the WebSocket
  // handler (created once) always sees the current value.
  const visitorActive = useRef(false);
  const useVisitorLocation = config.weatherUseVisitorLocation;

  // Initial request to get data
  useEffect(() => {
    axios
      .get<ApiResponse<Weather[]>>('/api/weather')
      .then((data) => {
        const weatherData = data.data.data[0];
        if (weatherData) {
          setWeather(weatherData);
        }
        setIsLoading(false);
      })
      .catch((err) => console.log(err));
  }, []);

  // Open socket for data updates
  useEffect(() => {
    const socketProtocol =
      document.location.protocol === 'http:' ? 'ws:' : 'wss:';
    const socketAddress = `${socketProtocol}//${window.location.host}/socket`;
    const webSocketClient = new WebSocket(socketAddress);

    webSocketClient.onmessage = (e) => {
      const data = JSON.parse(e.data);
      // Shared weather pushes must not overwrite the visitor's weather
      if (visitorActive.current) return;

      setWeather((prev) => ({
        ...prev,
        ...data,
      }));
    };

    return () => webSocketClient.close();
  }, []);

  // Optional: weather for the visitor's own browser location
  useEffect(() => {
    if (
      !useVisitorLocation ||
      !window.isSecureContext ||
      !('geolocation' in window.navigator)
    ) {
      visitorActive.current = false;
      return;
    }

    let cancelled = false;

    const fallBack = () => {
      if (!cancelled) visitorActive.current = false;
    };

    const fetchVisitorWeather = () => {
      window.navigator.geolocation.getCurrentPosition(
        ({ coords: { latitude, longitude } }) => {
          axios
            .get<ApiResponse<Weather>>('/api/weather/at', {
              params: { lat: latitude, long: longitude },
            })
            .then((res) => {
              if (cancelled) return;
              visitorActive.current = true;
              // Not a database row, so give it a positive id to render
              setWeather((prev) => ({ ...prev, ...res.data.data, id: 1 }));
            })
            .catch(fallBack);
        },
        fallBack,
        { timeout: 10000, maximumAge: 600000 }
      );
    };

    fetchVisitorWeather();
    const interval = setInterval(fetchVisitorWeather, 15 * 60 * 1000);

    return () => {
      cancelled = true;
      visitorActive.current = false;
      clearInterval(interval);
    };
  }, [useVisitorLocation]);

  return (
    <div className={classes.WeatherWidget}>
      {configLoading ||
        (config.WEATHER_API_KEY && weather.id > 0 && (
          <Fragment>
            <div className={classes.WeatherIcon}>
              <WeatherIcon
                weatherStatusCode={weather.conditionCode}
                isDay={weather.isDay}
              />
            </div>
            <div className={classes.WeatherDetails}>
              {/* TEMPERATURE */}
              {config.isCelsius ? (
                <span>{weather.tempC}°C</span>
              ) : (
                <span>{Math.round(weather.tempF)}°F</span>
              )}

              {/* ADDITIONAL DATA */}
              <span>{weather[config.weatherData]}%</span>
            </div>
          </Fragment>
        ))}
    </div>
  );
};
