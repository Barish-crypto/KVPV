/* Thien Quan manual entry from boss/instance map (Abigail live
 * 2026-12-26 07:07-07:08 VN): overlay 3/3 Tu Vuot, click twice, no scene
 * change on Vua Server boss map; Linh Lung overlay entered its tower
 * from the same map. Root: 11 pressed native challenge() straight from
 * a mission/instance scene, which the client refuses silently
 * ("Trong pho ban khong the doi sang pho ban khac"); 03 tuVuotIdle only
 * presses from common+not-mission and Linh Lung uses rqEtScene.
 * Manual force must exit-first to common, then press, bounded.
 *   node --test tests/logic/tq-manual-exit-first.test.mjs
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import path from 'node:path';
import fs from 'node:fs';
import { pathToFileURL } from 'node:url';

const ROOT = path.resolve(path.dirname(new URL(import.meta.url).pathname), '../..');
globalThis.window = globalThis;
let seq = 0;
const loadMod = async name => import(pathToFileURL(
  path.join(ROOT, 'esm/modules/' + name)).href + '?tqexit=' + (++seq));

async function loadCtl({ scope, mission, common, exitImpl,
    userUiUntil = 0, panelLockUntil = 0, panelLockIds, dead = false,
    sceneReason = () => null, stageAuto = null, settleMs = 0, mapTypes = {},
    directImpl = () => true, checkEnter = () => true,
    entryId = 0, lastTarget = 0, socket = null }) {
  globalThis.__KVPV_TQ_AUTO_VUOT_SETTLE_MS = settleMs;
  globalThis.__KVPV_AUTO_VUOT_READY_KEY = '';
  globalThis.__KVPV_AUTO_VUOT_READY_AT = 0;
  if (userUiUntil) globalThis.__KVPV_USER_UI_UNTIL = userUiUntil;
  else delete globalThis.__KVPV_USER_UI_UNTIL;
  if (panelLockUntil) globalThis.__KVPV_PANEL_LOCK_UNTIL = panelLockUntil;
  else delete globalThis.__KVPV_PANEL_LOCK_UNTIL;
  if (panelLockIds !== undefined) globalThis.__KVPV_PANEL_LOCK_IDS = panelLockIds;
  else delete globalThis.__KVPV_PANEL_LOCK_IDS;
  const order = [];
  const model = { curLv: 100, curWare: 3, auto: false };
  const scene = { monsters: [{}], isInMission: mission,
    intoSce: entryId ? [entryId] : undefined };
  const util = { isCommonScene: common };
  globalThis._Ba = {
    _Co: {
      _Mo: { ins: model },
      _Dit: { ins: {
        challenge() { order.push('challenge'); },
        getCopyTianguan() { order.push('refresh'); },
      } },
    },
    _rJ: { _O$: { ins: { actorId: '1', isDead: dead, target: {} } } },
    _$a: { _yo: { ins: scene }, SceneUtil: util },
    _sst: { _Cht: { inst: {
      _hut: lastTarget,
      rqEtScene: (a, b) => {
        order.push('direct:' + a + ',' + b); return directImpl(a, b); },
      checkEnterScene: (a, b) => checkEnter(a, b),
    } } },
  };
  if (socket) globalThis._v = { ins: socket }; else delete globalThis._v;
  globalThis._C = { _Mn: { _Cn: { currentID: scope.current } } };
  globalThis._ft = { _h$: { ins: { getCfgByLv: () => [2011, 0, 3] } },
    _po: { ins: { getCfgById: id => [0,0,0,0,0,0,0,mapTypes[id]||0] } } };
  globalThis.KVPV_FAR_SCOPE = { status: () => scope };
  globalThis.KVPV_TQ_SCOPE = { status: () =>
    ({ stageBossMatches: scope.proof === 'stage_boss' }) };
  globalThis.KVPV_DAILY = { tuVuotCanRun: () => true, tuVuotStart: () => {},
    tuVuotStatus: () => ({ inStage: false }) };
  globalThis.KVPV_DESKTOP_CONTROL = { status: () => ({ stageAuto: null }) };
  globalThis.KVPV_SKILL_PACKAGE = { applyToScope: () => ({ applied: true }) };
  globalThis.KVPV_MODE = { armTianQuan() {}, stop() {},
    status: () => ({ mode: 'ON' }) };
  let tickCb = null;
  globalThis.KVPV_V1 = { timers: { setInterval: cb => { tickCb = cb; return 1; },
    clearInterval: () => {} } };
  globalThis.KVPV_CONTEXT_BRAIN = { farRingGate: () =>
    ({ allow: true, decision: 'clear', reason: 'tu_vuot_stack_ready', blocking: [] }) };
  globalThis.KVPV = { core: { scene: { reason: sceneReason,
    acquire: () => true, release() {} } } };
  globalThis.KVPV_STAGE_AUTO = stageAuto ?? { request: (m, owner, on) =>
    { model.auto = on; return { ok: true }; } };
  globalThis.KVPV_EVENT_PRIORITY = { hold: () => false };
  globalThis.KVPV_ENTRY_POLICY = { manual: false };
  globalThis.KVPV_SCENE_ENTRY_GUARD = { exit: (reason, opts) => {
    order.push('exit:' + reason);
    return exitImpl({ scene, util, opts,
      setMap: id => { globalThis._C._Mn._Cn.currentID = id; } });
  } };
  const mod = await loadMod('11-auto-tianquan.mjs');
  mod.initialize();
  return { ctl: globalThis.KVPV_TQ_AUTO_CONTROL, order, model,
    tick: () => tickCb && tickCb() };
}

function mockNativePanel() {
  let panelOpen = false; const panelOrder = [];
  const btn = { label: 'Thử thách', visible: true,
    event: () => panelOrder.push('click:challenge') };
  const claimBtn = { label: 'Nhận thưởng', visible: true,
    event: () => panelOrder.push('click:claim') };
  globalThis._Sa = { getWindowCfgByFcId: fc => fc === 46 ? [612] : null };
  globalThis._j = { ins: {
    isOpened: id => id === 612 && panelOpen,
    openByActionId: fc => { panelOrder.push('open:' + fc); panelOpen = true; },
    getPanelById: id => id === 612 && panelOpen
      ? { _children: [claimBtn, { _children: [btn] }] } : null,
    close: () => { panelOpen = false; },
  } };
  return panelOrder;
}

test('manual 3/3 from boss instance: exit-first, then press in same window', async () => {
  const { ctl, order, tick } = await loadCtl({
    scope: { kind: 'THIEN_QUAN', inside: true, current: 2998, proof: null },
    mission: true, common: false,
    exitImpl: ({ scene, util }) => {
      scene.isInMission = false; util.isCommonScene = true;
      return { ok: true, reason: 'requested' };
    },
  });
  ctl.start({ manual: true });
  assert.deepEqual(order, ['exit:tq_manual_force_exit_first'],
    'exit sent, no challenge press from inside the instance');
  assert.match(ctl.status().reason, /manual_tq_exit_first_sent/);
  tick();
  assert.deepEqual(order, ['exit:tq_manual_force_exit_first', 'challenge'],
    'press follows exit in the same manualForce window');
  assert.match(ctl.status().reason, /manual_tq_force_entry_press_sent/);
  assert.equal(ctl.status().manualForce.attempts, 1);
  assert.equal(ctl.status().manualForce.exitFirst.count, 0,
    'count charges failed exits only; this exit moved the map');
  assert.equal(ctl.status().manualForce.exitFirst.sent, 1,
    'sent exits displayed even when none failed');
});

test('common press rejected: direct, exit-first, bounded 3, then native panel flow', async () => {
  const realNow = Date.now;
  let now = realNow();
  Date.now = () => now;
  try {
    let mapSeq = 1001;
    const exitOpts = [];
    const { ctl, order, tick } = await loadCtl({
      scope: { kind: 'COMMON', inside: false, current: 1001, proof: null },
      mission: false, common: true,
      exitImpl: ({ opts, setMap }) => {
        exitOpts.push(opts); setMap(++mapSeq);
        return { ok: true, reason: 'requested' };
      },
    });
    ctl.start({ manual: true });
    assert.deepEqual(order, ['challenge'], 'common scene presses directly');
    now += 11000; tick();
    assert.deepEqual(order, ['challenge', 'refresh', 'direct:2011,1'],
      'challenge reject from common routes to direct rqEtScene(cfg,1) mode arg, not curLv');
    assert.match(ctl.status().reason, /manual_tq_direct_entry_sent:2011:1/);
    assert.equal(ctl.status().manualForce.directEntries, 1);
    assert.equal(ctl.status().manualForce.attempts, 2);
    now += 11000; tick();
    assert.deepEqual(order,
      ['challenge', 'refresh', 'direct:2011,1', 'exit:tq_manual_force_exit_first'],
      'direct unconfirmed: exit-first is the remaining path');
    tick();
    assert.deepEqual(order,
      ['challenge', 'refresh', 'direct:2011,1', 'exit:tq_manual_force_exit_first',
       'challenge']);
    assert.ok(exitOpts.every(o => o?.tqManualForce === true),
      'exit carries tqManualForce so 02 does not refuse not_in_mission');
    assert.equal(ctl.status().manualForce.attempts, 3);
    // Live 2026-12-26 08:44-08:47: direct 3/0 att 3 exit 6 give-up.
    // Challenge+direct exhausted arms the native panel flow once.
    let panelOpen = false; const panelOrder = [];
    const btn = { label: 'Thử thách', visible: true,
      event: () => panelOrder.push('click:challenge') };
    const claimBtn = { label: 'Nhận thưởng', visible: true,
      event: () => panelOrder.push('click:claim') };
    globalThis._Sa = { getWindowCfgByFcId: fc => fc === 46 ? [612] : null };
    globalThis._j = { ins: {
      isOpened: id => id === 612 && panelOpen,
      openByActionId: fc => { panelOrder.push('open:' + fc); panelOpen = true; },
      getPanelById: id => id === 612 && panelOpen
        ? { _children: [claimBtn, { _children: [btn] }] } : null,
      close: () => { panelOpen = false; },
    } };
    now += 11000; tick(); // reject arms native panel, same tick opens
    assert.equal(ctl.status().manualForce.active, true, 'fresh window');
    assert.equal(ctl.status().manualForce.nativePanel.next, true);
    assert.deepEqual(panelOrder, ['open:46']);
    assert.match(ctl.status().reason, /manual_tq_native_panel_open_sent:46/);
    now += 4000; tick(); // scan + click challenge, never claim
    assert.deepEqual(panelOrder, ['open:46', 'click:challenge']);
    assert.match(ctl.status().reason,
      /manual_tq_native_panel_click_sent:Thử thách/);
    assert.equal(ctl.status().manualForce.nativePanel.clicks, 1);
    assert.equal(ctl.status().manualForce.nativePanel.panelId, 612);
    now += 11000; tick(); // click unconfirmed -> reopen for click 2
    assert.equal(ctl.status().manualForce.active, true, 'second click window');
    assert.match(ctl.status().reason,
      /manual_tq_native_panel_reopen_for_click:612/);
    assert.equal(ctl.status().manualForce.nativePanel.clickState.panelClosedAfter,
      false, 'panel stayed open after click 1: handler not reached');
    tick(); // reopen fresh panel
    assert.deepEqual(panelOrder, ['open:46', 'click:challenge', 'open:46']);
    now += 4000; tick(); // bounded second click on fresh button
    assert.match(ctl.status().reason,
      /manual_tq_native_panel_click_sent:Thử thách/);
    assert.deepEqual(panelOrder,
      ['open:46', 'click:challenge', 'open:46', 'click:challenge']);
    assert.equal(ctl.status().manualForce.nativePanel.clicks, 2);
    assert.equal(ctl.status().manualForce.nativePanel.opens, 2);
    now += 11000; tick(); // second click unconfirmed -> give up
    assert.equal(ctl.status().manualForce.active, false, 'window closed');
    assert.match(ctl.status().manualForce.giveUpReason,
      /manual_tq_press_rejected:no_verified_entry_give_up:native_panel_clicked/);
    now += 31000; tick();
    assert.equal(order.filter(x => x === 'challenge').length, 2,
      'no press after give-up');
    delete globalThis._j; delete globalThis._Sa;
  } finally { Date.now = realNow; }
});

test('exit denied: bounded 3 exits, no press, native panel armed', async () => {
  const realNow = Date.now;
  let now = realNow();
  Date.now = () => now;
  try {
    const panelOrder = mockNativePanel();
    const { ctl, order, tick } = await loadCtl({
      scope: { kind: 'THIEN_QUAN', inside: true, current: 2998, proof: null },
      mission: true, common: false,
      exitImpl: () => ({ ok: false, reason: 'native_denied' }),
    });
    ctl.start({ manual: true });
    assert.match(ctl.status().reason, /manual_tq_exit_first_denied:native_denied/);
    for (let i = 0; i < 4; i++) { now += 4000; tick(); }
    assert.equal(order.filter(x => x.startsWith('exit:')).length, 3);
    assert.equal(order.filter(x => x === 'challenge').length, 0,
      'never presses challenge from inside the instance');
    // Live 2026-12-26 08:51-08:52 att 1 direct 1/3 exit timeout
    // no_map_change:2992 give-up, nativePanel 0/0/- never tried.
    // Exit timeout arms the panel instead of giving up.
    assert.equal(ctl.status().manualForce.active, true, 'fresh panel window');
    assert.equal(ctl.status().manualForce.nativePanel.next, true);
    assert.deepEqual(panelOrder, ['open:46']);
    assert.match(ctl.status().reason, /manual_tq_native_panel_open_sent:46/);
    delete globalThis._j; delete globalThis._Sa;
  } finally { Date.now = realNow; }
});

test('native panel real labels: _childs + text child, Vuot ai clicked not Treo May Nhanh/Can Cuu', async () => {
  // Live 2026-12-26 08:55-08:58 build c14233fe5f3f: panel showed
  // Ai 10103, buttons 'Vuot ai' / 'Treo May Nhanh' / 'Can Cuu',
  // tabs Thien Kiep/Co Bao/Ho Tro/Quay lai, yet no_button:19 x2,
  // nativePanel 2/0/tried. Real tree: _childs containers, label
  // on child text node, ui a logic object holding fields.
  const realNow = Date.now;
  let now = realNow();
  Date.now = () => now;
  try {
    let panelOpen = false; const panelOrder = [];
    const mkBtn = (text, tag) => ({ visible: true,
      event: () => panelOrder.push('click:' + tag),
      _childs: [{ visible: true, text, event: () => panelOrder.push('click:text:' + tag) }] });
    const vuot = mkBtn('Vượt ải', 'vuot');
    const panelUi = { _uPn: { item: { rpImg: { visible: true } } },
      _childs: [{ _childs: [
        mkBtn('Trèo Mây Nhanh', 'treo'), mkBtn('Cần Cứu', 'cuu'),
        vuot, mkBtn('Quay lại', 'back')] }] };
    globalThis._Sa = { getWindowCfgByFcId: fc => fc === 46 ? [19] : null };
    globalThis._j = { ins: {
      isOpened: id => id === 19 && panelOpen,
      openByActionId: fc => { panelOrder.push('open:' + fc); panelOpen = true; },
      getPanelById: id => id === 19 && panelOpen ? panelUi : null,
      close: () => { panelOpen = false; },
    } };
    const { ctl, tick } = await loadCtl({
      scope: { kind: 'THIEN_QUAN', inside: true, current: 2993, proof: null },
      mission: true, common: false,
      exitImpl: () => ({ ok: false, reason: 'native_denied' }),
    });
    ctl.start({ manual: true });
    for (let i = 0; i < 4; i++) { now += 4000; tick(); }
    assert.deepEqual(panelOrder, ['open:46']);
    now += 4000; tick(); // scan + click Vuot ai container
    assert.deepEqual(panelOrder, ['open:46', 'click:text:vuot', 'click:vuot'],
      'dispatch chain leaf->button, never Treo May Nhanh/Can Cuu');
    assert.match(ctl.status().reason,
      /manual_tq_native_panel_click_sent:Vượt ải/);
    assert.equal(ctl.status().manualForce.nativePanel.clicks, 1);
    assert.equal(ctl.status().manualForce.nativePanel.panelId, 19);
    const labels = ctl.status().manualForce.nativePanel.labels;
    for (const l of ['Vượt ải', 'Trèo Mây Nhanh', 'Cần Cứu', 'Quay lại'])
      assert.ok(labels.includes(l), 'status labels expose real label: ' + l);
    delete globalThis._j; delete globalThis._Sa;
  } finally { Date.now = realNow; }
});

test('native click pending: no exit-first cancels landing entry, freeze republished, 2nd click leaf+parent', async () => {
  // Live 2026-12-26 09:37-09:38 build 3a12e7987501: click_sent:Vuot ai
  // -> retry exit_first -> click_no_entry:19, panel still 10103.
  // Entry lands on a type-35 stage map (not true-common) before
  // verified-inside catches up; the pending tick ran exit-first and
  // exited the actor back out. Also unpublish-for-click left the
  // freeze down until the next 1s tick (farm floodgate).
  const realNow = Date.now;
  let now = realNow();
  Date.now = () => now;
  try {
    let panelOpen = false; const panelOrder = [];
    const leaf = { visible: true, text: 'Vượt ải',
      event: () => panelOrder.push('click:leaf') };
    const parent = { visible: true,
      event: () => panelOrder.push('click:parent') };
    const btn = { visible: true, parent, _childs: [leaf],
      event: () => panelOrder.push('click:btn') };
    globalThis._Sa = { getWindowCfgByFcId: fc => fc === 46 ? [19] : null };
    globalThis._j = { ins: {
      isOpened: id => id === 19 && panelOpen,
      openByActionId: fc => { panelOrder.push('open:' + fc); panelOpen = true; },
      getPanelById: id => id === 19 && panelOpen
        ? { _childs: [{ _childs: [btn] }] } : null,
      close: () => { panelOpen = false; },
    } };
    const scope = { kind: 'COMMON', inside: false, current: 1002, proof: null };
    let sceneRef = null, utilRef = null, setMapRef = null;
    const { ctl, order, tick } = await loadCtl({
      scope, mission: false, common: true,
      exitImpl: ({ scene, util, setMap }) => {
        sceneRef = scene; utilRef = util; setMapRef = setMap;
        return { ok: true, reason: 'requested' };
      },
    });
    ctl.start({ manual: true }); // challenge press att1
    for (let i = 0; i < 8 && !panelOrder.length; i++) {
      now += 11000; tick();
    } // direct, exit-first, press, reject arms panel + opens
    assert.deepEqual(panelOrder, ['open:46']);
    now += 4000; tick(); // click 1: full dispatch chain leaf->btn->parent
    assert.deepEqual(panelOrder,
      ['open:46', 'click:leaf', 'click:btn', 'click:parent']);
    assert.match(ctl.status().reason,
      /manual_tq_native_panel_click_sent:Vượt ải/);
    const cs = ctl.status().manualForce.nativePanel.clickState;
    assert.equal(cs.live, 1002); assert.equal(cs.mission, false);
    assert.equal(cs.common, true); assert.equal(cs.click, 1);
    assert.ok(globalThis.__KVPV_TQ_MANUAL_FORCE_UNTIL > now,
      'freeze/force republished synchronously after click dispatch');
    // Entry lands on stage map, scope/mission flip before verify.
    sceneRef.isInMission = true; utilRef.isCommonScene = false;
    setMapRef(2993);
    scope.kind = 'THIEN_QUAN'; scope.inside = true; scope.current = 2993;
    const exitsBefore = order.filter(x => x.startsWith('exit:')).length;
    now += 1000; tick();
    assert.equal(order.filter(x => x.startsWith('exit:')).length, exitsBefore,
      'pending tick must not exit-first the landing entry back out');
    assert.match(ctl.status().reason, /manual_tq_waiting_entry_pending/);
    // Unconfirmed 10s: panel reopens fresh, bounded second click
    // dispatches the chain again (manual event() does not bubble).
    sceneRef.isInMission = false; utilRef.isCommonScene = true;
    setMapRef(1002);
    scope.kind = 'COMMON'; scope.inside = false; scope.current = 1002;
    now += 11000; tick(); // reject -> reopen close
    assert.match(ctl.status().reason,
      /manual_tq_native_panel_reopen_for_click:19/);
    tick(); // reopen
    now += 4000; tick(); // click 2 chain
    assert.deepEqual(panelOrder,
      ['open:46', 'click:leaf', 'click:btn', 'click:parent',
       'open:46', 'click:leaf', 'click:btn', 'click:parent']);
    assert.equal(ctl.status().manualForce.nativePanel.clicks, 2);
    assert.equal(ctl.status().manualForce.nativePanel.opens, 2);
  } finally { Date.now = realNow; delete globalThis._j; delete globalThis._Sa; }
});

test('exit sent but map never changes: waiting reason names condition, 3 failed exits arm native panel', async () => {
  const realNow = Date.now;
  let now = realNow();
  Date.now = () => now;
  try {
    const { ctl, order, tick } = await loadCtl({
      scope: { kind: 'THIEN_QUAN', inside: true, current: 2998, proof: null },
      mission: true, common: false,
      exitImpl: () => ({ ok: true, reason: 'requested' }),
    });
    ctl.start({ manual: true });
    assert.deepEqual(order, ['exit:tq_manual_force_exit_first']);
    now += 1000; tick();
    assert.match(ctl.status().reason,
      /manual_tq_exit_first_waiting:awaiting_map_change/,
      'waiting names what it waits for');
    assert.deepEqual(order, ['exit:tq_manual_force_exit_first'],
      'no exit spam while awaiting map change');
    for (let i = 0; i < 3; i++) { now += 11000; tick(); }
    assert.equal(order.filter(x => x.startsWith('exit:')).length, 3,
      'retry after each 10s no-map-change failure, bounded 3');
    assert.equal(ctl.status().manualForce.active, true,
      'exit timeout arms native panel, not give-up');
    assert.equal(ctl.status().manualForce.nativePanel.next, true);
    assert.match(ctl.status().reason,
      /manual_tq_exit_first_timeout_give_up:manual_tq_exit_first_no_map_change:2998_retry_native_panel/);
    assert.equal(order.filter(x => x === 'challenge').length, 0);
  } finally { Date.now = realNow; }
});

test('verified inside real TQ: no exit, no press', async () => {
  const { ctl, order, tick } = await loadCtl({
    scope: { kind: 'THIEN_QUAN', inside: true, current: 2996, proof: 'stage_boss' },
    mission: true, common: false,
    exitImpl: () => ({ ok: true, reason: 'requested' }),
  });
  ctl.start({ manual: true });
  tick();
  assert.deepEqual(order, []);
  assert.equal(ctl.status().manualForce.active, false);
});

/* Live 2026-12-26 07:23: build 47fcf039255d in tab, panel head
 * `TQ waiting_user_or_revive`, click denied exit-first with that
 * reason while alive fighting a boss. The overlay click is trusted
 * input and renews __KVPV_USER_UI_UNTIL itself. */
