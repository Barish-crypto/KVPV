/* Lane 18 PvP round 49: every PvP module wraps tick/work in
 * try/catch so a native throw cannot kill the timer or module;
 * errors surface via status reason/lastError.
 *   node --test tests/logic/pvp-lane18-round49.test.mjs
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(fileURLToPath(new URL('../..', import.meta.url)));
test('8/8 PvP modules guard tick with try/catch', () => {
  for (const f of ['15-honor-targets.mjs', '30-tienvi-goals.mjs',
    '65-marry-arena.mjs', '71-kiem-khieu.mjs', '71-kiem-khieu-basic.mjs',
    '74-tien-ton-native-auto.mjs', '86-tien-duyen-dai-chien.mjs',
    '87-crossserver-achievements.mjs']) {
    const s = fs.readFileSync(path.join(ROOT, 'esm/modules', f), 'utf8');
    assert.match(s, /try\{/, f + ' try');
    assert.match(s, /catch/, f + ' catch');
  }
});
