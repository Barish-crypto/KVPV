/* Lane 18 PvP round 41: Arena quickMode is a user toggle
 * (quickBtn -> setQuickFight(selected)); no PvP module touches it,
 * and lane 18 must not force-enable it over user preference.
 * 04-engine was deleted; the remaining PvP modules keep the invariant
 * and no module anywhere may call setQuickFight.
 *   node --test tests/logic/pvp-lane18-round41.test.mjs
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(fileURLToPath(new URL('../..', import.meta.url)));
const read = f => fs.readFileSync(path.join(ROOT, 'esm/modules', f), 'utf8');
const pin04Gone = () => {
  assert.equal(fs.existsSync(path.join(ROOT, 'esm/modules/04-engine.mjs')), false,
    '04-engine.mjs is absent');
  assert.ok(!fs.readFileSync(path.join(ROOT, 'esm/manifest.json'), 'utf8')
    .includes('04-engine'), '04-engine is not in esm/manifest.json');
};

test('no PvP module toggles Arena quick fight', () => {
  pin04Gone();
  for (const f of ['38-reborn-executors.mjs',
    '65-marry-arena.mjs', '71-kiem-khieu.mjs',
    '74-tien-ton-native-auto.mjs', '86-tien-duyen-dai-chien.mjs',
    '87-crossserver-achievements.mjs', '15-honor-targets.mjs']) {
    assert.doesNotMatch(read(f), /setQuickFight\(/, f + ' leaves user toggle alone');
  }
  for (const f of fs.readdirSync(path.join(ROOT, 'esm/modules')).filter(n => n.endsWith('.mjs')))
    assert.doesNotMatch(read(f), /setQuickFight\(/, f + ' leaves user toggle alone');
});
