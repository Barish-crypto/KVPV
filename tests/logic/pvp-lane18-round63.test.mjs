/* Lane 18 PvP round 63: no PvP module writes stage.auto directly;
 * 65 goes through KVPV_STAGE_AUTO request/release (priority 80,
 * ttl 180s) per single-writer rule.
 *   node --test tests/logic/pvp-lane18-round63.test.mjs
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(fileURLToPath(new URL('../..', import.meta.url)));
test('stage.auto single-writer respected', () => {
  for (const f of ['15-honor-targets.mjs', '30-tienvi-goals.mjs',
    '65-marry-arena.mjs', '71-kiem-khieu.mjs', '71-kiem-khieu-basic.mjs',
    '74-tien-ton-native-auto.mjs', '86-tien-duyen-dai-chien.mjs',
    '87-crossserver-achievements.mjs']) {
    assert.doesNotMatch(
      fs.readFileSync(path.join(ROOT, 'esm/modules', f), 'utf8'),
      /stage\.auto\s*=[^=]/, f + ' no direct stage.auto write');
  }
  const s = fs.readFileSync(
    path.join(ROOT, 'esm/modules/65-marry-arena.mjs'), 'utf8');
  assert.match(s, /KVPV_STAGE_AUTO\?\.request/);
  assert.match(s, /priority:80,ttlMs:180000/);
});