test('alive + recent-input window (own click): manual exit-first passes', async () => {
  const { ctl, order, tick } = await loadCtl({
    scope: { kind: 'THIEN_QUAN', inside: true, current: 2998, proof: null },
    mission: true, common: false,
    userUiUntil: Date.now() + 60000,
    exitImpl: ({ scene, util }) => {
      scene.isInMission = false; util.isCommonScene = true;
      return { ok: true, reason: 'requested' };
    },
  });
  ctl.start({ manual: true });
  assert.deepEqual(order, ['exit:tq_manual_force_exit_first'],
    'recent-input window does not block the manual rank-1 order');
  tick();
  assert.deepEqual(order, ['exit:tq_manual_force_exit_first', 'challenge'],
    'entry press also passes the recent-input window');
  assert.equal(ctl.status().manualForce.panelLock, false);
  assert.equal(ctl.status().manualForce.dead, false);
});

test('dead: manual exit-first still blocked with reason', async () => {
  const { ctl, order, tick } = await loadCtl({
    scope: { kind: 'THIEN_QUAN', inside: true, current: 2998, proof: null },
    mission: true, common: false, dead: true,
    exitImpl: () => ({ ok: true, reason: 'requested' }),
  });
  ctl.start({ manual: true });
  tick();
  assert.deepEqual(order, [], 'no exit/press while dead');
  assert.match(ctl.status().reason,
    /manual_tq_exit_first_denied:waiting_user_or_revive/);
  assert.equal(ctl.status().manualForce.dead, true);
});

