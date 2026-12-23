/* 62 statusLite lacked pausedAuto.
 *   node --test tests/logic/event-priority-status-lite-paused.test.mjs
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
const src = readFileSync(new URL('../../esm/modules/62-event-priority.mjs', import.meta.url), 'utf8');
test('statusLite pausedAuto', () => {
  assert.match(src, /stageEnabled:[^}]*,pausedAuto:S\.pausedAuto\?/);
});
