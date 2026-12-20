/* Làn 9 vòng 6 (đào client): dialog reconnect panel 676 + stage-click handler
 * native còn armed sau khi bot tự reconnect; cooldown reconnect phải giãn
 * dần thay vì đập 60s mãi khi server chết.
 *   node --test tests/logic/infra-lane9-round6.test.mjs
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
after(() => { Date.now = realNow; delete globalThis._v; delete globalThis._j; delete globalThis._ft; });

delete globalThis.KVPV_BOT_MANAGER;
const bmMod = await load('00-bot-manager.mjs', '?lane9r6=1');
bmMod.initialize();
const bm = globalThis.KVPV_BOT_MANAGER;

test('net watch: reopen closes native reconnect dialog 676', () => {
  let reconnects = 0;
  const closed = [];
  globalThis._j = { ins: { isOpened: id => id === 676, close: id => closed.push(id) } };
  globalThis._v = { ins: { readyState: 1, reconnect() { reconnects++; this.readyState = 0; } } };
  bm.healthSweep(now);
  globalThis._v.ins.readyState = 3;
  now += 10000; bm.healthSweep(now);
  now += 25000; bm.healthSweep(now);
  assert.equal(reconnects, 1);
  assert.deepEqual(closed, [], 'dialog stays while socket still down');
  globalThis._v.ins.readyState = 1;
  now += 5000; bm.healthSweep(now);
  assert.deepEqual(closed, [676], 'socket open again: dialog closed, no armed second reconnect');
});

test('net watch: reconnect cooldown backs off while server stays down', () => {
  bm.stop();
  let reconnects = 0;
  globalThis._v = { ins: { readyState: 1, reconnect() { reconnects++; this.readyState = 3; } } };
  now += 5000; bm.healthSweep(now);
  globalThis._v.ins.readyState = 3;
  now += 10000; bm.healthSweep(now);
  now += 25000; bm.healthSweep(now);
  assert.equal(reconnects, 1, 'first reconnect after 20s closed');
  now += 61000; bm.healthSweep(now);
  assert.equal(reconnects, 2, 'second attempt after 60s cooldown');
  now += 61000; bm.healthSweep(now);
  assert.equal(reconnects, 2, 'third attempt waits 120s backoff, not 60s hammering');
  now += 61000; bm.healthSweep(now);
  assert.equal(reconnects, 3, 'third attempt after 120s');
});
