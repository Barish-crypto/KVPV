import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
const src = readFileSync(new URL('../../esm/modules/08-range-evidence.mjs', import.meta.url), 'utf8');
// Baseline: transient empty live actor (relogin/scene switch) must pause
// and self-resume, not stop() the always-on cast owner forever.
test('08 tick pauses waiting_actor instead of stop on actor mismatch', () => {
  assert.doesNotMatch(src, /stop\('actor changed'\)/);
  assert.match(src, /ST\.lastReason='waiting_actor';ST\.lastTickAt=Date\.now\(\);return;/);
});
// Init race returned with no API and no retry.
test('08 initialize retries when actor/component keys not ready', () => {
  assert.match(src, /__KVPV_08_INIT_RETRY=W\.setTimeout\(\(\)=>\{W\.__KVPV_08_INIT_RETRY=null;initialize\(\);\},1000\)/);
});
// start() threw on empty live actor; only a different actor is wrong.
test('08 start allows empty live actor, rejects different actor', () => {
  assert.match(src, /if\(liveActor!==''&&liveActor!==actorId\)throw Error\('wrong actor'\);/);
});
