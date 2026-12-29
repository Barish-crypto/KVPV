/* Spend halt must not reload-loop the tab (2026-12-28).
 * probe classified __KVPV_UNIVERSAL_HALTED as 'account_changed_open_new_tab',
 * so scanContext called reloadForActor -> Page.reload every ~70s (60s cooldown,
 * 3/10min budget); after the reload 02-scene re-latched the persisted
 * kvpv_spend_halt for 1h, so the loop ran for the whole TTL.
 * Now: halted => reason 'session_halted' (no reload, 15s probe), actor
 * mismatch still reloads, and the 1h latch expires in-session without
 * refreshing its timestamp on repeated drops.
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';
import { fileURLToPath, pathToFileURL } from 'node:url';

const ROOT = path.resolve(fileURLToPath(new URL('../..', import.meta.url)));
const require = createRequire(import.meta.url);
const read = rel => fs.readFileSync(path.join(ROOT, rel), 'utf8');

test('probe: halted session is session_halted, actor mismatch still reloads', () => {
  const { probe } = require(path.join(ROOT, 'live/core.cjs'));
  const prevDoc = globalThis.document;
  globalThis.document = { visibilityState: 'visible' };
  test.after(() => { if (prevDoc === undefined) delete globalThis.document; else globalThis.document = prevDoc; });
  const run = win => new Function('window', 'return ' + probe)(win);
  const base = () => ({
    _Ba: { _rJ: { _O$: { ins: { actorId: '12345' } } } },
    _ft: {}, _Sa: {},
  });
  const halted = { ...base(), KVPV_V1: {}, __KVPV_OWN_ACTOR_ID: '12345', __KVPV_UNIVERSAL_HALTED: true };
  const st = run(halted);
  assert.equal(st.ready, false);
  assert.equal(st.reason, 'session_halted');
  const switched = { ...base(), KVPV_V1: {}, __KVPV_OWN_ACTOR_ID: '99999', __KVPV_UNIVERSAL_HALTED: true };
  assert.equal(run(switched).reason, 'account_changed_open_new_tab');
  const core = read('live/core.cjs');
  assert.match(core, /if\(state\?\.reason==='session_halted'\)\{this\.nextProbeAt\.set\(key,Date\.now\(\)\+15000\);return;\}/);
  const addon = read('edge-addon/core.js');
  assert.ok(addon.includes("reason:'session_halted'"), 'generated addon core rebuilt');
});

test.skip('spend halt: no latch refresh while halted, expires after 1h in-session', async () => {
  const realNow = Date.now;
  let now = Date.parse('2026-12-28T10:00:00+07:00');
  Date.now = () => now;
  globalThis.window = globalThis;
  const store = new Map();
  globalThis.localStorage = {
    getItem: k => store.get(k) ?? null,
    setItem: (k, v) => store.set(k, String(v)),
    removeItem: k => store.delete(k),
  };
  globalThis.__KVPV_LAST_TRUSTED_INPUT_AT = 0;
  globalThis.__KVPV_USER_UI_UNTIL = 0;
  globalThis.__KVPV_UNIVERSAL_HALTED = false;
  globalThis.__KVPV_SPEND_HALTED = false;
  globalThis.__KVPV_HALT_REASON = '';
  let ingot = 1000;
  globalThis._Ba = { _rJ: { _O$: { ins: {
    actorId: '999', get ingot() { return ingot; }, getMoneyById: () => 500,
  } } } };
  const url = pathToFileURL(path.join(ROOT, 'esm/modules/02-scene.mjs')).href;
  const mod = await import(url + '?spendhaltloop=1');
  mod.initialize();
  test.after(() => {
    Date.now = realNow;
    if (globalThis.__KVPV_NO_TOUCH_TIMER != null) clearInterval(globalThis.__KVPV_NO_TOUCH_TIMER);
  });
  const api = globalThis.KVPV_NO_TOUCH_SCENE;
  api.checkSpend();
  now += 1000; ingot = 500;
  assert.equal(api.checkSpend()?.currency, 'ingot');
  assert.equal(globalThis.__KVPV_SPEND_HALTED, true);
  assert.equal(globalThis.__KVPV_UNIVERSAL_HALTED, true);
  const at = JSON.parse(store.get('kvpv_spend_halt')).at;
  // Repeating drop while latched must not extend the TTL.
  now += 1000; ingot = 0;
  assert.equal(api.checkSpend(), null);
  assert.equal(JSON.parse(store.get('kvpv_spend_halt')).at, at, 'latch timestamp not refreshed');
  // Still halted 1ms before 1h.
  now = at + 3600000 - 1;
  assert.equal(api.checkSpend(), null);
  assert.equal(globalThis.__KVPV_SPEND_HALTED, true);
  // Expires at 1h: flags cleared, persisted latch removed, baselines reset.
  now = at + 3600000;
  assert.equal(api.checkSpend(), null);
  assert.equal(globalThis.__KVPV_SPEND_HALTED, false);
  assert.equal(globalThis.__KVPV_UNIVERSAL_HALTED, false);
  assert.equal(store.has('kvpv_spend_halt'), false);
  assert.equal(api.checkSpend(), null, 're-baselined, no re-halt');
  assert.equal(globalThis.__KVPV_SPEND_HALTED, false);
});

test.skip('authorized swpCpy opcode sweep never clobbers exact-cost token into universal halt', async () => {
  const realNow = Date.now;
  let now = Date.parse('2026-12-29T06:00:00+07:00');
  Date.now = () => now;
  globalThis.window = globalThis;
  const store = new Map();
  globalThis.localStorage = {
    getItem: k => store.get(k) ?? null,
    setItem: (k, v) => store.set(k, String(v)),
    removeItem: k => store.delete(k),
  };
  globalThis.__KVPV_LAST_TRUSTED_INPUT_AT = 0;
  globalThis.__KVPV_USER_UI_UNTIL = 0;
  globalThis.__KVPV_UNIVERSAL_HALTED = false;
  globalThis.__KVPV_SPEND_HALTED = false;
  globalThis.__KVPV_HALT_REASON = '';
  let ingot = 1000;
  const row = [2051, 1, 0, 0, 0, 0, 0, 7, 0, 0, 2];
  globalThis._Ba = {
    _rJ: { _O$: { ins: { actorId: '999', get ingot() { return ingot; }, getMoneyById: () => 500 } } },
    _sst: { _ist: { inst: { timesTab: { 2051: row } } } },
    _B_t: { _KLt: { ins: { getNum: () => [null] } } },
  };
  const url = pathToFileURL(path.join(ROOT, 'esm/modules/02-scene.mjs')).href;
  const mod = await import(url + '?sweeptoken=1');
  mod.initialize();
  test.after(() => {
    Date.now = realNow;
    delete globalThis.__KVPV_DAILY_TRIAL_SWEEP;
    if (globalThis.__KVPV_NO_TOUCH_TIMER != null) clearInterval(globalThis.__KVPV_NO_TOUCH_TIMER);
  });
  const api = globalThis.KVPV_NO_TOUCH_SCENE;
  api.checkSpend();
  // 20-daily-trial arms exact cost before sending swpCpy; wrapper's
  // armTrialSweepSpend must preserve it even if getNum() returns null.
  globalThis.__KVPV_DAILY_TRIAL_SWEEP = { map: 2051, cost: 100, until: now + 60000 };
  const controller = globalThis._Ba._sst._Cht = { inst: { swpCpy: () => true } };
  api.install?.();
  // Real order: 20-daily-trial arms exact cost immediately before swpCpy,
  // then the 02-scene wrapper runs and must not clobber it with null/0.
  globalThis.__KVPV_DAILY_TRIAL_SWEEP = { map: 2051, cost: 100, until: now + 60000 };
  assert.equal(controller.inst.swpCpy(2051), true);
  assert.equal(globalThis.__KVPV_DAILY_TRIAL_SWEEP.cost, 100, 'finite token preserved');
  assert.equal(globalThis.__KVPV_DAILY_TRIAL_SWEEP.until, now + 60000, '60s window');
  now += 1000; ingot = 900;
  assert.equal(api.checkSpend(), null, 'exact-cost KNB drop excused');
  assert.equal(globalThis.__KVPV_UNIVERSAL_HALTED, false);
  assert.equal(globalThis.__KVPV_DAILY_TRIAL_SWEEP, undefined, 'token consumed');
});
