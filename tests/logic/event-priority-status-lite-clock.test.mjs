/* 62 statusLite lacked clockSkewMs.
 *   node --test tests/logic/event-priority-status-lite-clock.test.mjs
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
const src = readFileSync(new URL('../../esm/modules/62-event-priority.mjs', import.meta.url), 'utf8');
test('statusLite clockSkewMs', () => {
  assert.match(src, /nativeStageAuto:model\(\)\?\.auto===true,tqStayLatched,clockSkewMs:serverMs\(\)-Date\.now\(\),/);
});
