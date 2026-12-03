// Helpers for per-visitor weather lookups.

const CACHE_TTL_MS = 15 * 60 * 1000;

// Parse and validate query-string coordinates.
// Returns { lat, long } or null when the input is not a valid position.
const parseCoordinates = (lat, long) => {
  if (lat === undefined || long === undefined || lat === '' || long === '') {
    return null;
  }

  const parsedLat = Number(lat);
  const parsedLong = Number(long);

  if (!Number.isFinite(parsedLat) || !Number.isFinite(parsedLong)) {
    return null;
  }

  if (Math.abs(parsedLat) > 90 || Math.abs(parsedLong) > 180) {
    return null;
  }

  return { lat: parsedLat, long: parsedLong };
};

// Round to 2 decimals (~1 km) so nearby visitors share one cache entry
// and precise positions are never kept on the server.
const roundCoordinate = (value) => {
  // Avoid "-0" as a cache key
  return Math.round(value * 100) / 100 || 0;
};

const cacheKey = (lat, long) =>
  `${roundCoordinate(lat).toFixed(2)},${roundCoordinate(long).toFixed(2)}`;

// In-memory cache. `fetcher(lat, long)` is only called on a miss and receives
// the rounded coordinates. The clock is injectable for tests.
const createWeatherCache = ({
  fetcher,
  ttlMs = CACHE_TTL_MS,
  now = Date.now,
}) => {
  const entries = new Map();

  return async (lat, long) => {
    const key = cacheKey(lat, long);
    const hit = entries.get(key);

    if (hit && hit.expires > now()) {
      return hit.data;
    }

    const data = await fetcher(roundCoordinate(lat), roundCoordinate(long));
    entries.set(key, { data, expires: now() + ttlMs });

    // Drop expired entries so the map cannot grow without bound
    for (const [k, v] of entries) {
      if (v.expires <= now()) entries.delete(k);
    }

    return data;
  };
};

module.exports = {
  CACHE_TTL_MS,
  parseCoordinates,
  roundCoordinate,
  cacheKey,
  createWeatherCache,
};