/* Live 2026-12-26 07:49-07:51: build 718a66191418, click denied
 * waiting_user_panel, 15s no-click -> exit_first_timeout_give_up,
 * re-click denied waiting_user_panel again. Bounded-10s never
 * fired: lock flicker gaps + re-click reset manualPanelSince. */
test('panel-lock renewing continuously: explicit click preempts at once, ids named', async () => {
  const { ctl, order, tick } = await loadCtl({
    scope: { kind: 'THIEN_QUAN', inside: true, current: 2998, proof: null },
    mission: true, common: false,
    userUiUntil: Date.now() + 60000,
    panelLockUntil: Date.now() + 60000, panelLockIds: '903,904',
    exitImpl: ({ scene, util }) => {
      scene.isInMission = false; util.isCommonScene = true;
      return { ok: true, reason: 'requested' };
    },
  });
  ctl.start({ manual: true });
  // 01 renews the lock every tick; the order must not wait it out.
  globalThis.__KVPV_PANEL_LOCK_UNTIL = Date.now() + 60000;
  tick();
  assert.deepEqual(order, ['exit:tq_manual_force_exit_first', 'challenge'],
    'explicit rank-1 click crosses panel-lock immediately');
  assert.equal(ctl.status().manualForce.panelLock, true);
  assert.equal(ctl.status().manualForce.panelLockIds, '903,904');
  assert.equal(ctl.status().manualForce.panelPreempt,
    'waiting_user_panel:903,904');
});

test('auto (no manual order): panel gate still blocks, ids in reason', async () => {
  const { ctl, order, tick } = await loadCtl({
    scope: { kind: 'COMMON', inside: false, current: 1001, proof: null },
    mission: false, common: true,
    panelLockUntil: Date.now() + 60000, panelLockIds: '903',
    exitImpl: () => ({ ok: true, reason: 'requested' }),
  });
  ctl.start({});
  tick();
  assert.deepEqual(order, [], 'bot auto never presses over a user panel');
  assert.match(ctl.status().reason, /waiting_user_panel:903/);
  assert.equal(ctl.status().manualForce.active, false);
});

/* Live 2026-12-26 07:32: build 4070dab0edeb in tab, click 3/3,
 * overlay thoáng scene_busy, then force off att 0 exit 0, overlay
 * "trong map 305" on lava boss map, head tq_stall_exit_window. */
test('scene_busy HitRun farm holder: manual rank-1 preempts and presses', async () => {
  const { ctl, order } = await loadCtl({
    scope: { kind: 'COMMON', inside: false, current: 1001, proof: null },
    mission: false, common: true,
    sceneReason: () => 'HitRun active',
    exitImpl: () => ({ ok: true, reason: 'requested' }),
  });
  ctl.start({ manual: true });
  assert.deepEqual(order, ['challenge'],
    'lower-rank farm combat does not block manual TQ entry');
  assert.equal(ctl.status().manualForce.attempts, 1);
  assert.equal(ctl.status().manualForce.scenePreempt, 'HitRun active');
});

test('scene_busy event reservation transient: retry in window, then press', async () => {
  let holder = 'opening event chien_tuyen (21:30)';
  const { ctl, order, tick } = await loadCtl({
    scope: { kind: 'COMMON', inside: false, current: 1001, proof: null },
    mission: false, common: true,
    sceneReason: () => holder,
    exitImpl: () => ({ ok: true, reason: 'requested' }),
  });
  ctl.start({ manual: true });
  assert.deepEqual(order, [], 'event reservation still blocks manual TQ');
  assert.match(ctl.status().reason,
    /manual_tq_force_entry_denied:scene_busy:opening event/);
  assert.equal(ctl.status().manualForce.active, true, 'window stays armed');
  holder = null; tick();
  assert.deepEqual(order, ['challenge'], 'press retries once lease clears');
  assert.equal(ctl.status().manualForce.attempts, 1);
});

test('scene_busy held whole window: give up with holder reason, att 0', async () => {
  const realNow = Date.now;
  let now = realNow();
  Date.now = () => now;
  try {
    const { ctl, order, tick } = await loadCtl({
      scope: { kind: 'COMMON', inside: false, current: 1001, proof: null },
      mission: false, common: true,
      sceneReason: () => 'reserved by stage/tq-auto-entry',
      exitImpl: () => ({ ok: true, reason: 'requested' }),
    });
    ctl.start({ manual: true });
    assert.match(ctl.status().manualForce.lastDeny,
      /scene_busy:reserved by stage\/tq-auto-entry/);
    now += 121000; tick();
    assert.deepEqual(order, []);
    assert.equal(ctl.status().manualForce.active, false);
    assert.equal(ctl.status().manualForce.attempts, 0);
    assert.match(ctl.status().manualForce.giveUpReason,
      /manual_tq_force_window_expired:manual_tq_force_entry_denied:scene_busy:reserved by stage/);
  } finally { Date.now = realNow; }
});

/* Live 2026-12-26 07:38-07:39: build 95a55ebc489a in tab, module
 * panel closed >6s, click denied waiting_user_panel (01 renews lock
 * +6s/tick while a false-locked game panel stays open); 15s later
 * click denied stage_auto_held_by_02-scene-exit (exit holder prio100
 * ttl60s vs entry press prio60). */
test('panel-lock stale grace (panel closed): manual exit-first passes at once', async () => {
  const { ctl, order, tick } = await loadCtl({
    scope: { kind: 'THIEN_QUAN', inside: true, current: 2998, proof: null },
    mission: true, common: false,
    panelLockUntil: Date.now() + 60000, panelLockIds: '',
    exitImpl: ({ scene, util }) => {
      scene.isInMission = false; util.isCommonScene = true;
      return { ok: true, reason: 'requested' };
    },
  });
  ctl.start({ manual: true });
  assert.deepEqual(order, ['exit:tq_manual_force_exit_first'],
    'stale panel-lock grace does not block the explicit order');
  tick();
  assert.deepEqual(order, ['exit:tq_manual_force_exit_first', 'challenge']);
});

test('re-click after give-up under renewing panel-lock: crosses at once, no re-wait', async () => {
  const realNow = Date.now;
  let now = realNow();
  Date.now = () => now;
  try {
    let exitOk = false;
    const { ctl, order, tick } = await loadCtl({
      scope: { kind: 'THIEN_QUAN', inside: true, current: 2998, proof: null },
      mission: true, common: false,
      panelLockUntil: now + 600000, panelLockIds: '903',
      exitImpl: ({ scene, util }) => {
        if (!exitOk) return { ok: false, reason: 'native_denied' };
        scene.isInMission = false; util.isCommonScene = true;
        return { ok: true, reason: 'requested' };
      },
    });
    ctl.start({ manual: true });
    for (let i = 0; i < 4; i++) {
      now += 4000;
      globalThis.__KVPV_PANEL_LOCK_UNTIL = now + 600000; // 01 renews
      tick();
    }
    // Exit timeout arms native panel once; with no panel manager
    // the fresh window expires and only then gives up for real.
    assert.equal(ctl.status().manualForce.active, true, 'panel armed');
    assert.equal(ctl.status().manualForce.nativePanel.next, true);
    now += 121000;
    globalThis.__KVPV_PANEL_LOCK_UNTIL = now + 600000;
    tick();
    assert.equal(ctl.status().manualForce.active, false, 'gave up');
    assert.match(ctl.status().manualForce.giveUpReason,
      /manual_tq_force_window_expired:manual_tq_native_panel_denied:no_openByActionId/,
      'give-up names the last real cause');
    exitOk = true;
    globalThis.__KVPV_PANEL_LOCK_UNTIL = now + 600000;
    ctl.start({ manual: true });
    assert.equal(order.filter(x => x.startsWith('exit:')).length, 4,
      're-click sends exit immediately under the same panel-lock');
    assert.equal(ctl.status().manualForce.panelPreempt,
      'waiting_user_panel:903');
    tick();
    assert.equal(order.filter(x => x === 'challenge').length, 1,
      'entry press follows in the new window');
  } finally { Date.now = realNow; }
});

