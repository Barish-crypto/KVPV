import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
const read = (f) => readFileSync(new URL('../../esm/modules/' + f, import.meta.url), 'utf8');
test('QUEST_PRIORITY statusLite used by farm/context', () => {
  assert.match(read('01-quest-priority.mjs'), /statusLite:\(\)=>\(\{enabled:S\.enabled,priority:hasPriority/);
  assert.match(read('12-basic-outside.mjs'), /QUEST_PRIORITY\?\.statusLite\?\.\(\)/);
});
test('QUEST_GOALS statusLite used by radar', () => {
  assert.match(read('29-quest-goals.mjs'), /statusLite:\(\)=>\(\{enabled:S\.enabled,reason:S\.reason/);
  assert.match(read('31-map-task-radar.mjs'), /statusLite\?\.\(\)/);
});
test('FOUR_SCANS statusLite used by radar', () => {
  assert.match(read('31-four-async-scans.mjs'), /statusLite:\(\)=>\(\{enabled,lanes:/);
});
test('EVENT_PRIORITY statusLite used by radar/80', () => {
  assert.match(read('62-event-priority.mjs'), /statusLite:\(\)=>\(\{enabled:C\.enabled,reason:S\.reason,hold:hold/);
  assert.match(read('80-diet-tho-hao-auto.mjs'), /EVENT_PRIORITY\?\.statusLite\?\.\(\)/);
});
