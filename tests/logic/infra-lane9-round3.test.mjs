/* Làn 9 vòng 3: tự hồi phục mất kết nối — watch W._v.ins.readyState,
 * socket từng OPEN rồi CLOSED lâu thì tự reconnect native, không chờ dialog.
 *   node --test tests/logic/infra-lane9-round3.test.mjs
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
after(() => { Date.now = realNow; delete globalThis._v; });

delete globalThis.KVPV_BOT_MANAGER;
const bmMod = await load('00-bot-manager.mjs', '?lane9r3=1');
bmMod.initialize();
const bm = globalThis.KVPV_BOT_MANAGER;

test('net watch: closed socket after being open auto-reconnects with cooldown', () => {
  let reconnects = 0;
  globalThis._v = { ins: { readyState: 1, reconnect() { reconnects++; this.readyState = 0; } } };
  bm.healthSweep(now);
  assert.equal(bm.netStatus().seenOpen, true);
  globalThis._v.ins.readyState = 3;
  now += 10000;
  bm.healthSweep(now);
  assert.equal(reconnects, 0, 'brief close: native dialog/reconnect gets first chance');
  now += 25000;
  bm.healthSweep(now);
  assert.equal(reconnects, 1, 'closed >=20s observed: bot reconnects without a human');
  globalThis._v.ins.readyState = 3;
  now += 30000;
  bm.healthSweep(now);
  assert.equal(reconnects, 1, 'cooldown: no reconnect loop');
  now += 40000;
  bm.healthSweep(now);
  assert.equal(reconnects, 2, 'still closed after 60s cooldown: retry');
  globalThis._v.ins.readyState = 1;
  now += 5000;
  bm.healthSweep(now);
  assert.equal(bm.netStatus().attempts, 0, 'open again resets attempts');
});

test('net watch: never-open socket and halt/manual are left alone', () => {
  bm.stop();
  let reconnects = 0;
  globalThis._v = { ins: { readyState: 3, reconnect() { reconnects++; } } };
  bm.healthSweep(now);
  now += 120000;
  bm.healthSweep(now);
  assert.equal(reconnects, 0, 'login phase socket not touched');
  globalThis._v.ins.readyState = 1;
  now += 5000;
  bm.healthSweep(now);
  globalThis.__KVPV_UNIVERSAL_HALTED = true;
  globalThis._v.ins.readyState = 3;
  now += 120000;
  bm.healthSweep(now);
  assert.equal(reconnects, 0, 'universal halt wins');
  delete globalThis.__KVPV_UNIVERSAL_HALTED;
  globalThis.KVPV_ENTRY_POLICY = Object.freeze({ manual: true, idleDaily: false });
  now += 120000;
  bm.healthSweep(now);
  assert.equal(reconnects, 0, 'manual entry policy wins');
  delete globalThis.KVPV_ENTRY_POLICY;
});
