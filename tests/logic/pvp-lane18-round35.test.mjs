/* Lane 18 PvP round 35: tick perf audit — idle poll floors in PvP
 * scope: 71-basic 100ms outside scene (16ms only inside), 74 30s idle
 * / 250ms in window, others 1s/5s timers. No module busy-polls idle.
 *   node --test tests/logic/pvp-lane18-round35.test.mjs
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(fileURLToPath(new URL('../..', import.meta.url)));
const read = f => fs.readFileSync(path.join(ROOT, 'esm/modules', f), 'utf8');
test('idle poll floors hold across PvP scope', () => {
  assert.match(read('71-kiem-khieu-basic.mjs'), /scheduleTick\(100\)/,
    '71-basic idles at 100ms outside scene 84');
  assert.match(read('74-tien-ton-native-auto.mjs'), /idlePollMs:30000/);
  for (const f of ['15-honor-targets.mjs', '30-tienvi-goals.mjs',
    '65-marry-arena.mjs', '71-kiem-khieu.mjs',
    '87-crossserver-achievements.mjs']) {
    assert.doesNotMatch(read(f), /setInterval\((?:tick|sync),\s*(?:[1-9]\d?|1\d\d)\b/,
      f + ' no sub-200ms interval');
  }
});