test('stage_auto held by 02-scene-exit: manual entry preempts, presses', async () => {
  const scene = await loadMod('02-scene.mjs');
  const gate = scene.createStageAutoGate();
  const seed = { curLv: 100, curWare: 3, auto: true };
  assert.equal(gate.request(seed, '02-scene-exit', false,
    { priority: 100, ttlMs: 60000 }).ok, true);
  const { ctl, order, model } = await loadCtl({
    scope: { kind: 'COMMON', inside: false, current: 1001, proof: null },
    mission: false, common: true, stageAuto: gate,
    exitImpl: () => ({ ok: true, reason: 'requested' }),
  });
  // The exit holder was taken on the live stage model.
  gate.request(model, '02-scene-exit', false, { priority: 100, ttlMs: 60000 });
  ctl.start({ manual: true });
  assert.deepEqual(order, ['challenge'],
    'system exit holder does not block manual TQ entry press');
  assert.equal(model.auto, true);
  assert.equal(ctl.status().manualForce.attempts, 1);
  assert.equal(ctl.status().manualForce.stagePreempt, '02-scene-exit');
  assert.match(ctl.status().reason, /manual_tq_force_entry_press_sent/);
});

test('stage_auto held by activity pause whole window: give up with holder', async () => {
  const realNow = Date.now;
  let now = realNow();
  Date.now = () => now;
  try {
    const scene = await loadMod('02-scene.mjs');
    const gate = scene.createStageAutoGate({ now: () => now });
    const { ctl, order, tick, model } = await loadCtl({
      scope: { kind: 'COMMON', inside: false, current: 1001, proof: null },
      mission: false, common: true, stageAuto: gate,
      exitImpl: () => ({ ok: true, reason: 'requested' }),
    });
    gate.request(model, '19-pause-stage', false,
      { priority: 90, ttlMs: 600000 });
    ctl.start({ manual: true });
    assert.deepEqual(order, [], 'activity pause holder still blocks');
    assert.match(ctl.status().manualForce.lastDeny,
      /stage_auto_held_by_19-pause-stage/);
    now += 121000; tick();
    assert.deepEqual(order, []);
    assert.equal(ctl.status().manualForce.active, false);
    assert.equal(ctl.status().manualForce.attempts, 0);
    assert.match(ctl.status().manualForce.giveUpReason,
      /manual_tq_force_window_expired:manual_tq_force_entry_denied:stage_auto_held_by_19-pause-stage/);
  } finally { Date.now = realNow; }
});

test('source pins: 01 publishes locked panel ids; 02 system-exit preempt narrow', () => {
  const par01 = fs.readFileSync(
    path.join(ROOT, 'esm/modules/01-parallel-actions.mjs'), 'utf8');
  assert.match(par01, /__KVPV_PANEL_LOCK_IDS = S\.panelLock\.lockedIds\.join/,
    '01 publishes cheap locked-panel signal');
  const scene02 = fs.readFileSync(
    path.join(ROOT, 'esm/modules/02-scene.mjs'), 'utf8');
  assert.match(scene02, /SYSTEM_EXIT_OWNERS=new Set\(\['02-scene-exit','02-no-touch-exit','02-auto-clear'\]\)/,
    'preempt limited to transient system exit/clear holders');
  assert.match(scene02, /preemptSystemExit===true/);
});

test('source pins: panel/overlay show build + TQ manualForce reason; 02 exit allowance', () => {
  const brain43 = fs.readFileSync(
    path.join(ROOT, 'esm/modules/43-context-brain.mjs'), 'utf8');
  assert.match(brain43, /kvpv-module-panel-head/, 'panel head line exists');
  assert.match(brain43, /__KVPV_BUNDLE_BUILD/, 'panel head shows build id');
  assert.match(brain43, /giveUpReason/, 'giveUpReason displayed');
  assert.match(brain43, /panelLockIds/, 'panel head names locked panel ids');
  assert.match(brain43, /panelPreempt/, 'panel head shows panel preempt');
  assert.match(brain43, /tqOverlayReason\(\)/, 'overlay label carries TQ reason');
  assert.match(brain43, /scope\.proof==='sticky'/,
    'overlay trong map requires non-sticky TQ proof');
  const scene02 = fs.readFileSync(
    path.join(ROOT, 'esm/modules/02-scene.mjs'), 'utf8');
  assert.match(scene02, /tqManualForce/, '02 exit lifts not_in_mission only for manual TQ force');
  assert.match(scene02, /checkEnterScene\(0,false\)!==true/,
    'native checkEnterScene(0) stays final authority');
});

/* Live 2026-12-26 07:43-07:45: build bfe00748fc4e, click TQ once:
 * exit_first_sent -> press_sent, landed Linh Lung train 305, warning
 * "Trong pho ban khong the doi sang pho ban khac", head att 0 exit 0.
 * Exit map-change counted as progress whatever the destination, the
 * press went out inside the Linh Lung instance, and inside-Linh-Lung
 * then "confirmed" the pending TQ entry and reset att/exit. */
test('exit lands Linh Lung instance: no press, retry exit, then press', async () => {
  const realNow = Date.now; let now = realNow(); Date.now = () => now;
  try {
    const scope = { kind: 'THIEN_QUAN', inside: true, current: 2998, proof: null };
    let exits = 0;
    const { ctl, order, tick } = await loadCtl({
      scope, mission: true, common: false,
      exitImpl: ({ scene, util, setMap }) => {
        exits++;
        if (exits === 1) { // armed Linh Lung session races entry
          scene.isInMission = true; util.isCommonScene = false;
          scope.kind = 'LINH_LUNG'; scope.inside = true; scope.current = 2201;
          setMap(2201);
        } else {
          scene.isInMission = false; util.isCommonScene = true;
          scope.kind = 'COMMON'; scope.inside = false; scope.current = 1001;
          setMap(1001);
        }
        return { ok: true, reason: 'requested' };
      },
    });
    ctl.start({ manual: true });
    assert.deepEqual(order, ['exit:tq_manual_force_exit_first']);
    tick();
    assert.deepEqual(order, ['exit:tq_manual_force_exit_first'],
      'no challenge press inside the Linh Lung instance');
    assert.match(ctl.status().manualForce.lastDeny,
      /manual_tq_exit_first_landed_foreign_instance/);
    now += 4000; tick();
    assert.deepEqual(order,
      ['exit:tq_manual_force_exit_first', 'exit:tq_manual_force_exit_first'],
      'foreign landing retries exit-first');
    tick();
    assert.deepEqual(order,
      ['exit:tq_manual_force_exit_first', 'exit:tq_manual_force_exit_first',
       'challenge'],
      'press only after verified common landing');
    assert.equal(ctl.status().manualForce.attempts, 1);
    assert.equal(ctl.status().manualForce.exitFirst.sent, 2);
    assert.equal(ctl.status().manualForce.exitFirst.count, 1,
      'landed-foreign charged as one failed exit');
  } finally { Date.now = realNow; }
});

test('press lands Linh Lung: press_rejected retry exit-first, att kept', async () => {
  const scope = { kind: 'COMMON', inside: false, current: 1001, proof: null };
  const { ctl, order, tick } = await loadCtl({
    scope, mission: false, common: true,
    exitImpl: ({ scene, util, setMap }) => {
      scene.isInMission = false; util.isCommonScene = true;
      scope.kind = 'COMMON'; scope.inside = false; scope.current = 1002;
      setMap(1002);
      return { ok: true, reason: 'requested' };
    },
  });
  ctl.start({ manual: true });
  assert.deepEqual(order, ['challenge']);
  // Press "succeeds" into the wrong tower.
  scope.kind = 'LINH_LUNG'; scope.inside = true; scope.current = 2201;
  globalThis._C._Mn._Cn.currentID = 2201;
  globalThis._Ba._$a._yo.ins.isInMission = true;
  globalThis._Ba._$a.SceneUtil.isCommonScene = false;
  tick();
  assert.match(ctl.status().manualForce.lastDeny,
    /manual_tq_press_rejected:landed_linh_lung_retry_exit_first/);
  assert.equal(ctl.status().manualForce.attempts, 1,
    'attempts not reset by wrong-tower landing');
  assert.equal(ctl.status().manualForce.active, true, 'window stays armed');
  assert.deepEqual(order, ['challenge', 'exit:tq_manual_force_exit_first'],
    'rejection retries exit-first in the same window');
  tick();
  assert.deepEqual(order,
    ['challenge', 'exit:tq_manual_force_exit_first', 'challenge']);
  assert.equal(ctl.status().manualForce.attempts, 2);
  assert.equal(ctl.status().manualForce.exitFirst.sent, 1);
});

test('manual press unconfirmed 10s: press_rejected, direct entry same tick', async () => {
  const realNow = Date.now; let now = realNow(); Date.now = () => now;
  try {
    const { ctl, order, tick } = await loadCtl({
      scope: { kind: 'COMMON', inside: false, current: 1001, proof: null },
      mission: false, common: true,
      exitImpl: ({ setMap }) => { setMap(1002); return { ok: true }; },
    });
    ctl.start({ manual: true });
    assert.deepEqual(order, ['challenge']);
    now += 11000; tick();
    assert.match(ctl.status().manualForce.lastDeny,
      /manual_tq_press_rejected:no_verified_entry_retry_direct_entry:1001/);
    assert.deepEqual(order, ['challenge', 'refresh', 'direct:2011,1'],
      'no 30s pending wait eating the manual window');
    assert.equal(ctl.status().manualForce.attempts, 2);
  } finally { Date.now = realNow; }
});

