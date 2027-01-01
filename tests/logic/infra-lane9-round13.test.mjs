/* Làn 9 vòng 13: suiteStatus cache 1s — monitor poll không gọi lại
 * status() của 15 controller mỗi lần; force bỏ qua cache.
 *   node --test tests/logic/infra-lane9-round13.test.mjs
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

test('suiteStatus caches controller reads for 1s, force bypasses', async () => {
  let reads = 0;
  globalThis.KVPV_COMBAT_ENGINE = { status() { reads++; return { ok: true }; } };
  globalThis.KVPV_TH_FAR = { status() { reads++; return { ok: true }; } };
  const mod = await load('00-skill-async-observer.mjs', '?lane9r13=1');
  mod.initialize();
  const api = globalThis.KVPV_SKILL_ASYNC_OBSERVER;
  try {
  const first = api.suiteStatus();
  assert.equal(first.summary.controllerCount, 14);
  assert.equal(first.summary.availableCount, 2);
  const afterFirst = reads;
  assert.equal(afterFirst, 2);
  for (let i = 0; i < 20; i++) { now += 40; api.suiteStatus(); }
  assert.equal(reads, afterFirst, '20 polls inside 1s: zero extra controller reads');
  now += 300; api.suiteStatus();
  assert.ok(reads > afterFirst, 'cache expires after 1s');
  const beforeForce = reads;
  api.suiteStatus(true);
  assert.ok(reads > beforeForce, 'force bypasses cache');
  } finally {
    // Always stop: initialize() starts a real interval, and a failed
    // assertion before stop() used to hang the entire test suite.
    api.stop();
    globalThis.KVPV_COMBAT_VISUAL?.stop?.();
  }
});
