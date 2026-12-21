/* Làn 9 vòng 20: boss-session report clone bằng map-spread thay JSON
 * round-trip 7200 sample; bản copy độc lập với state nội bộ.
 *   node --test tests/logic/infra-lane9-round20.test.mjs
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const ROOT = path.resolve(fileURLToPath(new URL('../..', import.meta.url)));
const load = (f, q) => import(pathToFileURL(path.join(ROOT, 'esm/modules', f)).href + q);
globalThis.window = globalThis;

test('boss report copies are independent of internal state', async () => {
  const mod = await load('00-boss-session.mjs', '?lane9r20=1');
  mod.initialize();
  const log = globalThis.KVPV_BOSS_LOG;
  log.start();
  log._record('sample', { bossId: 7, phase: 'FIGHT', hp: 50, hpMax: 100,
    player: { x: 1, y: 2 }, boss: { x: 3, y: 4 } });
  const rep = log.report();
  assert.equal(rep.samples.length, 1);
  rep.samples[0].hp = -999;
  rep.samples[0].player.x = -999;
  rep.status.last.hp = -999;
  const rep2 = log.report();
  assert.equal(rep2.samples[0].hp, 50, 'internal sample untouched');
  assert.equal(rep2.samples[0].player.x, 1, 'nested player untouched');
  assert.equal(rep2.status.last.hp, 50);
  log.stop();
});
