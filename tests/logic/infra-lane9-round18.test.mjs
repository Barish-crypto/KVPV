/* Làn 9 vòng 18: boss-session append hết shift() O(n) mỗi sample ở cap;
 * thứ tự + dropped count giữ nguyên.
 *   node --test tests/logic/infra-lane9-round18.test.mjs
 */
import test, { after } from 'node:test';
import assert from 'node:assert/strict';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const ROOT = path.resolve(fileURLToPath(new URL('../..', import.meta.url)));
const load = (f, q) => import(pathToFileURL(path.join(ROOT, 'esm/modules', f)).href + q);
globalThis.window = globalThis;
const realNow = Date.now;
let now = realNow();
Date.now = () => now;
after(() => { Date.now = realNow; });

test('boss log keeps order and dropped count past sample cap', async () => {
  const mod = await load('00-boss-session.mjs', '?lane9r18=1');
  mod.initialize();
  const log = globalThis.KVPV_BOSS_LOG;
  log.start();
  const total = 9000;
  for (let i = 0; i < total; i++) {
    now += 500;
    log._record('sample', { bossId: 1, phase: 'FIGHT', hp: 100, hpMax: 100, tickMs: i });
  }
  const st = log.status();
  assert.ok(st.samples <= 7200, `bounded: ${st.samples}`);
  assert.equal(st.samples + st.droppedSamples, total, 'every sample accounted');
  const rep = log.report();
  assert.equal(rep.samples.length, st.samples);
  assert.equal(rep.samples.at(-1).tickMs, total - 1, 'newest retained');
  assert.equal(rep.samples[0].tickMs, total - st.samples, 'oldest retained in order');
  log.stop();
});
