const assert = require('node:assert/strict');
const { test } = require('node:test');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');

const readConfigFile = require('../utils/readConfigFile');
const writeJsonAtomic = require('../utils/writeJsonAtomic');
const defaults = require('../utils/init/initialConfig.json');

const tmpFile = () =>
  path.join(fs.mkdtempSync(path.join(os.tmpdir(), 'flame-')), 'config.json');

test('empty config file is reset to defaults', async () => {
  const file = tmpFile();
  fs.writeFileSync(file, '');

  assert.deepEqual(await readConfigFile(file), defaults);
  assert.deepEqual(JSON.parse(fs.readFileSync(file, 'utf-8')), defaults);
});

test('missing config file is created with defaults', async () => {
  const file = tmpFile();

  assert.deepEqual(await readConfigFile(file), defaults);
  assert.ok(fs.existsSync(file));
});

test('corrupt config is backed up and reset', async () => {
  const file = tmpFile();
  fs.writeFileSync(file, '{"broken":');

  assert.deepEqual(await readConfigFile(file), defaults);
  const backups = fs
    .readdirSync(path.dirname(file))
    .filter((f) => f.includes('.corrupt-'));
  assert.equal(backups.length, 1);
});

test('valid config is returned untouched', async () => {
  const file = tmpFile();
  fs.writeFileSync(file, '{"a":1}');

  assert.deepEqual(await readConfigFile(file), { a: 1 });
});

test('atomic write replaces the file and leaves no temp file', async () => {
  const file = tmpFile();
  fs.writeFileSync(file, '{"old":true}');

  await writeJsonAtomic(file, { new: true });

  assert.deepEqual(JSON.parse(fs.readFileSync(file, 'utf-8')), { new: true });
  assert.equal(fs.existsSync(`${file}.tmp`), false);
});
