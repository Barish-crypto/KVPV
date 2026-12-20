/* Lane 18 PvP round 38: status shape — every PvP scope module
 * exposes status with reason + enabled for the monitor, so a stuck
 * module is always diagnosable from the panel (no silent idle).
 *   node --test tests/logic/pvp-lane18-round38.test.mjs
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(fileURLToPath(new URL('../..', import.meta.url)));
test('8/8 PvP modules expose reason+enabled status', () => {
  for (const f of ['15-honor-targets.mjs', '30-tienvi-goals.mjs',
    '65-marry-arena.mjs', '71-kiem-khieu.mjs', '71-kiem-khieu-basic.mjs',
    '74-tien-ton-native-auto.mjs', '86-tien-duyen-dai-chien.mjs',
    '87-crossserver-achievements.mjs']) {
    const s = fs.readFileSync(path.join(ROOT, 'esm/modules', f), 'utf8');
    assert.match(s, /status/, f + ' has status');
    assert.match(s, /reason/, f + ' reports reason');
    assert.match(s, /enabled/, f + ' reports enabled');
  }
});
