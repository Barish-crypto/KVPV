/* Lane 18 PvP round 48: every PvP timer goes through
 * KVPV_V1.timers first (governor-coalesced), window.setInterval
 * only as fallback — no ungoverned fast timers.
 *   node --test tests/logic/pvp-lane18-round48.test.mjs
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(fileURLToPath(new URL('../..', import.meta.url)));
test('PvP timers governor-first with window fallback only', () => {
  for (const f of ['15-honor-targets.mjs', '30-tienvi-goals.mjs',
    '65-marry-arena.mjs', '71-kiem-khieu.mjs', '71-kiem-khieu-basic.mjs',
    '87-crossserver-achievements.mjs']) {
    const s = fs.readFileSync(path.join(ROOT, 'esm/modules', f), 'utf8');
    assert.match(s, /timers\?\.setInterval\?\?W\.setInterval/, f);
    assert.doesNotMatch(s, /(?<!\?\?)W\.setInterval\(tick/,
      f + ' no direct window timer');
  }
});
