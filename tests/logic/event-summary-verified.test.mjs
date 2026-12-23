/* summary.verifiedNative counted only mode auto, status counts
 * auto+partial-auto; tien_ma/diet_tho_hao vanished from summary.
 *   node --test tests/logic/event-summary-verified.test.mjs
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
const src = readFileSync(new URL('../../esm/modules/05-event-manager.mjs', import.meta.url), 'utf8');
test('summary verified includes partial', () => {
  assert.match(src, /verifiedAuto:r\.rows\.filter\(x=>x\.mode==='auto'\|\|x\.mode==='partial-auto'\)\.length/);
});