test('press lands verified TQ: confirmed, att/exit kept for panel', async () => {
  const scope = { kind: 'THIEN_QUAN', inside: true, current: 2998, proof: null };
  const { ctl, order, tick } = await loadCtl({
    scope, mission: true, common: false,
    exitImpl: ({ scene, util, setMap }) => {
      scene.isInMission = false; util.isCommonScene = true;
      scope.kind = 'COMMON'; scope.inside = false; scope.current = 1001;
      setMap(1001);
      return { ok: true, reason: 'requested' };
    },
  });
  ctl.start({ manual: true });
  tick();
  assert.deepEqual(order, ['exit:tq_manual_force_exit_first', 'challenge']);
  scope.kind = 'THIEN_QUAN'; scope.inside = true;
  scope.current = 1001; scope.proof = 'stage_boss';
  globalThis._Ba._$a._yo.ins.isInMission = true;
  tick();
  assert.equal(ctl.status().manualForce.active, false, 'order complete');
  assert.equal(ctl.status().manualForce.attempts, 1,
    'panel att shows the press that entered, not reset to 0');
  assert.equal(ctl.status().manualForce.exitFirst.sent, 1);
  assert.equal(ctl.status().loop.confirmedEnters, 1);
  tick();
  assert.deepEqual(order, ['exit:tq_manual_force_exit_first', 'challenge'],
    'verified inside: no retry press');
});

/* Live 2026-12-26 07:54-07:56: build e7198153fb14, panel preempt
 * worked (panelLock 3,6,165) but click denied waiting_target_spawn
 * then stage_auto_held_by_02-scene-exit, head force off att 0 exit 0
 * no giveUp. Root: hot-swap kept the pre-round-6 stage-auto gate
 * closure (questFirstGate marker only), so preemptSystemExit was
 * silently ignored; settle gate also denied the explicit order. */
test('settle not elapsed + 02-scene-exit holder: manual click presses at once', async () => {
  const scene = await loadMod('02-scene.mjs');
  const gate = scene.createStageAutoGate();
  assert.equal(gate.gateVersion, 2, 'gate carries preempt version marker');
  const { ctl, order, model } = await loadCtl({
    scope: { kind: 'COMMON', inside: false, current: 1001, proof: null },
    mission: false, common: true, stageAuto: gate, settleMs: 5000,
    exitImpl: () => ({ ok: true, reason: 'requested' }),
  });
  gate.request(model, '02-scene-exit', false, { priority: 100, ttlMs: 60000 });
  ctl.start({ manual: true });
  assert.deepEqual(order, ['challenge'],
    'explicit rank-1 entry is not settle-denied and preempts exit holder');
  assert.equal(ctl.status().manualForce.attempts, 1);
  assert.equal(ctl.status().manualForce.stagePreempt, '02-scene-exit');
});

test('settle not elapsed: auto entry waits, retries after settle, presses', async () => {
  const realNow = Date.now; let now = realNow(); Date.now = () => now;
  try {
    const { ctl, order, tick } = await loadCtl({
      scope: { kind: 'COMMON', inside: false, current: 1001, proof: null },
      mission: false, common: true, settleMs: 5000,
      exitImpl: () => ({ ok: true, reason: 'requested' }),
    });
    ctl.start({});
    tick();
    assert.deepEqual(order, [], 'auto press held by settle gate');
    assert.match(ctl.status().reason, /waiting_target_spawn/);
    now += 6000; tick();
    assert.deepEqual(order, ['challenge'], 'retry presses once settle elapsed');
  } finally { Date.now = realNow; }
});

test('manual window expires behind stage_auto holder: give-up names holder', async () => {
  const realNow = Date.now; let now = realNow(); Date.now = () => now;
  try {
    const scene = await loadMod('02-scene.mjs');
    const gate = scene.createStageAutoGate({ now: () => now });
    const { ctl, order, tick, model } = await loadCtl({
      scope: { kind: 'COMMON', inside: false, current: 1001, proof: null },
      mission: false, common: true, stageAuto: gate,
      exitImpl: () => ({ ok: true, reason: 'requested' }),
    });
    gate.request(model, '62-event-hold', false, { priority: 85, ttlMs: 600000 });
    ctl.start({ manual: true });
    assert.deepEqual(order, [], 'event holder still blocks manual entry');
    now += 121000; tick();
    assert.equal(ctl.status().manualForce.active, false);
    assert.match(ctl.status().manualForce.giveUpReason,
      /manual_tq_force_window_expired:manual_tq_force_entry_denied:stage_auto_held_by_62-event-hold/,
      'expiry give-up names the stage_auto holder, never silent');
  } finally { Date.now = realNow; }
});

test('source pin: installer replaces stale stage-auto gate by version', () => {
  const scene02 = fs.readFileSync(
    path.join(ROOT, 'esm/modules/02-scene.mjs'), 'utf8');
  assert.match(scene02, /gateVersion:2/, 'gate object versioned');
  assert.match(scene02, /KVPV_STAGE_AUTO\.gateVersion!==2/,
    'hot-swap replaces pre-preempt gate closure, seeding holder');
});

/* Live 2026-12-26 07:59-08:01: build e7b9ce2ab42e, press_sent ->
 * Dung Lu Thanh, exit_first_sent, denied native_throttled, retry
 * awaiting_map_change -> timeout give-up, att 2 exit 8, panelLock
 * 227. Press/exit finally sent; exits cycled foreign boss maps
 * because other modules re-entered instances during the window,
 * native_throttled ate failed-exit budget, landing never shown. */
test('native_throttled exit: no budget eaten, retry then press', async () => {
  const realNow = Date.now; let now = realNow(); Date.now = () => now;
  try {
    let exits = 0;
    const { ctl, order, tick } = await loadCtl({
      scope: { kind: 'THIEN_QUAN', inside: true, current: 2998, proof: null },
      mission: true, common: false,
      exitImpl: ({ scene, util, setMap }) => {
        exits++;
        if (exits <= 2) return { ok: false, reason: 'native_throttled' };
        scene.isInMission = false; util.isCommonScene = true;
        setMap(1001);
        return { ok: true, reason: 'requested' };
      },
    });
    ctl.start({ manual: true });
    assert.match(ctl.status().reason,
      /manual_tq_exit_first_waiting:native_throttled/);
    assert.equal(ctl.status().manualForce.exitFirst.count, 0,
      'throttled (nothing sent) does not eat failed-exit budget');
    now += 4000; tick();
    assert.equal(ctl.status().manualForce.exitFirst.count, 0);
    now += 4000; tick();
    assert.equal(ctl.status().manualForce.exitFirst.sent, 1);
    tick();
    assert.deepEqual(order.filter(x => x === 'challenge'), ['challenge'],
      'press after exit lands common');
    assert.equal(ctl.status().manualForce.exitFirst.landing.map, 1001);
    assert.equal(ctl.status().manualForce.exitFirst.landing.common, true);
    assert.equal(ctl.status().manualForce.exitFirst.landing.mission, false);
  } finally { Date.now = realNow; }
});

test('exit lands foreign boss map: reason + landing name the map', async () => {
  const realNow = Date.now; let now = realNow(); Date.now = () => now;
  try {
    const { ctl, tick } = await loadCtl({
      scope: { kind: 'THIEN_QUAN', inside: true, current: 2998, proof: null },
      mission: true, common: false,
      exitImpl: ({ setMap }) => { setMap(2614); return { ok: true }; },
    });
    ctl.start({ manual: true });
    tick();
    assert.match(ctl.status().manualForce.lastDeny,
      /manual_tq_exit_first_landed_foreign_instance:2614/);
    assert.equal(ctl.status().manualForce.exitFirst.landing.map, 2614);
    assert.equal(ctl.status().manualForce.exitFirst.landing.common, false);
    assert.equal(ctl.status().manualForce.exitFirst.count, 1);
  } finally { Date.now = realNow; }
});

test('source pins: 02 defers foreign entries in manual TQ window, guard v9, direct 2011 + same-map reset exempt', () => {
  const scene02 = fs.readFileSync(
    path.join(ROOT, 'esm/modules/02-scene.mjs'), 'utf8');
  assert.match(scene02, /GUARD_VERSION=9/,
    'hot-swap splices v8 closure');
  assert.match(scene02, /Number\(args\[0\]\)!==2011/,
    'manual TQ direct entry scene exempt from manual-force hold');
  assert.match(scene02, /tq_manual_force_hold/,
    'foreign rqEtScene deferred while manual TQ order runs');
  assert.match(scene02, /__KVPV_TQ_MANUAL_FORCE_UNTIL/,
    'hold keyed to the window 11 publishes');
  const brain43 = fs.readFileSync(
    path.join(ROOT, 'esm/modules/43-context-brain.mjs'), 'utf8');
  assert.match(brain43, /landing:/, 'panel head shows last exit landing');
  assert.match(brain43, /direct:'\+\(mf\.directEntries/,
    'panel head shows direct entries/rejects/next');
});

/* Live 2026-12-26 08:04-08:07: build 5d6c04b896cd, press_sent ->
 * landing 2993/common att 1 exit 3, retry giveUp
 * exit_first_no_map_change:2993 att 1 exit 5. 2993 is a type-35
 * stage map (TQ inside map 2993 on Eruda 25/12) the client calls
 * common; press rejected no_verified_entry routed forced exit-first
 * and exit from common never moves the map. */
test('stage map 2993/common/t35: freeze, exit to true-common, then direct', async () => {
  const realNow = Date.now; let now = realNow(); Date.now = () => now;
  try {
    const scope = { kind: 'COMMON', inside: false, current: 2993, proof: null };
    const { ctl, order, tick } = await loadCtl({
      scope, mission: false, common: true, mapTypes: { 2993: 35 },
      exitImpl: ({ setMap }) => { setMap(1002); scope.current = 1002;
        return { ok: true, reason: 'requested' }; },
    });
    ctl.start({ manual: true });
    assert.deepEqual(order, ['exit:tq_manual_force_exit_first'],
      'no challenge/direct press from a stage map');
    assert.equal(ctl.status().manualForce.freeze, true);
    assert.ok(globalThis.__KVPV_TQ_MANUAL_FREEZE_UNTIL > now,
      'freeze window published for 02 entry hold');
    tick();
    assert.deepEqual(order, ['exit:tq_manual_force_exit_first', 'challenge'],
      'exit lands true-common 1002, press sent there');
    assert.equal(ctl.status().manualForce.trueCommon, true);
    assert.equal(ctl.status().manualForce.exitFirst.landing.map, 1002);
    assert.equal(ctl.status().manualForce.exitFirst.landing.trueCommon, true);
    now += 11000; tick();
    assert.deepEqual(order,
      ['exit:tq_manual_force_exit_first', 'challenge', 'refresh', 'direct:2011,1'],
      'challenge reject on true-common routes to direct rqEtScene(2011,1)');
    assert.equal(ctl.status().manualForce.attempts, 2);
    assert.equal(ctl.status().manualForce.directEntries, 1);
  } finally { Date.now = realNow; }
});

/* Live 2026-12-26 08:09-08:12: build 02457a51aa68, landing
 * 2996/common/135, press rejected all 3 attempts att 3 exit 4
 * giveUp no_verified_entry. Challenge is not the entry path from
 * common stage maps; direct rqEtScene(2011,1) is. */
