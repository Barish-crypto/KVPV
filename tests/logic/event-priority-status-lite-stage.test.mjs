/* 62 statusLite lacked nativeStageAuto.
 *   node --test tests/logic/event-priority-status-lite-stage.test.mjs
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
const src = readFileSync(new URL('../../esm/modules/62-event-priority.mjs', import.meta.url), 'utf8');
test('statusLite nativeStageAuto', () => {
  assert.match(src, /timerActive:S\.timer!=null,nativeStageAuto:model\(\)\?\.auto===true[,}]/);
});
