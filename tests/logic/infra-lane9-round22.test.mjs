/* Làn 9 vòng 22: bot-manager status() cache 250ms cho monitor poll.
 *   node --test tests/logic/infra-lane9-round22.test.mjs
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

test('bot manager status caches 250ms then refreshes', async () => {
  delete globalThis.KVPV_BOT_MANAGER;
  const mod = await load('00-bot-manager.mjs', '?lane9r22=1');
  mod.initialize();
  const bm = globalThis.KVPV_BOT_MANAGER;
  const first = bm.status();
  now += 100;
  assert.equal(bm.status(), first, 'same snapshot inside 250ms');
  now += 200;
  const fresh = bm.status();
  assert.notEqual(fresh, first, 'fresh snapshot after TTL');
  assert.ok(fresh.tiers && fresh.leases !== undefined && fresh.health !== undefined);
});
