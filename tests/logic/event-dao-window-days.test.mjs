/* daoWindow fallback still included Thursday (4) after schedule fix round 155.
 *   node --test tests/logic/event-dao-window-days.test.mjs
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
const src = readFileSync(new URL('../../esm/modules/03-daily-core.mjs', import.meta.url), 'utf8');
test('daoWindow fallback days Mon/Wed/Fri/Sun', () => {
  assert.match(src, /eventDays\?\.\('dao_nguyen'\);\s*const days=Array\.isArray\(custom\)\?custom:\[0,1,3,5\];/);
});
