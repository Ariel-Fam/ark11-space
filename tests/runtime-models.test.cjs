const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { validateModel, checkRuntimeModels } = require('../scripts/check-runtime-models.cjs');

test('all browser-ready models contain binary GLB data', () => {
  assert.ok(checkRuntimeModels() > 0);
});

test('deployment validation rejects LFS pointers and truncated models', (t) => {
  const directory = fs.mkdtempSync(path.join(os.tmpdir(), 'runtime-models-'));
  t.after(() => fs.rmSync(directory, { recursive: true, force: true }));
  const file = path.join(directory, 'ship.glb');
  fs.writeFileSync(file, 'version https://git-lfs.github.com/spec/v1\noid sha256:abc\nsize 100\n');
  assert.throws(() => validateModel(file), /Git LFS pointer/);
  const model = fs.readFileSync(path.join(__dirname, '..', 'public/models/web/spaceship-flight.glb'));
  fs.writeFileSync(file, model.subarray(0, 100));
  assert.throws(() => validateModel(file), /invalid or truncated/);
});