test('direct entry lands verified TQ: confirmed, att kept', async () => {
  const realNow = Date.now; let now = realNow(); Date.now = () => now;
  try {
    const scope = { kind: 'COMMON', inside: false, current: 2996, proof: null };
    const { ctl, order, tick } = await loadCtl({
      scope, mission: false, common: true, mapTypes: { 2996: 135 },
      exitImpl: ({ setMap }) => { setMap(1002); scope.current = 1002;
        return { ok: true, reason: 'requested' }; },
    });
    ctl.start({ manual: true });
    tick();
    now += 11000; tick();
    assert.deepEqual(order,
      ['exit:tq_manual_force_exit_first', 'challenge', 'refresh', 'direct:2011,1'],
      'stage map 2996/t135 exits to true-common before press/direct');
    scope.kind = 'THIEN_QUAN'; scope.inside = true; scope.proof = 'stage_boss';
    globalThis._Ba._$a._yo.ins.isInMission = true;
    globalThis._Ba._$a.SceneUtil.isCommonScene = false;
    tick();
    assert.equal(ctl.status().manualForce.active, false, 'order complete');
    assert.equal(ctl.status().manualForce.attempts, 2);
    assert.equal(ctl.status().loop.confirmedEnters, 1);
    tick();
    assert.deepEqual(order,
      ['exit:tq_manual_force_exit_first', 'challenge', 'refresh', 'direct:2011,1'],
      'verified inside: no retry');
  } finally { Date.now = realNow; }
});

test('direct entry false x3: no attempt eaten, native panel armed', async () => {
  const realNow = Date.now; let now = realNow(); Date.now = () => now;
  try {
    const { ctl, order, tick } = await loadCtl({
      scope: { kind: 'COMMON', inside: false, current: 2996, proof: null },
      mission: false, common: true,
      directImpl: () => false,
      exitImpl: ({ setMap }) => { setMap(1002); return { ok: true }; },
    });
    ctl.start({ manual: true });
    now += 11000; tick();
    tick(); tick();
    assert.equal(order.filter(x => x.startsWith('direct:')).length, 1,
      'direct false retries spaced >=3s, waiting ticks are not rejects');
    assert.equal(ctl.status().manualForce.directRejects, 1);
    now += 3000; tick(); now += 3000; tick();
    assert.equal(order.filter(x => x.startsWith('direct:')).length, 3);
    assert.match(ctl.status().manualForce.lastDeny,
      /manual_tq_direct_entry_rejected:2011:1/);
    assert.equal(ctl.status().manualForce.attempts, 1,
      'false direct sends nothing, eats no attempt');
    assert.equal(ctl.status().manualForce.directRejects, 3);
    assert.equal(ctl.status().manualForce.nativePanel.next, true,
      'direct rejects exhausted arms native panel before give-up');
    const panelOrder = mockNativePanel();
    tick();
    assert.deepEqual(panelOrder, ['open:46'],
      'panel opens next tick, no exit-first burn');
    assert.match(ctl.status().reason, /manual_tq_native_panel_open_sent:46/);
    delete globalThis._j; delete globalThis._Sa;
  } finally { Date.now = realNow; }
});

/* Live 2026-12-26 08:51-08:52 build eace65ffe481: head
 * nativePanel:0/0/- trueCommon:no socket:open futile:2992, bấm TQ
 * awaiting_map_change:2992 -> direct_entry_waiting_retry ->
 * direct_entry_rejected:2011:1 -> give_up exit_first_timeout:
 * no_map_change:2992, att 1 exit 5 direct 1/3. Panel only armed
 * at att 3, window burned before att 3. Direct rejects exhausted
 * (att 1) must arm panel and open fc46 next tick. */
test('live chain att1 direct rejects exhausted: native_panel_open_sent:46', async () => {
  const realNow = Date.now; let now = realNow(); Date.now = () => now;
  try {
    const panelOrder = mockNativePanel();
    const { ctl, order, tick } = await loadCtl({
      scope: { kind: 'COMMON', inside: false, current: 2992, proof: null },
      mission: false, common: true, mapTypes: { 2992: 135 },
      directImpl: () => false,
      exitImpl: () => ({ ok: true, reason: 'requested' }),
    });
    ctl.start({ manual: true });
    now += 11000; tick(); // exit no-change futile -> direct false 1
    now += 3000; tick(); now += 3000; tick(); // direct false 2, 3
    assert.equal(ctl.status().manualForce.directRejects, 3);
    assert.equal(ctl.status().manualForce.nativePanel.next, true);
    assert.match(ctl.status().reason,
      /manual_tq_direct_entry_rejected:2011:1_retry_native_panel/);
    tick();
    assert.deepEqual(panelOrder, ['open:46']);
    assert.match(ctl.status().reason, /manual_tq_native_panel_open_sent:46/);
    assert.equal(ctl.status().manualForce.giveUpReason, null,
      'no give-up before panel tried');
    delete globalThis._j; delete globalThis._Sa;
  } finally { Date.now = realNow; }
});

test('event holder blocks direct entry: no rqEtScene sent', async () => {
  const realNow = Date.now; let now = realNow(); Date.now = () => now;
  try {
    let holder = null;
    const { ctl, order, tick } = await loadCtl({
      scope: { kind: 'COMMON', inside: false, current: 2996, proof: null },
      mission: false, common: true,
      sceneReason: () => holder,
      exitImpl: () => ({ ok: true, reason: 'requested' }),
    });
    ctl.start({ manual: true });
    assert.deepEqual(order, ['challenge']);
    holder = 'opening event chien_tuyen (21:30)';
    now += 11000; tick();
    assert.deepEqual(order, ['challenge'],
      'event reservation blocks direct entry too (event-first)');
    assert.match(ctl.status().manualForce.lastDeny, /scene_busy:opening event/);
    holder = null; tick();
    assert.deepEqual(order, ['challenge', 'refresh', 'direct:2011,1'],
      'direct retries once event lease clears');
  } finally { Date.now = realNow; }
});

/* Live 2026-12-26 08:15-08:18: build 23d11312409f, exit-first
 * awaiting_map_change:1007 landing 1007/common, att 3 exit 2 giveUp
 * no_verified_entry, direct_entry_sent never seen. Farm hopping
 * flips foreign between press and reject tick. */
test('live chain 1007/common: exit awaiting, press reject foreign, direct sent', async () => {
  const realNow = Date.now; let now = realNow(); Date.now = () => now;
  try {
    const scope = { kind: 'THIEN_QUAN', inside: true, current: 2996, proof: null };
    const { ctl, order, tick } = await loadCtl({
      scope, mission: true, common: false, mapTypes: { 1007: 1007 },
      exitImpl: ({ scene, util, setMap }) => {
        scene.isInMission = false; util.isCommonScene = true; setMap(1007);
        scope.kind = 'COMMON'; scope.inside = false; scope.current = 1007;
        return { ok: true, reason: 'requested' };
      },
    });
    ctl.start({ manual: true });
    assert.deepEqual(order, ['exit:tq_manual_force_exit_first']);
    tick();
    assert.deepEqual(order, ['exit:tq_manual_force_exit_first', 'challenge'],
      'exit lands 1007/common, press sent');
    assert.equal(ctl.status().manualForce.exitFirst.landing.map, 1007);
    assert.equal(ctl.status().manualForce.exitFirst.landing.common, true);
    // Farm hops into a foreign boss instance before reject tick.
    globalThis._Ba._$a._yo.ins.isInMission = true;
    globalThis._Ba._$a.SceneUtil.isCommonScene = false;
    now += 11000; tick();
    assert.deepEqual(order,
      ['exit:tq_manual_force_exit_first', 'challenge',
       'exit:tq_manual_force_exit_first'],
      'reject arms direct, foreign landing exits to true-common first');
    tick();
    assert.deepEqual(order,
      ['exit:tq_manual_force_exit_first', 'challenge',
       'exit:tq_manual_force_exit_first', 'refresh', 'direct:2011,1'],
      'direct sends once back on true-common');
    assert.match(ctl.status().reason, /manual_tq_direct_entry_sent:2011:1/);
    assert.equal(ctl.status().manualForce.directEntries, 1);
    assert.equal(ctl.status().manualForce.directTried, true);
  } finally { Date.now = realNow; }
});

/* Live 2026-12-26 08:20-08:22: build eba5d8bd0d35, direct
 * rqEtScene(2011,curLv) sent 2x rejects 0, never entered, att 5
 * exit 5 giveUp. 2011 is the scene (curSceneId inside TQ), curLv
 * is server copy stage level, not a floor arg. Direct is now
 * rqEtScene(2011,1) after one getCopyTianguan refresh, with the
 * native checkEnterScene gate named when it denies. */
test('direct native denied: named reject, no send, refresh once, args in status', async () => {
  const realNow = Date.now; let now = realNow(); Date.now = () => now;
  try {
    const { ctl, order, tick } = await loadCtl({
      scope: { kind: 'COMMON', inside: false, current: 2997, proof: null },
      mission: false, common: true, mapTypes: { 2997: 135 },
      checkEnter: () => false,
      exitImpl: ({ setMap }) => { setMap(1002); return { ok: true }; },
    });
    ctl.start({ manual: true });
    tick();
    now += 11000; tick();
    assert.deepEqual(order,
      ['exit:tq_manual_force_exit_first', 'challenge', 'refresh'],
      'copy refresh once, native gate denies before any rqEtScene');
    assert.match(ctl.status().reason,
      /manual_tq_direct_entry_native_denied:2011:1/);
    assert.equal(ctl.status().manualForce.directArgs, '2011:1');
    assert.equal(ctl.status().manualForce.directEntries, 0);
    assert.equal(ctl.status().manualForce.directRejects, 1);
    now += 3000; tick(); now += 3000; tick();
    assert.equal(order.filter(x => x === 'refresh').length, 1,
      'refresh once per manual window');
    assert.equal(ctl.status().manualForce.directRejects, 3);
    assert.equal(ctl.status().manualForce.nativePanel.next, true,
      'direct native denies exhausted arms native panel');
    const panelOrder = mockNativePanel();
    tick();
    assert.deepEqual(panelOrder, ['open:46']);
    delete globalThis._j; delete globalThis._Sa;
  } finally { Date.now = realNow; }
});

test('source pins: direct mode arg, refresh, native gate, head directArgs', () => {
  const src11 = fs.readFileSync(path.join(ROOT,
    'esm/modules/11-auto-tianquan.mjs'), 'utf8');
  const src43 = fs.readFileSync(path.join(ROOT,
    'esm/modules/43-context-brain.mjs'), 'utf8');
  assert.match(src11, /rpc\.rqEtScene\(mapId,1\)/);
  assert.doesNotMatch(src11, /rqEtScene\(mapId,Number\(gate\.m\.curLv\)\)/);
  assert.match(src11, /getCopyTianguan/);
  assert.match(src11, /checkEnterScene\(mapId,false\)/);
  assert.match(src11, /manual_tq_direct_entry_native_denied:/);
  assert.match(src43, /directArgs:/);
});

