const assert = require('node:assert/strict');
const { describe, it } = require('node:test');

const {
  parseCoordinates,
  roundCoordinate,
  cacheKey,
  createWeatherCache,
} = require('../utils/weatherLocation');

describe('parseCoordinates', () => {
  it('accepts valid numeric strings', () => {
    assert.deepEqual(parseCoordinates('52.22', '-21.01'), {
      lat: 52.22,
      long: -21.01,
    });
  });

  it('accepts the boundary values', () => {
    assert.ok(parseCoordinates('90', '180'));
    assert.ok(parseCoordinates('-90', '-180'));
  });

  it('rejects out of range values', () => {
    assert.equal(parseCoordinates('90.1', '0'), null);
    assert.equal(parseCoordinates('0', '180.1'), null);
    assert.equal(parseCoordinates('999', '0'), null);
  });

  it('rejects missing, empty, and non numeric values', () => {
    assert.equal(parseCoordinates(undefined, '0'), null);
    assert.equal(parseCoordinates('0', undefined), null);
    assert.equal(parseCoordinates('', ''), null);
    assert.equal(parseCoordinates('abc', '0'), null);
    assert.equal(parseCoordinates('NaN', 'Infinity'), null);
  });
});

describe('rounding and cache keys', () => {
  it('rounds to two decimals', () => {
    assert.equal(roundCoordinate(52.2249), 52.22);
    assert.equal(roundCoordinate(21.0151), 21.02);
  });

  it('does not produce a negative zero key', () => {
    assert.equal(cacheKey(-0.001, 0), '0.00,0.00');
  });

  it('maps nearby positions to the same key', () => {
    assert.equal(cacheKey(52.221, 21.011), cacheKey(52.2249, 21.0149));
    assert.notEqual(cacheKey(52.22, 21.01), cacheKey(52.23, 21.01));
  });
});

describe('createWeatherCache', () => {
  const setup = (ttlMs = 1000) => {
    let time = 0;
    const calls = [];
    const get = createWeatherCache({
      ttlMs,
      now: () => time,
      fetcher: async (lat, long) => {
        calls.push([lat, long]);
        return { lat, long, n: calls.length };
      },
    });
    return { get, calls, advance: (ms) => (time += ms) };
  };

  it('reuses a result within the TTL for nearby coordinates', async () => {
    const { get, calls } = setup();
    const first = await get(52.221, 21.011);
    const second = await get(52.2249, 21.0149);

    assert.equal(calls.length, 1);
    assert.equal(first, second);
  });

  it('passes rounded coordinates to the fetcher', async () => {
    const { get, calls } = setup();
    await get(52.2249, 21.0151);

    assert.deepEqual(calls, [[52.22, 21.02]]);
  });

  it('fetches again after the TTL expires', async () => {
    const { get, calls, advance } = setup(1000);
    await get(10, 10);
    advance(1001);
    await get(10, 10);

    assert.equal(calls.length, 2);
  });

  it('keeps separate entries for distant locations', async () => {
    const { get, calls } = setup();
    await get(10, 10);
    await get(40, 40);

    assert.equal(calls.length, 2);
  });

  it('does not cache failures', async () => {
    let fail = true;
    let calls = 0;
    const get = createWeatherCache({
      fetcher: async () => {
        calls++;
        if (fail) throw new Error('boom');
        return {};
      },
    });

    await assert.rejects(() => get(1, 1), /boom/);
    fail = false;
    await get(1, 1);

    assert.equal(calls, 2);
  });
});
