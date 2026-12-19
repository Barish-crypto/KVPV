import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
const read = (f) => readFileSync(new URL('../../esm/modules/' + f, import.meta.url), 'utf8');
test('observer statusLite used by freeze-heal', () => {
  assert.match(read('00-skill-async-observer.mjs'), /statusLite:\(\)=>\(\{enabled:S\.enabled,castVerification/);
  assert.match(read('93-freeze-heal.mjs'), /SKILL_ASYNC_OBSERVER\?\.statusLite\?\.\(\)/);
});
test('adaptive lanes read observer companionLanes via lite', () => {
  assert.match(read('00-skill-async-observer.mjs'), /companionLanes:companionLaneStatus\(\)/);
  assert.match(read('50-companion-combat.mjs'), /SKILL_ASYNC_OBSERVER\?\.statusLite\?\.\(\)/);
});
