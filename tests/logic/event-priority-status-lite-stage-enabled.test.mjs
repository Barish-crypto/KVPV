/* 62 statusLite lacked stageEnabled.
 *   node --test tests/logic/event-priority-status-lite-stage-enabled.test.mjs
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
const src = readFileSync(new URL('../../esm/modules/62-event-priority.mjs', import.meta.url), 'utf8');
test('statusLite stageEnabled', () => {
  assert.match(src, /clockSkewMs:serverMs\(\)-Date\.now\(\),stageEnabled:/);
});
