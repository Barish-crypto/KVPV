import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
const src = readFileSync(new URL('../../esm/modules/09-modes.mjs', import.meta.url), 'utf8');
// Transient empty actor must pause syncMap, not stop() scopedMode+timer.
test('syncMap pauses on transient empty actor', () => {
  assert.match(src, /if\(actorNow\(\)===''&&W\.__KVPV_UNIVERSAL_HALTED!==true\)\{S\.reason='waiting_actor';return;\}/);
  assert.match(src, /stop\('Actor\/session changed'\);return;/);
});
