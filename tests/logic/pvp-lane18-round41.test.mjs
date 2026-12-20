/* Lane 18 PvP round 41: Arena quickMode is a user toggle
 * (quickBtn -> setQuickFight(selected)); no PvP module touches it,
 * and lane 18 must not force-enable it over user preference.
 *   node --test tests/logic/pvp-lane18-round41.test.mjs
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(fileURLToPath(new URL('../..', import.meta.url)));
test('no PvP module toggles Arena quick fight', () => {
  for (const f of ['04-engine.mjs', '38-reborn-executors.mjs',
    '65-marry-arena.mjs', '71-kiem-khieu.mjs',
    '74-tien-ton-native-auto.mjs', '86-tien-duyen-dai-chien.mjs',
    '87-crossserver-achievements.mjs', '15-honor-targets.mjs']) {
    const s = fs.readFileSync(path.join(ROOT, 'esm/modules', f), 'utf8');
    assert.doesNotMatch(s, /setQuickFight\(/, f + ' leaves user toggle alone');
  }
});
