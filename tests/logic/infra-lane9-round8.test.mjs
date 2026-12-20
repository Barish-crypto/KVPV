/* Làn 9 vòng 8: thiếu WASM core không được giết module/status/tick —
 * account-policy, boss-recovery, preflight fail-soft bằng JS fallback.
 *   node --test tests/logic/infra-lane9-round8.test.mjs
 */
import test, { after } from 'node:test';
import assert from 'node:assert/strict';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const ROOT = path.resolve(fileURLToPath(new URL('../..', import.meta.url)));
const load = (f, q) => import(pathToFileURL(path.join(ROOT, 'esm/modules', f)).href + q);
globalThis.window = globalThis;
delete globalThis.__KVPV_RUST_CORE;
globalThis.document = { hidden: false, hasFocus: () => true };
after(() => { delete globalThis.document; });

test('account policy pollingGap/status survive missing WASM', async () => {
  const mod = await load('00-account-policy.mjs', '?lane9r8=1');
  mod.initialize();
  assert.equal(globalThis.KVPV_ACCOUNT_POLICY.pollingGap(), 0);
  globalThis.document.hidden = true;
  assert.equal(globalThis.KVPV_ACCOUNT_POLICY.pollingGap(), 1);
  globalThis.document.hidden = false;
  globalThis.document.hasFocus = () => false;
  assert.equal(globalThis.KVPV_ACCOUNT_POLICY.pollingGap(), 1);
  const st = globalThis.KVPV_ACCOUNT_POLICY.status();
  assert.equal(st.pollingGapMs, 1);
  assert.equal(st.wasm, false);
  globalThis.document.hasFocus = () => true;
});

test('boss recovery geometry survives missing WASM and late WASM', async () => {
  const mod = await load('00-boss-recovery.mjs', '?lane9r8=1');
  mod.initialize();
  assert.deepEqual(globalThis.KVPV_BOSS_RECOVERY.geometry(undefined),
    { range: 350, known: false, ring: 360 });
  assert.deepEqual(globalThis.KVPV_BOSS_RECOVERY.geometry(500),
    { range: 500, known: true, ring: 580 });
  globalThis.__KVPV_RUST_CORE = {
    bossRecoveryRange: (v, fb) => Number.isFinite(v) && v > 0 ? v : fb,
    bossRecoveryRangeKnown: v => Number.isFinite(v) && v > 0 ? 1 : 0,
    bossRecoveryRing: (v, fb, margin, min) => Math.max(min, (Number.isFinite(v) && v > 0 ? v : fb) + margin),
  };
  assert.equal(globalThis.KVPV_BOSS_RECOVERY.geometry(500).ring, 580, 'late-loaded WASM picked up');
  delete globalThis.__KVPV_RUST_CORE;
});

test('preflight KVPV_CHECK survives missing WASM', async () => {
  const mod = await load('00-preflight.mjs', '?lane9r8=1');
  mod.initialize();
  const out = globalThis.KVPV_CHECK();
  assert.equal(typeof out.ready, 'boolean');
  assert.ok(Array.isArray(out.checks));
  assert.equal(out.wasm, false);
});
