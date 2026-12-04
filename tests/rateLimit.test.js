const assert = require('node:assert/strict');
const { test, before, after } = require('node:test');
const http = require('node:http');
const express = require('express');

const parseTrustProxy = require('../utils/parseTrustProxy');
const {
  createLoginLimiter,
  createGlobalLimiter,
} = require('../middleware/rateLimit');
const { errorHandler } = require('../middleware');
const login = require('../controllers/auth/login');
const requireBody = require('../middleware/requireBody');

const originalSecret = process.env.SECRET;
const originalPassword = process.env.PASSWORD;

before(() => {
  process.env.SECRET = 'test-secret-used-only-for-rate-limit-tests';
  process.env.PASSWORD = 'correct-password';
});

after(() => {
  for (const [name, value] of [
    ['SECRET', originalSecret],
    ['PASSWORD', originalPassword],
  ]) {
    if (value === undefined) {
      delete process.env[name];
    } else {
      process.env[name] = value;
    }
  }
});

const start = async (configure) => {
  const app = express();
  configure(app);
  app.use(errorHandler);
  const server = http.createServer(app);
  await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
  const base = `http://127.0.0.1:${server.address().port}`;
  return { base, close: () => new Promise((r) => server.close(r)) };
};

const postLogin = (base, password) =>
  fetch(`${base}/api/auth`, {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({ password, duration: '1d' }),
  });

const loginApp = (limit) => (app) => {
  app.use(express.json());
  app.post(
    '/api/auth',
    createLoginLimiter({ limit }),
    requireBody(['password', 'duration']),
    login
  );
};

test('login limiter returns 429 after the failed attempt limit', async () => {
  const { base, close } = await start(loginApp(3));
  try {
    for (let i = 0; i < 3; i++) {
      assert.equal((await postLogin(base, 'wrong')).status, 401);
    }
    const blocked = await postLogin(base, 'wrong');
    assert.equal(blocked.status, 429);
    assert.deepEqual(await blocked.json(), {
      success: false,
      error: 'Too many failed login attempts, try again later',
    });
    assert.ok(blocked.headers.get('ratelimit'));
    // Even the correct password is refused while limited
    assert.equal((await postLogin(base, 'correct-password')).status, 429);
  } finally {
    await close();
  }
});

test('successful logins are not counted', async () => {
  const { base, close } = await start(loginApp(2));
  try {
    for (let i = 0; i < 6; i++) {
      assert.equal((await postLogin(base, 'correct-password')).status, 200);
    }
    assert.equal((await postLogin(base, 'wrong')).status, 401);
    assert.equal((await postLogin(base, 'correct-password')).status, 200);
  } finally {
    await close();
  }
});

test('default global limiter does not trip under normal usage', async () => {
  const { base, close } = await start((app) => {
    app.use(createGlobalLimiter());
    app.get('/', (req, res) => res.send('ok'));
  });
  try {
    const results = await Promise.all(
      Array.from({ length: 300 }, () => fetch(base))
    );
    assert.ok(results.every((r) => r.status === 200));
  } finally {
    await close();
  }
});

test('global limiter returns 429 once its limit is exceeded', async () => {
  const { base, close } = await start((app) => {
    app.use(createGlobalLimiter({ limit: 2 }));
    app.get('/', (req, res) => res.send('ok'));
  });
  try {
    assert.equal((await fetch(base)).status, 200);
    assert.equal((await fetch(base)).status, 200);
    const blocked = await fetch(base);
    assert.equal(blocked.status, 429);
    assert.equal((await blocked.json()).success, false);
  } finally {
    await close();
  }
});

test('parseTrustProxy parses TRUST_PROXY values', () => {
  assert.equal(parseTrustProxy(undefined), undefined);
  assert.equal(parseTrustProxy(''), undefined);
  assert.equal(parseTrustProxy('  '), undefined);
  assert.equal(parseTrustProxy('true'), true);
  assert.equal(parseTrustProxy('FALSE'), false);
  assert.equal(parseTrustProxy('1'), 1);
  assert.equal(parseTrustProxy('0'), 0);
  assert.deepEqual(parseTrustProxy('10.0.0.0/8'), ['10.0.0.0/8']);
  assert.deepEqual(parseTrustProxy('loopback, 172.18.0.0/16 ,'), [
    'loopback',
    '172.18.0.0/16',
  ]);
});

test('api.js honours TRUST_PROXY', () => {
  const original = process.env.TRUST_PROXY;
  const apiPath = require.resolve('../api');
  try {
    process.env.TRUST_PROXY = '2';
    delete require.cache[apiPath];
    assert.equal(require('../api').get('trust proxy'), 2);

    delete process.env.TRUST_PROXY;
    delete require.cache[apiPath];
    assert.equal(require('../api').get('trust proxy'), false);
  } finally {
    if (original === undefined) {
      delete process.env.TRUST_PROXY;
    } else {
      process.env.TRUST_PROXY = original;
    }
    delete require.cache[apiPath];
  }
});