/* Live 2026-12-26 08:26-08:29 build 14b1a4f87ac5: map
 * unknown_scene_2999_type_35 #2999 [common], press rejected ->
 * ReqEnterScene 0 1 -> direct ReqEnterScene 2011 1 -> game
 * 'mapId:2011 is repeat' -> ReqEnterScene 0 1 -> CONTEXT still
 * 2999 -> give_up. Entry state intoSce/_hut=2011, live 2999. */
test('live chain 2999/t35 repeat: freeze, exit true-common, reset, direct verified', async () => {
  const realNow = Date.now; let now = realNow(); Date.now = () => now;
  try {
    const scope = { kind: 'COMMON', inside: false, current: 2999, proof: null };
    const { ctl, order, tick } = await loadCtl({
      scope, mission: false, common: true, mapTypes: { 2999: 35 },
      entryId: 2011, lastTarget: 2011,
      directImpl: a => {
        if (a === 1002) { // reset reenter clears repeat entry state
          globalThis._Ba._$a._yo.ins.intoSce = [1002];
          globalThis._Ba._sst._Cht.inst._hut = 1002;
        }
        return true;
      },
      exitImpl: ({ setMap }) => { setMap(1002); scope.current = 1002;
        return { ok: true, reason: 'requested' }; },
    });
    ctl.start({ manual: true });
    assert.deepEqual(order, ['exit:tq_manual_force_exit_first'],
      'no press/direct from stage map 2999, freeze exit-first');
    assert.equal(ctl.status().manualForce.freeze, true);
    assert.equal(ctl.status().manualForce.entryState.repeat, 2011);
    tick(); // lands 1002 true-common, challenge press
    assert.deepEqual(order, ['exit:tq_manual_force_exit_first', 'challenge']);
    assert.equal(ctl.status().manualForce.trueCommon, true);
    now += 11000; tick(); // reject -> direct armed, repeat -> reset
    assert.deepEqual(order,
      ['exit:tq_manual_force_exit_first', 'challenge', 'direct:1002,1'],
      'repeat entry state reset by reentering true-common map, no 2011 repeat send');
    assert.match(ctl.status().reason,
      /manual_tq_entry_state_reset:1002:repeat:2011/);
    assert.equal(ctl.status().manualForce.directResets, 1);
    assert.equal(ctl.status().manualForce.entryState.repeat, null);
    tick(); // direct now sends
    assert.deepEqual(order,
      ['exit:tq_manual_force_exit_first', 'challenge', 'direct:1002,1',
       'refresh', 'direct:2011,1']);
    assert.match(ctl.status().reason, /manual_tq_direct_entry_sent:2011:1/);
    scope.kind = 'THIEN_QUAN'; scope.inside = true; scope.proof = 'stage_boss';
    scope.current = 2999;
    globalThis._C._Mn._Cn.currentID = 2999;
    globalThis._Ba._$a._yo.ins.isInMission = true;
    globalThis._Ba._$a.SceneUtil.isCommonScene = false;
    tick();
    assert.equal(ctl.status().manualForce.active, false, 'verified inside TQ');
    assert.equal(ctl.status().manualForce.freeze, false);
    assert.equal(ctl.status().loop.confirmedEnters, 1);
  } finally { Date.now = realNow; }
});

test('source pins: freeze, trueCommon, repeat reset, head fields', () => {
  const src11 = fs.readFileSync(path.join(ROOT,
    'esm/modules/11-auto-tianquan.mjs'), 'utf8');
  const src02 = fs.readFileSync(path.join(ROOT,
    'esm/modules/02-scene.mjs'), 'utf8');
  const src43 = fs.readFileSync(path.join(ROOT,
    'esm/modules/43-context-brain.mjs'), 'utf8');
  assert.match(src11, /__KVPV_TQ_MANUAL_FREEZE_UNTIL/);
  assert.match(src11, /manual_tq_direct_entry_waiting_true_common:/);
  assert.match(src11, /manual_tq_entry_state_reset:/);
  assert.match(src11, /manual_tq_direct_entry_repeat:/);
  assert.match(src02, /Number\(args\[0\]\)!==Number\(W\._C\?\._Mn\?\._Cn\?\.currentID\)/,
    'same-map reset reenter exempt from manual-force hold');
  assert.match(src43, /freeze:/);
  assert.match(src43, /trueCommon:/);
  assert.match(src43, /repeat:/);
});

/* Live 2026-12-26 08:35-08:37: build 3f278638091b freeze:on
 * trueCommon:no repeat:- exit_throttle/native_throttled, give-up
 * exit_first_timeout:exit_first_denied:error:WebSocket not open,
 * att 0 exit 0. Native exit send threw on closed socket, charged
 * failed-exit, throttle ate window. */
test('socket closed: wait + bounded reconnect, no budget, exit after open', async () => {
  const realNow = Date.now; let now = realNow(); Date.now = () => now;
  try {
    const socket = { readyState: 3, reconnects: 0,
      reconnect() { this.reconnects++; } };
    const { ctl, order, tick } = await loadCtl({
      scope: { kind: 'THIEN_QUAN', inside: true, current: 2999, proof: null },
      mission: false, common: true, mapTypes: { 2999: 35 }, socket,
      exitImpl: ({ scene, util, setMap }) => {
        scene.isInMission = false; util.isCommonScene = true; setMap(1001);
        return { ok: true, reason: 'requested' }; },
    });
    ctl.start({ manual: true });
    assert.match(ctl.status().reason,
      /manual_tq_exit_first_waiting:socket_closed:3:reconnect_sent/);
    assert.equal(socket.reconnects, 1);
    assert.equal(ctl.status().manualForce.exitFirst.count, 0,
      'socket wait eats no failed-exit budget');
    assert.equal(ctl.status().manualForce.socket.open, false);
    now += 4000; tick();
    assert.equal(socket.reconnects, 1, 'reconnect spaced 10s, not per tick');
    now += 7000; tick();
    assert.equal(socket.reconnects, 2, 'bounded reconnect retry in window');
    socket.readyState = 1; tick();
    assert.deepEqual(order.filter(x => x.startsWith('exit:')),
      ['exit:tq_manual_force_exit_first'], 'exit sends once socket open');
    assert.equal(ctl.status().manualForce.socket.open, true);
    tick();
    assert.deepEqual(order.filter(x => x === 'challenge'), ['challenge'],
      'press after exit lands true-common');
  } finally { Date.now = realNow; }
});

test('exit throws WebSocket not open: waiting, no budget eaten', async () => {
  const realNow = Date.now; let now = realNow(); Date.now = () => now;
  try {
    const socket = { readyState: 1, reconnects: 0,
      reconnect() { this.reconnects++; this.readyState = 0; } };
    let exits = 0;
    const { ctl, tick } = await loadCtl({
      scope: { kind: 'THIEN_QUAN', inside: true, current: 2999, proof: null },
      mission: false, common: true, mapTypes: { 2999: 35 }, socket,
      exitImpl: ({ scene, util, setMap }) => {
        exits++;
        if (exits === 1) { socket.readyState = 3;
          return { ok: false, reason: 'error:WebSocket not open' }; }
        scene.isInMission = false; util.isCommonScene = true; setMap(1001);
        return { ok: true, reason: 'requested' }; },
    });
    ctl.start({ manual: true });
    assert.match(ctl.status().reason, /socket_closed:3/);
    assert.equal(ctl.status().manualForce.exitFirst.count, 0);
    assert.equal(socket.reconnects, 1, 'reconnect triggered by send failure');
    socket.readyState = 1; now += 4000; tick();
    assert.equal(ctl.status().manualForce.exitFirst.sent, 1);
  } finally { Date.now = realNow; }
});

test('source pin: panel head shows socket state', () => {
  const brain43 = fs.readFileSync(
    path.join(ROOT, 'esm/modules/43-context-brain.mjs'), 'utf8');
  assert.match(brain43, /socket:'\+\(mf\.socket\?\(mf\.socket\.open\?'open':'closed'\)/,
    'head socket:open/closed');
});

/* Live 2026-12-26 08:39-08:42: build 4ac728987089 socket:open
 * trueCommon:no repeat:-, exit_first_sent ->
 * awaiting_map_change:2999 -> give_up no_map_change:2999,
 * att 0 exit 3 direct 0/0, landing 2999/common/135. Exit from the
 * stage map never moves it; direct waiting true-common never arms. */
test('live chain 2999/t135 socket open: exit no_map_change -> direct sent', async () => {
  const realNow = Date.now; let now = realNow(); Date.now = () => now;
  try {
    const socket = { readyState: 1, reconnect() {} };
    const { ctl, order, tick } = await loadCtl({
      scope: { kind: 'COMMON', inside: false, current: 2999, proof: null },
      mission: false, common: true, mapTypes: { 2999: 135 }, socket,
      exitImpl: () => ({ ok: true, reason: 'requested' }), // never moves
    });
    ctl.start({ manual: true });
    assert.deepEqual(order, ['exit:tq_manual_force_exit_first'],
      'exit-first from stage map, no press/direct yet');
    assert.equal(ctl.status().manualForce.socket.open, true);
    assert.equal(ctl.status().manualForce.trueCommon, false);
    now += 11000; tick(); // awaiting timeout, still 2999 -> direct
    assert.deepEqual(order,
      ['exit:tq_manual_force_exit_first', 'refresh', 'direct:2011,1'],
      'futile stage exit arms direct same tick, no second exit');
    assert.match(ctl.status().reason,
      /manual_tq_direct_entry_sent:2011:1:from_futile_stage:2999/);
    assert.equal(ctl.status().manualForce.exitFirst.futileMap, 2999);
    assert.equal(ctl.status().manualForce.exitFirst.landing.map, 2999);
    assert.equal(ctl.status().manualForce.exitFirst.landing.type, 135);
    assert.equal(ctl.status().manualForce.directEntries, 1);
    assert.equal(ctl.status().manualForce.attempts, 1);
  } finally { Date.now = realNow; }
});

