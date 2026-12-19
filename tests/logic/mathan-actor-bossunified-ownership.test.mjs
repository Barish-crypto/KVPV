import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
const mathan = readFileSync(new URL('../../esm/modules/09-tq-ma-than.mjs', import.meta.url), 'utf8');
const unified = readFileSync(new URL('../../esm/modules/09-boss-unified.mjs', import.meta.url), 'utf8');
// scope() accepted any non-empty live actor: relogin to another character
// could fire Transforming() on a character that is not ours.
test('ma-than scope requires own actor (init race exempt)', () => {
  assert.match(mathan, /live !== '' && \(actor === '' \|\| live === actor\)/);
});
// KVPV_MODE.start() failStart() returns an error status instead of
// throwing; unified claimed ownership anyway and stop() later killed a
// mode it never started.
test('boss-unified only owns a native mode that actually started', () => {
  assert.match(unified, /if\(after!==modes\[mode\]\)throw Error\('Native combat mode did not start/);
  assert.match(unified, /S\.modeOwned=before!==modes\[mode\];/);
  assert.doesNotMatch(unified, /__getKVPV2\(\)\.start\(modes\[mode\]\);\s*\n\s*S\.modeOwned=true;/);
});
