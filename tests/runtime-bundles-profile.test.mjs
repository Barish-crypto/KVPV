import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import test from 'node:test';

const require = createRequire(import.meta.url);
const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const { compileModuleRuntime, moduleCatalog } = require('../live/runtime-bundles.cjs');

test('standalone FULL starts all selectable modules while actor profiles remain external', () => {
  const { selectableOrder } = moduleCatalog(root);
  const full = compileModuleRuntime(root, null);
  const actorProfile = compileModuleRuntime(root, []);

  assert.ok(selectableOrder.includes('09-combat-engine.js'));
  assert.ok(full.code.includes('Built-in full profile rejected'));
  for (const file of selectableOrder) {
    assert.ok(full.code.includes(`${JSON.stringify(file)}: true`), `${file} should be enabled in FULL`);
  }
  assert.ok(!actorProfile.code.includes('Built-in full profile rejected'));
});
