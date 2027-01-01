/* Lane 20 safety round 39 (2026-12-20): dragon excuse exact.
 * Any ingot drop <=200 during dragon race was excused; cheer
 * costs exactly 200. Smaller drops now halt. Warehouse senders:
 * none. disconnectAuto audited sound.
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const ROOT = path.resolve(fileURLToPath(new URL('../..', import.meta.url)));

test('dragon excuse only exact 200 drop', () => {
  const s = fs.readFileSync(path.join(ROOT, 'esm/modules/02-scene.mjs'), 'utf8');
  assert.match(s, /if\(key==='ingot'&&drop===200\)\{/);
});

/* Restored excuse scope: exact 200 ingot, alt/clone racing only,
 * existing 2000/day cap; everything else falls through to the
 * spend latch that follows the excuse in checkSpendWatchdog.
 * The watchdog itself is currently disabled by an early return
 * (guards removed; pinned by spend-halt-no-reload-loop and
 * safety-lane20-round6/17/21/29), so the latch path is verified
 * structurally here, not behaviourally: re-enabling the watchdog
 * is a separate policy decision this restore does not make. */
test('dragon excuse capped, clone-racing only, latch remains after it', () => {
  const s = fs.readFileSync(path.join(ROOT, 'esm/modules/02-scene.mjs'), 'utf8');
  const body = s.slice(s.indexOf('function checkSpendWatchdog()'));
  assert.match(body, /boat\?\.phase==='racing'/, 'racing only');
  assert.match(body, /boat\?\.role==='clone'/, 'alt/clone only, main/solo never excused');
  assert.match(body, /!\(spendState\.cheerAllowed\+drop>2000\)/,
    'cap is the existing 2000/day, not widened');
  assert.match(body, /dragon=true;spendState\.cheerAllowed\+=drop;/,
    'excused cheer is charged against the cap');
  assert.doesNotMatch(body, /drop<=200|drop<200/,
    'smaller/strange drops are not excused (round 39 exactness)');
  const excuseAt = body.indexOf('cheerAllowed+drop>2000');
  const latchAt = body.indexOf("W.__KVPV_SPEND_HALTED=true;W.__KVPV_HALT_REASON='spend_decrease_'+key;");
  assert.ok(excuseAt >= 0 && latchAt > excuseAt,
    'unexplained/out-of-cap drops still reach the latch after the excuse');
  assert.match(body, /W\.__KVPV_UNIVERSAL_HALTED=true;/, 'latch halts all automation');
  // Current runtime state, documented so the restore is not read
  // as re-enabling the watchdog:
  assert.match(body, /return \{ok:true,disabled:true\};/,
    'watchdog still disabled by early return; excuse is latent');
});

test('dragon excuse restore does not re-enable the disabled watchdog', async () => {
  globalThis.window = globalThis;
  globalThis.__KVPV_LAST_TRUSTED_INPUT_AT = 0;
  globalThis.__KVPV_USER_UI_UNTIL = 0;
  globalThis.__KVPV_UNIVERSAL_HALTED = false;
  globalThis.__KVPV_SPEND_HALTED = false;
  const user = { actorId: 'dragon39', ingot: 10000, getMoneyById: () => user.ingot };
  globalThis._Ba = { _rJ: { _O$: { ins: user } },
    _itt: { _ntt: { instance: { curXjNum: 500 } } } };
  globalThis.KVPV_DRAGON_BOAT_AUTO = {
    status: () => ({ phase: 'racing', role: 'clone' }) };
  const mod = await import(pathToFileURL(
    path.join(ROOT, 'esm/modules/02-scene.mjs')).href + '?round39=1');
  mod.initialize();
  test.after(() => {
    delete globalThis.KVPV_DRAGON_BOAT_AUTO;
    if (globalThis.__KVPV_NO_TOUCH_TIMER != null)
      clearInterval(globalThis.__KVPV_NO_TOUCH_TIMER);
  });
  const api = globalThis.KVPV_NO_TOUCH_SCENE;
  // Exact cheer drop and a large strange drop alike: no latch
  // while the guard is disabled (see structural test above).
  user.ingot = 9800;
  assert.deepEqual(api.checkSpend(), { ok: true, disabled: true });
  user.ingot = 1000;
  assert.deepEqual(api.checkSpend(), { ok: true, disabled: true });
  assert.equal(globalThis.__KVPV_SPEND_HALTED, false);
  assert.equal(globalThis.__KVPV_UNIVERSAL_HALTED, false);
});