test('futile stage + repeat: reset reenters stage map, then direct', async () => {
  const realNow = Date.now; let now = realNow(); Date.now = () => now;
  try {
    const { ctl, order, tick } = await loadCtl({
      scope: { kind: 'COMMON', inside: false, current: 2999, proof: null },
      mission: false, common: true, mapTypes: { 2999: 35 },
      entryId: 2011, lastTarget: 2011,
      directImpl: a => {
        if (a === 2999) { // reset reenter clears repeat entry state
          globalThis._Ba._$a._yo.ins.intoSce = [2999];
          globalThis._Ba._sst._Cht.inst._hut = 2999;
        }
        return true;
      },
      exitImpl: () => ({ ok: true, reason: 'requested' }),
    });
    ctl.start({ manual: true });
    now += 11000; tick();
    assert.deepEqual(order, ['exit:tq_manual_force_exit_first', 'direct:2999,1'],
      'repeat reset reenters futile stage map, no 2011 repeat send');
    assert.match(ctl.status().reason,
      /manual_tq_entry_state_reset:2999:repeat:2011/);
    tick(); // direct owns tick, no exit again on futile map
    assert.deepEqual(order,
      ['exit:tq_manual_force_exit_first', 'direct:2999,1', 'refresh',
       'direct:2011,1']);
    assert.match(ctl.status().reason,
      /manual_tq_direct_entry_sent:2011:1:from_futile_stage:2999/);
  } finally { Date.now = realNow; }
});

test('source pin: panel head shows futile stage route', () => {
  const brain43 = fs.readFileSync(
    path.join(ROOT, 'esm/modules/43-context-brain.mjs'), 'utf8');
  assert.match(brain43, /futile:'\+\(mf\.exitFirst\?\.futileMap/,
    'head futile:<map|->');
});

test('source pin: panel head shows nativePanel state', () => {
  const brain43 = fs.readFileSync(
    path.join(ROOT, 'esm/modules/43-context-brain.mjs'), 'utf8');
  assert.match(brain43, /nativePanel:'\+\(mf\.nativePanel\?\.opens/,
    'head nativePanel:opens/clicks/next|tried|-');
  const scene02 = fs.readFileSync(
    path.join(ROOT, 'esm/modules/02-scene.mjs'), 'utf8');
  assert.match(scene02, /Number\(args\[0\]\)===46&&Date\.now\(\)<Number\(W\.__KVPV_TQ_MANUAL_FORCE_UNTIL/,
    'fc46 open passes panel arbiter in manual TQ window');
});

/* Live 2026-12-26 09:18 hand click 'Vuot ai' Ai 10103: panel
 * vanished, no TQ entry, farm resumed. Native panel challenge dies
 * on the same repeat/instance gate as press/direct, so bot panel
 * flow must clean entry state (exit true-common / repeat reset)
 * before clicking, not click into the refusal. */
test('native panel: repeat state reset before open/click', async () => {
  const realNow = Date.now; let now = realNow(); Date.now = () => now;
  try {
    const panelOrder = mockNativePanel();
    let resets = 0;
    const { ctl, order, tick } = await loadCtl({
      scope: { kind: 'COMMON', inside: false, current: 1001, proof: null },
      mission: false, common: true, entryId: 2011, lastTarget: 2011,
      directImpl: a => {
        if (a === 1001 && ++resets === 2) { // panel reset clears repeat
          globalThis._Ba._$a._yo.ins.intoSce = [1001];
          globalThis._Ba._sst._Cht.inst._hut = 1001;
        }
        return true;
      },
      exitImpl: () => ({ ok: true, reason: 'requested' }),
    });
    ctl.start({ manual: true });
    now += 11000; tick(); // press reject -> direct -> repeat reset 1 (no clear)
    assert.match(ctl.status().reason, /manual_tq_entry_state_reset:1001:repeat:2011/);
    now += 4000; tick(); tick(); tick(); // repeat rejects x3 -> arm panel
    assert.equal(ctl.status().manualForce.nativePanel.next, true);
    tick(); // panel flow resets repeat before opening panel
    assert.match(ctl.status().reason,
      /manual_tq_native_panel_entry_state_reset:1001:repeat:2011/);
    assert.deepEqual(panelOrder, [], 'no panel open/click into repeat refusal');
    assert.equal(resets, 2);
    now += 4000; tick();
    assert.deepEqual(panelOrder, ['open:46'], 'panel opens after reset');
    now += 4000; tick();
    assert.deepEqual(panelOrder, ['open:46', 'click:challenge']);
    assert.match(ctl.status().reason, /manual_tq_native_panel_click_sent:/);
    delete globalThis._j; delete globalThis._Sa;
  } finally { Date.now = realNow; }
});

test('range 300-310 restored in panel + native panel click exempt from hold (Abigail 09:27)', () => {
  const brain43 = fs.readFileSync(path.join(ROOT,'esm/modules/43-context-brain.mjs'),'utf8');
  assert.match(brain43,/MODULE_FILE_ALIAS=\{'09-range-keeper310':'KVPV_RANGE_KEEP310','84-basic310-universal':'KVPV_BASIC310_UNIVERSAL'\}/);
  assert.match(brain43,/m\.name===MODULE_FILE_ALIAS\[f\]/,'no FILE_ duplicate unsupported range rows');
  assert.match(brain43,/vòng 305 TQ\/Linh Lung\/Phù Văn · 310 map thường/);
  assert.match(brain43,/function rangeDefaultOn\(\)/,'range default on helper');
  assert.match(brain43,/__rangeDefaultBuild/,'force-on once per build clears stale explicit off');
  assert.match(brain43,/rangeDefaultOn\(\);\n    for\(const ms of \[1500,4000,10000\]\)/,'mount early-return + 43-before-84 init retries');
  const basic84 = fs.readFileSync(path.join(ROOT,'esm/modules/84-basic310-universal.mjs'),'utf8');
  assert.match(basic84,/function start\(\)\{S\.enabled=true/,'84 start() so bulk-off/on recovers');
  assert.match(basic84,/Object\.freeze\(\{status,tick,stop,start\}\)/);
  const keeper09 = fs.readFileSync(path.join(ROOT,'esm/modules/09-range-keeper310.mjs'),'utf8');
  assert.match(keeper09,/W\.KVPV_RANGE_KEEP310=freezeObj\(\{tick,start,stop,status,statusLite\}\)/);
  assert.match(keeper09,/^start\(\);/m,'keeper auto-starts at init');
  const tq11 = fs.readFileSync(path.join(ROOT,'esm/modules/11-auto-tianquan.mjs'),'utf8');
  assert.match(tq11,/__KVPV_TQ_NATIVE_PANEL_CLICK_UNTIL=now\+20000/);
  assert.match(tq11,/__KVPV_TQ_MANUAL_FORCE_UNTIL=0;W\.__KVPV_TQ_MANUAL_FREEZE_UNTIL=0/,'stale guard hold passes during click window');
  assert.match(tq11,/_retry_native_panel_click/,'second bounded native click after pending reject');
  const scene02 = fs.readFileSync(path.join(ROOT,'esm/modules/02-scene.mjs'),'utf8');
  assert.match(scene02,/tqNativePanelClick=Date\.now\(\)<Number\(W\.__KVPV_TQ_NATIVE_PANEL_CLICK_UNTIL/);
  assert.match(scene02,/!isBigEvent&&!tqNativePanelClick/,'hold exempts native panel entry');
  assert.match(scene02,/via==='rqEtScene'&&!tqNativePanelClick/,'arbiter exempts native panel entry');
});

test('native click from common: labelled button not ancestor, auto cleared, reject cond named', async () => {
  // Live 2026-12-26 09:42-09:44 build 7ee9071831e7: npClick
  // 1007/t10/common, nativePanel 1/2, give-up
  // still_foreign_instance_give_up:native_panel_clicked. Scoring
  // let the button parent (propagated dist-1) outrank the Laya
  // Button itself (own label + text child); auto=true left by
  // press/direct made the handler auto write a same-value no-op;
  // bare still_foreign named no map/type.
  const realNow = Date.now;
  let now = realNow();
  Date.now = () => now;
  try {
    let panelOpen = false; const panelOrder = [];
    const leaf = { visible: true, text: 'Vượt ải',
      event: () => panelOrder.push('click:leaf') };
    const btn = { visible: true, label: 'Vượt ải', _childs: [leaf],
      event: () => panelOrder.push('click:btn') };
    const parent = { visible: true, _childs: [btn],
      event: () => panelOrder.push('click:parent') };
    btn.parent = parent;
    globalThis._Sa = { getWindowCfgByFcId: fc => fc === 46 ? [19] : null };
    globalThis._j = { ins: {
      isOpened: id => id === 19 && panelOpen,
      openByActionId: fc => { panelOrder.push('open:' + fc); panelOpen = true; },
      getPanelById: id => id === 19 && panelOpen
        ? { _childs: [parent] } : null,
      close: () => { panelOpen = false; },
    } };
    const scope = { kind: 'THIEN_QUAN', inside: true, current: 2993, proof: null };
    let sceneRef = null, utilRef = null, setMapRef = null;
    const { ctl, model, tick } = await loadCtl({
      scope, mission: true, common: false, mapTypes: { 1007: 10 },
      exitImpl: ({ scene, util, setMap }) => {
        sceneRef = scene; utilRef = util; setMapRef = setMap;
        return { ok: false, reason: 'native_denied' };
      },
    });
    ctl.start({ manual: true }); // exit-first denied x3 arms panel
    for (let i = 0; i < 4; i++) { now += 4000; tick(); }
    assert.deepEqual(panelOrder, ['open:46']);
    // Actor now on true-common 1007/t10, as live npClick showed.
    sceneRef.isInMission = false; utilRef.isCommonScene = true;
    setMapRef(1007);
    scope.kind = 'COMMON'; scope.inside = false; scope.current = 1007;
    model.auto = true; // press/direct left native auto on
    now += 4000; tick(); // scan + click chain
    assert.deepEqual(panelOrder,
      ['open:46', 'click:btn', 'click:parent'],
      'button itself dispatched, not only its ancestor container');
    const cs = ctl.status().manualForce.nativePanel.clickState;
    assert.equal(cs.live, 1007); assert.equal(cs.type, 10);
    assert.equal(cs.common, true);
    assert.equal(cs.autoBefore, true);
    assert.equal(cs.autoCleared, true,
      'auto cleared so handler write is a real transition');
    assert.equal(model.auto, false);
    // Reject tick: mission flipped, cond must name map/type/state.
    sceneRef.isInMission = true; utilRef.isCommonScene = false;
    now += 11000; tick(); // pending reject, cond named in lastDeny
    assert.equal(
      ctl.status().manualForce.nativePanel.clickState.rejectCond,
      'still_foreign_instance:1007/t10/mission/foreign');
    assert.equal(ctl.status().manualForce.nativePanel.next, false,
      'panel click failed, tick handed back to press/direct route');
    assert.equal(ctl.status().manualForce.nativePanel.clicks, 1,
      'no immediate click 2 stealing the direct route');
  } finally { Date.now = realNow; delete globalThis._j; delete globalThis._Sa; }
});
