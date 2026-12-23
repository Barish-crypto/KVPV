/* sa_thanh/ho_tong probe only executable when enter/claim/start ready;
 * upcoming delegated work read executable:false for planner reserve.
 *   node --test tests/logic/event-sa-ho-upcoming-executable.test.mjs
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
const src = readFileSync(new URL('../../esm/modules/05-event-manager.mjs', import.meta.url), 'utf8');
test('sa/ho delegated upcoming', () => {
  assert.match(src, /executable:!!\(claim\|\|\(start&&isIdle\(\)\)\|\|!e\.active\)/);
  assert.match(src, /executable:enter\|\|!e\.active/);
});
