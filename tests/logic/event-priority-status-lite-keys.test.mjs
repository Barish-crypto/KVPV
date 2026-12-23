/* 62 statusLite lacked manualPriorityKeys.
 *   node --test tests/logic/event-priority-status-lite-keys.test.mjs
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
const src = readFileSync(new URL('../../esm/modules/62-event-priority.mjs', import.meta.url), 'utf8');
test('statusLite manualPriorityKeys', () => {
  assert.match(src, /pausedAuto:[^}]*\}:null,manualPriorityKeys:Object\.keys\(C\.manualPriorityKeys/);
});
