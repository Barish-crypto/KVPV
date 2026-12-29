/* Offline: red-dot P1 safety + ACK-chain smoothness (2026-12-14).
 * Smelt guard caps stage/star + protect list, fireworks matches never
 * auto-used, dragon-boat window yields, ACK confirmation dispatches the
 * next chain step on the 1s pending tick instead of the 10s tick.
 *   node --test tests/logic/red-dot-p1.test.mjs
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const ROOT = path.resolve(fileURLToPath(new URL('../..', import.meta.url)));
const ACTOR = '12345';
let now = Date.UTC(2026, 11, 14, 3, 0, 0); // 10:00 VN
Date.now = () => now;
const advance = ms => { now += ms; };
globalThis.window = globalThis;
globalThis.__KVPV_OWN_ACTOR_ID = ACTOR;
globalThis.__KVPV_UNIVERSAL_HALTED = false;
let timers = [], seq = 0;
globalThis.setInterval = (fn, ms) => { timers.push({ fn, ms }); return timers.length; };
globalThis.clearInterval = () => {};
globalThis.setTimeout = (fn, ms) => { timers.push({ fn, ms, timeout: true }); return timers.length; };
globalThis.clearTimeout = () => {};
globalThis.KVPV = { core: { scene: { status: () => ({ owner: null }) } } };
globalThis.KVPV_CONFIRM_POPUPS = { beforeTask: () => false };
globalThis.KVPV_EVENT_PRIORITY = { hold: () => false };
let eventHold = false;
globalThis.KVPV_DAILY = {
  config: {},
  quickState: () => ({ running: true, job: 'rảnh' }),
  redDotTick: () => eventHold ? { eventPriority: true, job: 'fixed' } : {},
  tuVuotCanRun: () => true, tuVuotProgressTick: () => {}, tuVuotIdle: () => true,
};
const baseBa = () => ({
  _rJ: { _O$: { ins: { actorId: ACTOR, isDead: false } } },
  _$a: { SceneUtil: { isCommonScene: true, curScene: 1 }, _yo: { ins: { isInMission: false } } },
  _Co: { _Mo: { ins: { auto: false } } },
});
const load = async name => {
  const mod = await import(pathToFileURL(path.join(ROOT, 'esm/modules', name)).href + '?v=' + (++seq));
  timers = [];
  mod.initialize();
  return timers;
};
// Item id encoding (client _et): stage=(id/1e5>>0)%100, star=(id/1e3>>0)%10-1
const itemId = (stage, star) => 500000000 + stage * 100000 + (star + 1) * 1000 + 7;

test('smelt guard: disabled keeps all rows, allowKNB false, fireworks check off', async () => {
  delete globalThis._et;
  globalThis.KVPV_DAILY.config = {};
  await load('00-spending-policy.mjs');
  const guard = globalThis.KVPV_SMELT_GUARD;
  assert.ok(guard, 'guard published');
  assert.equal(globalThis.KVPV_SPENDING_POLICY.allowKNB, false);
  const rows = [
    [itemId(9, 0), 1, 101],   // low gear
    [itemId(10, 1), 1, 102],  // at caps
    [itemId(14, 0), 1, 103],  // Bậc 14
    [itemId(5, 3), 1, 104],   // high star
    [itemId(5, 0), 1, 105],   // protected uid below
    [0, 1, 106],              // unreadable id
    [itemId(5, 0), 1, null],  // no uid
  ];
  globalThis.KVPV_DAILY.config = { smeltProtectedUids: [105] };
  assert.deepEqual([...guard.filter(rows)].map(r => r[2]), [101, 102, 103, 104, 105, 106, null],
    'guard disabled keeps every row');
  globalThis.KVPV_DAILY.config = { smeltProtectedItemIds: [itemId(9, 0)] };
  assert.deepEqual([...guard.filter(rows)].map(r => r[2]), [101, 102, 103, 104, 105, 106, null]);
  assert.ok(guard.config().protectedItemIds.has(String(itemId(9, 0))), 'protected id snapshot tracked');
  assert.equal(guard.isFireworksItem(1, 'Que Diêm Lễ Hội'), false);
  assert.equal(guard.isFireworksItem(1, 'Pháo Hoa'), false);
  assert.equal(guard.isFireworksItem(1, 'Đá Hồn'), false);
  globalThis.KVPV_DAILY.config = {};
});

test('quick-use: fireworks match popup never auto-used, normal item still used', async () => {
  await load('00-spending-policy.mjs');
  let used = 0;
  const popup = {
    parent: {}, destroyed: false, visible: true,
    useBtn: { visible: true, disabled: false, gray: false, label: 'Dùng' },
    getItem: () => [777, 251, 9001],
    _M_0: () => { used++; },
  };
  globalThis._Ba = { ...baseBa(),
    _aJ: { _hJ: { ins: { _Wr: popup, _Rst: () => {} } } },
    _Ic: { _aQ: { ins: { getItemByIdAndUid: () => [777, 251, 9001] } } } };
  globalThis._et = { getNameById: id => id === 777 ? 'Que Diêm' : 'Rương Đá Hồn' };
  delete globalThis.KVPV_QUICK_USE;
  await load('21-quick-use.mjs');
  const api = globalThis.KVPV_QUICK_USE;
  api.sync(); timers.filter(t => t.timeout).at(-1)?.fn();
  assert.equal(used, 0, 'match not used');
  assert.equal(api.status().reason, 'fireworks_match_reserved');
  popup.getItem = () => [778, 1, 9002];
  api.sync(); timers.filter(t => t.timeout).at(-1)?.fn();
  assert.equal(used, 1, 'normal quick-use still works');
  api.stop();
});

test('01: ACK chain dispatches next step on 1s pending tick; dragon boat yields', async () => {
  const reds = new Set([257, 8888]);
  const rp = { _Uu: new Map([[257, 1], [8888, 1]]), getRpKeyState: id => reds.has(id) };
  const checkin = { signState: 1, signNum: 1, dayNum: 10 };
  let sends = 0, chainSteps = 0;
  globalThis._Ba = { ...baseBa(), _Xo: { _Ko: { instance: rp } }, _BI: { _ugt: { ins: checkin } } };
  globalThis._v = { ins: { send: () => { sends++; } } };
  delete globalThis.KVPV_RED_DOT_MODULE;
  delete globalThis.KVPV_DRAGON_BOAT_AUTO;
  const started = await load('01-red-dot-module.mjs');
  const api = globalThis.KVPV_RED_DOT_MODULE;
  // Multi-step chain handler: ready while its red dot is active.
  api.register(8888, { name: 'chain', automatic: true, handler: () => { chainSteps++; } });
  api.start();
  const all = [...started, ...timers];
  const pendingTimer = all.filter(t => t.ms === 1000).at(-1);
  assert.equal(sends, 1, 'first claim sent');
  const stepsAtStart = chainSteps;
  assert.ok(stepsAtStart >= 1, 'chain handler dispatched on start tick');
  // ACK lands on the 1s pending tick: next chain step must dispatch in the
  // same tick, not wait ~10s for the main dispatch tick.
  checkin.signState = 2;
  advance(1000); pendingTimer.fn();
  assert.equal(api.status().confirmed, 1, 'ACK reconciled');
  assert.ok(chainSteps > stepsAtStart, 'next step dispatched right after ACK');

  // Dragon-boat window: dispatch yields even with a red claim ready.
  globalThis.KVPV_DRAGON_BOAT_AUTO = { status: () => ({ withinHours: true, phase: 'racing' }) };
  checkin.signState = 1; checkin.signNum = 2;
  const sendsBeforeBoat = sends;
  advance(10000); api.sync();
  assert.equal(sends, sendsBeforeBoat, 'no red-dot dispatch during dragon boat');
  assert.equal(api.status().reason, 'event_priority_dragon_boat');
  globalThis.KVPV_DRAGON_BOAT_AUTO = { status: () => ({ withinHours: true, phase: 'done' }) };
  advance(10000); api.sync();
  assert.ok(sends > sendsBeforeBoat, 'dispatch resumes after race done');
  delete globalThis.KVPV_DRAGON_BOAT_AUTO;
  api.stop();
});

test('01: unknown red ids logged deduped in status/health, dispatch unchanged', async () => {
  const reds = new Set([9999, 8887]);
  const rp = { _Uu: new Map([[9999, 1], [8887, 1]]), getRpKeyState: id => reds.has(id) };
  const recorded = [];
  globalThis.KVPV_V1 = { diagnostics: { record: e => recorded.push(String(e.message || e)) } };
  globalThis._Ba = { ...baseBa(), _Xo: { _Ko: { instance: rp } } };
  delete globalThis.KVPV_RED_DOT_MODULE;
  await load('01-red-dot-module.mjs');
  const api = globalThis.KVPV_RED_DOT_MODULE;
  api.start();
  advance(10000); api.sync();
  advance(10000); api.sync();
  const unknown = api.status().unknownRedDots;
  assert.deepEqual(unknown.active.sort((a, b) => a - b), [8887, 9999]);
  assert.equal(unknown.seenCount, 2);
  assert.ok(unknown.seen.every(e => e.scans >= 2), 'scans counted');
  assert.deepEqual(api.health().unknownRedIds.sort((a, b) => a - b), [8887, 9999]);
  assert.equal(recorded.filter(m => m === 'unknown_red_dot_id:9999').length, 1,
    'diagnostics deduped to first repeat sighting');
  api.stop();
  delete globalThis.KVPV_V1;
});
