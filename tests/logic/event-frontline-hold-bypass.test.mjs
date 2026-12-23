/* Boss Chiến Tuyến entry owner red-dot 110: blessingContext() required
 * no 62 hold at all, so the tientuyen reservation itself blocked entry
 * for the whole window (lease removal in round 137 was only half).
 * Frontline must allow its own hold; other handlers keep the gate.
 *   node --test tests/logic/event-frontline-hold-bypass.test.mjs
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
const src = readFileSync(new URL('../../esm/modules/01-red-dot-module.mjs', import.meta.url), 'utf8');
test('frontline allows its own tientuyen hold', () => {
  assert.match(src, /blessingContext\('tientuyen'\)/);
  assert.match(src, /function blessingContext\(allowHoldKey\)/);
});
