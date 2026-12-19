import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
const src = readFileSync(new URL('../../esm/modules/50-companion-combat.mjs', import.meta.url), 'utf8');
test('companion sync reads rideContext once', () => {
  const fn = src.slice(src.indexOf('function sync(withStatus'), src.indexOf('function configure(config'));
  assert.equal((fn.match(/prop\(role,'rideContext'\)/g) || []).length, 1);
});
