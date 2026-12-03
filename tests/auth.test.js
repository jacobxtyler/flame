const assert = require('node:assert/strict');
const { test, before, after } = require('node:test');
const jwt = require('jsonwebtoken');
const auth = require('../middleware/auth');
const login = require('../controllers/auth/login');
const validate = require('../controllers/auth/validate');

const originalSecret = process.env.SECRET;
const originalPassword = process.env.PASSWORD;

before(() => {
  process.env.SECRET = 'test-secret-used-only-for-auth-regression-tests';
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

const invoke = async (handler, body) => {
  const result = {};
  const response = {
    status(code) {
      result.status = code;
      return this;
    },
    json(value) {
      result.body = value;
    },
  };
  await handler({ body }, response, (error) => {
    result.error = error;
  });
  return result;
};

test('login rejects requests when no password is configured', async () => {
  delete process.env.PASSWORD;
  for (const password of [undefined, null, '', 'flame_password']) {
    const result = await invoke(login, { password, duration: '1h' });
    assert.equal(result.error.statusCode, 401);
    assert.equal(result.body, undefined);
  }
});

test('login rejects password type coercion', async () => {
  process.env.PASSWORD = '1234';
  for (const password of [1234, ['1234'], false]) {
    const result = await invoke(login, { password, duration: '1h' });
    assert.equal(result.error.statusCode, 401);
  }
});

test('valid login token works in authentication and validation', async () => {
  process.env.PASSWORD = 'test-password';
  const result = await invoke(login, {
    password: 'test-password',
    duration: '1h',
  });
  assert.equal(result.status, 200);
  const token = result.body.data.token;
  const request = { header: () => `Bearer ${token}` };
  let nextCalled = false;
  auth(request, {}, () => {
    nextCalled = true;
  });
  assert.equal(request.isAuthenticated, true);
  assert.equal(nextCalled, true);
  const validation = await invoke(validate, { token });
  assert.equal(validation.body.data.token.isValid, true);
});

test('authentication and validation reject invalid tokens', async () => {
  const tokens = [
    'invalid-token',
    jwt.sign({ app: 'flame' }, 'wrong-secret'),
    jwt.sign({ app: 'flame' }, process.env.SECRET, { expiresIn: -1 }),
    jwt.sign({ app: 'flame' }, process.env.SECRET, { algorithm: 'HS512' }),
    jwt.sign({ app: 'flame' }, null, { algorithm: 'none' }),
  ];
  for (const token of tokens) {
    const request = { header: () => `Bearer ${token}` };
    auth(request, {}, () => {});
    assert.equal(request.isAuthenticated, false);
    const result = await invoke(validate, { token });
    assert.equal(result.error.statusCode, 401);
    assert.equal(result.body, undefined);
  }
});
