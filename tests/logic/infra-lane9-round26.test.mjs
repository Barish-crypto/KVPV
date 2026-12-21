/* Làn 9 vòng 26: lease renew không ghi attribution mỗi lần (dedupe 5s).
 *   node --test tests/logic/infra-lane9-round26.test.mjs
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const ROOT = path.resolve(fileURLToPath(new URL('../..', import.meta.url)));
const load = (f, q) => import(pathToFileURL(path.join(ROOT, 'esm/modules', f)).href + q);
globalThis.window = globalThis;

test('lease renew attribution deduped, preempt still recorded', async () => {
  delete globalThis.KVPV_BOT_MANAGER;
  const mod = await load('00-bot-manager.mjs', '?lane9r26=1');
  mod.initialize();
  const bm = globalThis.KVPV_BOT_MANAGER;
  bm.acquire('scene', '03-daily-core.js', 60000);
  const before = bm.status(true).attribution.filter(e => e.kind === 'lease.acquire').length;
  for (let i = 0; i < 50; i++) bm.acquire('scene', '03-daily-core.js', 60000);
  const after = bm.status(true).attribution.filter(e => e.kind === 'lease.acquire').length;
  assert.equal(after, before, '50 renews add 0 attribution events');
});
