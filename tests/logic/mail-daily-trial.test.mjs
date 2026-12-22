/* Offline: mail quick-receive recovery + daily-trial entry refusal.
 * Mail: claimable states 0/1 only, server-reject/timeout backoff with a
 * 3-attempt cap honoring the blocked signature, stale getAttach refresh +
 * one clear after ~90s unchanged, split waiting reasons, lastFailure.
 * Trial: rqEtScene return read (false = entry_refused_native, sent key not
 * burned, backoff + cap 3), first ACK timeout unburns + 30s retry,
 * candidates excludeReason, no-action reason names first remaining dungeon,
 * bounded Pho Ban scroll recovery that never fights user UI.
 *   node --test tests/logic/mail-daily-trial.test.mjs
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const ROOT = path.resolve(fileURLToPath(new URL('../..', import.meta.url)));
const ACTOR = '12345';
let now = Date.UTC(2026, 11, 17, 3, 0, 0); // 10:00 VN
Date.now = () => now;
const advance = ms => { now += ms; };
let seq = 0, timers = [], diag = [];

globalThis.window = globalThis;
globalThis.__KVPV_OWN_ACTOR_ID = ACTOR;
globalThis.__KVPV_UNIVERSAL_HALTED = false;
globalThis.__KVPV_USER_UI_UNTIL = 0;
globalThis.setInterval = (fn, ms) => { timers.push({ fn, ms }); return timers.length; };
globalThis.clearInterval = () => {};
globalThis.setTimeout = (fn, ms) => { timers.push({ fn, ms, timeout: true }); return timers.length; };
globalThis.clearTimeout = () => {};
globalThis.KVPV = { core: { scene: { status: () => ({ owner: null }), acquire: () => true, release: () => {}, renew: () => {} } } };
globalThis.KVPV_V1 = { timers: { setInterval: globalThis.setInterval, clearInterval: () => {}, setTimeout: globalThis.setTimeout, clearTimeout: () => {} }, diagnostics: { record: e => diag.push(String(e?.message || e)) } };
globalThis.KVPV_CONFIRM_POPUPS = { beforeTask: () => false };
globalThis.KVPV_EVENT_PRIORITY = { hold: () => false };
globalThis.KVPV_DAILY = { config: {}, quickState: () => ({ running: true, job: 'rảnh' }), redDotTick: () => ({}), tuVuotCanRun: () => true, tuVuotProgressTick: () => {}, tuVuotIdle: () => true };
globalThis.KVPV_DAILY_CLOCK = { key: () => '2026-12-17' };
globalThis.KVPV_ENTRY_POLICY = {};
globalThis.KVPV_QUEST_PRIORITY = { blocks: () => false };
globalThis.KVPV_PROGRESS_PLANNER = { materialDungeon: () => null };
globalThis.KVPV_EQUIPMENT_TREASURE = { materialDungeon: () => null };
globalThis.KVPV_SPENDING_POLICY = { allowKNB: false };
globalThis.KVPV_BOSS_TEAM = { priority: () => false };
globalThis.KVPV_FAR_SCOPE = { inside: () => false };
globalThis.KVPV_HITRUN1 = { status: () => ({ running: false }) };

const baseBa = () => ({
  _rJ: { _O$: { ins: { actorId: ACTOR, isDead: false, copper: 0, ingot: 0 } } },
  _$a: { SceneUtil: { isCommonScene: true, curScene: 1 }, _yo: { ins: { isInMission: false } } },
  _Co: { _Mo: { ins: { auto: false } } },
  _cm: { _q3t: { ins: { getHasTeams: () => false, roomId: 0 } }, _vJ: { ins: { isHaveRoom: false } } },
  _of: { _x_t: { ins: { haveTeam: false } } },
  _Ic: { _aQ: { ins: { getBagLeftNumById: () => 10 } } },
});
const load = async name => {
  const mod = await import(pathToFileURL(path.join(ROOT, 'esm/modules', name)).href + '?v=' + (++seq));
  timers = []; mod.initialize();
};

// ---------- daily trial ----------
const trialRow = (level = 5, remaining = 1) => { const r = []; r[1] = level; r[6] = remaining; r[8] = 0; r[10] = 0; return r; };
function trialSetup({ rows, returns, open, lockAllowed = null, panel = null }) {
  const calls = [];
  class PhoBanPanel {}
  let panelInst = null;
  if (panel) {
    panelInst = new PhoBanPanel();
    panelInst.parent = {}; panelInst.visible = true; panelInst.p_ls = panel;
  }
  globalThis.KVPV_RED_DOT_MODULE = { ownsProgression: () => true };
  delete globalThis.KVPV_DAILY_TRIAL;
  globalThis._Ba = { ...baseBa(),
    _sst: { _ist: { inst: { timesTab: rows } },
      _Cht: { inst: { rqEtScene: (...a) => { calls.push(a); return returns.length ? returns.shift() : true; }, getCpTimes: () => {} } } },
    _Do: { _Ho: { inst: open || { getFcNdShow: () => true, getFcIsOpen: () => true } } },
    _B_t: { _P_t: PhoBanPanel },
    _zIt: { _FIt: { ins: { taskInfo: [999] } } } };
  globalThis._ft = {
    DungTaskLock: { ins: { isLockTask: () => lockAllowed !== null, getCfgByTaskId: () => [0, lockAllowed] } },
    _Y4n: { ins: { openTable: panelInst ? { 1: panelInst } : {}, getPanelById: () => panelInst, getDialogById: () => null } },
  };
  globalThis.__KVPV_USER_UI_UNTIL = 0;
  return calls;
}

test('trial: rqEtScene false refuses without burning sent, backoff, scroll recovery deferred by user UI', async () => {
  const scrolls = [];
  const list = { array: [[2061], [2051], [2721]], startIndex: 2, scrollBar: { value: 400 },
    scrollTo(i) { scrolls.push(i); this.startIndex = i; this.scrollBar.value = i * 200; } };
  const calls = trialSetup({ rows: { 2051: trialRow() }, returns: [false, true, true], panel: list });
  await load('20-daily-trial.mjs');
  const api = globalThis.KVPV_DAILY_TRIAL;
  let st = api.status();
  assert.equal(calls.length, 1);
  assert.equal(st.reason, 'entry_refused_native');
  assert.equal(st.pending, null);
  assert.equal(st.dungeons[0].sent, false, 'sent key not burned on native refusal');
  assert.equal(st.dungeons[0].attempts, 1);
  assert.equal(st.dungeons[0].nextRetryAt, now + 30000);
  assert.equal(st.dungeons[0].excludeReason, 'entry_backoff');
  assert.equal(st.lastFailure.reason, 'entry_refused_native');
  assert.equal(st.lastFailure.snapshot.panelOpen, true);
  assert.ok(st.history.some(h => h.event === 'entry_refused_native' && h.detail.id === 2051), 'snapshot noted');
  assert.ok(st.pendingScroll, 'scroll recovery queued');

  // User using UI: never fight it.
  globalThis.__KVPV_USER_UI_UNTIL = now + 10000;
  advance(4000); api.sync();
  assert.deepEqual(scrolls, [], 'no scroll while user uses UI');
  assert.match(api.status().reason, /^no_available_challenge:2051:entry_backoff$/);

  globalThis.__KVPV_USER_UI_UNTIL = 0;
  advance(1000); api.sync();
  assert.deepEqual(scrolls, [1], 'scrollTo target index by data[0]===id');
  st = api.status();
  assert.equal(st.lastScroll.before.startIndex, 2);
  assert.equal(st.lastScroll.after.startIndex, 1);
  advance(1000); api.sync();
  assert.deepEqual(scrolls, [1], 'scroll once per signature');

  // Backoff over: retry sends (true) and burns sent + pending.
  advance(25000); api.sync();
  st = api.status();
  assert.equal(calls.length, 2);
  assert.equal(st.reason, 'request_sent_not_yet_confirmed');
  assert.equal(st.dungeons[0].sent, true);
  assert.equal(st.pending.attempt, 2);

  // First ACK timeout: unburn + 30s retry.
  advance(25001); api.sync();
  st = api.status();
  assert.equal(st.reason, 'ENTRY-ACK-TIMEOUT-RETRY-30S');
  assert.equal(st.dungeons[0].sent, false, 'first timeout unburns sent');
  assert.equal(st.dungeons[0].nextRetryAt, now + 30000);
  assert.equal(st.lastFailure.reason, 'entry_ack_timeout');

  advance(30001); api.sync();
  assert.equal(calls.length, 3, 'retry after timeout backoff');
  assert.equal(api.status().pending.attempt, 3);

  // Second timeout: sent stays burned.
  advance(25001); api.sync();
  st = api.status();
  assert.equal(st.reason, 'ENTRY-ACK-TIMEOUT');
  assert.equal(st.dungeons[0].sent, true);
  advance(200000); api.sync();
  assert.equal(calls.length, 3, 'no further sends');
  api.stop();
});

test('trial: refused attempts cap at 3 with 30s/120s backoff', async () => {
  const calls = trialSetup({ rows: { 2051: trialRow() }, returns: [false, false, false, false] });
  await load('20-daily-trial.mjs');
  const api = globalThis.KVPV_DAILY_TRIAL;
  assert.equal(calls.length, 1);
  advance(30001); api.sync();
  assert.equal(calls.length, 2);
  assert.equal(api.status().dungeons[0].nextRetryAt, now + 120000);
  advance(60000); api.sync();
  assert.equal(calls.length, 2, '120s backoff honored');
  advance(60001); api.sync();
  assert.equal(calls.length, 3);
  assert.equal(api.status().reason, 'entry_attempt_cap:2051');
  assert.equal(api.status().dungeons[0].excludeReason, 'entry_attempt_cap');
  advance(500000); api.sync();
  assert.equal(calls.length, 3, 'cap is hard');
  api.stop();
});

test('trial: candidates excludeReason per dungeon + no-action names first remaining', async () => {
  const rows = { 2051: trialRow(5, 1), 2061: trialRow(5, 1), 2071: trialRow(5, 1), 2081: trialRow(0, 1), 2301: trialRow(5, 0) };
  trialSetup({ rows, returns: [], lockAllowed: 2081,
    open: { getFcNdShow: f => f !== 22, getFcIsOpen: f => f !== 23 } });
  await load('20-daily-trial.mjs');
  const api = globalThis.KVPV_DAILY_TRIAL;
  const byId = new Map(api.status().dungeons.map(d => [d.id, d.excludeReason]));
  assert.equal(byId.get(2051), 'feature_not_shown');
  assert.equal(byId.get(2061), 'feature_shown_not_open');
  assert.equal(byId.get(2721), 'unknown_times_row');
  assert.equal(byId.get(2071), 'task_locked');
  assert.equal(byId.get(2081), 'invalid_level');
  assert.equal(byId.get(2301), 'no_remaining');
  assert.equal(api.status().reason, 'no_available_challenge:2051:feature_not_shown');
  assert.equal(api.status().firstExcluded.id, 2051);
  api.stop();
});

test('trial: đi hết mọi map roster còn lượt, >2 map liên tiếp (Abigail 2026-12-22)', async () => {
  const ids = [2051, 2061, 2721, 2071, 2081, 2301, 2331, 2321, 2311, 2341];
  const rows = Object.fromEntries(ids.map(id => [id, trialRow(5, 1)]));
  const calls = trialSetup({ rows, returns: [] });
  await load('20-daily-trial.mjs');
  const api = globalThis.KVPV_DAILY_TRIAL;
  assert.equal(api.status().remainingMaps, 10, 'all roster maps have attempts');
  assert.equal(api.status().remainingTotal, 10);
  assert.equal(api.statusLite().remainingMaps, 10);
  assert.equal(api.statusLite().nextActionId, 2061, 'next map after first sent');
  assert.match(api.statusLite().summary, /^trial remaining=10 next=2061 phase=/);
  const scene = globalThis._Ba._$a;
  for (const id of ids) {
    // Entry request for this map was sent on load / after prior return.
    assert.equal(api.status().pending?.id, id, 'pending ' + id);
    // Confirm entry, then return to common scene.
    scene._yo.ins.intoSce = [id]; scene._yo.ins.isInMission = true;
    scene.SceneUtil.isCommonScene = false;
    advance(1000); api.sync();
    assert.equal(api.status().phase, 'FIGHT', 'fight ' + id);
    scene._yo.ins.intoSce = [1]; scene._yo.ins.isInMission = false;
    scene.SceneUtil.isCommonScene = true;
    advance(1000); api.sync(); // RETURN-CONFIRMED, nextAt +1500
    advance(1600); api.sync(); // next map
  }
  assert.deepEqual(calls.map(c => c[0]), ids, 'all 10 roster maps entered in order');
  assert.equal(api.status().entries, 10);
  assert.equal(api.status().returns, 10);
  api.stop();
});

// ---------- mail ----------
const mailRow = (id, state, attach = [[1001, 1]]) => { const r = []; r[0] = id; r[5] = state; r[6] = attach; return r; };
function mailSetup({ rows, getAttach = false }) {
  const counts = { award: 0, del: 0, refresh: 0 };
  const model = { hasEml: true, emlDataShow: rows, getAttach, delEmail: false };
  delete globalThis.KVPV_DAILY_TRIAL;
  delete globalThis.KVPV_RED_DOT_MODULE;
  globalThis._Ba = { ...baseBa(),
    _Xo: { _Ko: { instance: { _Uu: new Map(), getRpKeyState: () => false } } },
    _dYt: { _rpn: { ins: model },
      _pYt: { ins: { getAwardAll: () => { counts.award++; }, oneKeyDelete: () => { counts.del++; }, c_reqEmailCount: () => { counts.refresh++; } } } },
    _Ic: { _aQ: { ins: { getBagLeftNumById: t => ({ 0: 162, 1: 10, 11: 5 })[t] } }, BeiBaoTool: { isShowFusionTip: () => false } } };
  globalThis._ft = {};
  globalThis._et = { getTypeById: () => 0 };
  globalThis.__KVPV_USER_UI_UNTIL = 0;
  diag = [];
  return { counts, model };
}

test('mail: server reject + ack timeout backoff/cap, stale getAttach cleared once, lastFailure snapshot', async () => {
  const { counts, model } = mailSetup({ rows: [mailRow('a', 0), mailRow('b', 1)] });
  await load('01-red-dot-module.mjs');
  const api = globalThis.KVPV_RED_DOT_MODULE;
  api.start();
  let mail = api.status().mail;
  assert.equal(counts.award, 1);
  assert.equal(mail.attempts, 1);
  assert.equal(mail.pending, 'receive');
  assert.equal(model.getAttach, true);

  // Server reply clears getAttach but rows stay claimable = reject/no-op.
  model.getAttach = false;
  advance(1000); api.sync();
  advance(3000); api.sync();
  mail = api.status().mail;
  assert.equal(mail.reason, 'mail_receive_retry_backoff', 'same-tick rerun shows backoff; lastFailure keeps reject cause');
  assert.equal(mail.lastFailure.reason, 'server_rejected_or_noop');
  assert.equal(mail.lastFailure.attempt, 1);
  assert.deepEqual(mail.lastFailure.outstanding, ['a', 'b']);
  assert.equal(mail.lastFailure.getAttach, false);
  assert.equal(mail.lastFailure.bagLeft[0], 162);
  assert.equal(mail.nextRetryAt, now + 30000);
  advance(10000); api.sync();
  assert.equal(counts.award, 1, 'blocked signature honored, no blind resend');
  assert.equal(api.status().mail.reason, 'mail_receive_retry_backoff');

  advance(20001); api.sync();
  assert.equal(counts.award, 2, 'retry after 30s backoff');
  assert.equal(api.status().mail.attempts, 2);

  // ACK timeout with getAttach stuck: refresh once, watch, clear at ~90s.
  advance(30001); api.sync();
  mail = api.status().mail;
  assert.equal(mail.lastFailure.reason, 'ack_timeout');
  assert.equal(mail.lastFailure.attempt, 2);
  assert.equal(mail.lastFailure.getAttach, true);
  assert.equal(counts.refresh, 1, 'c_reqEmailCount refresh once after timeout');
  assert.equal(mail.reason, 'mail_receive_already_pending');
  assert.equal(counts.award, 2);
  advance(90001); api.sync();
  mail = api.status().mail;
  assert.equal(model.getAttach, false, 'stale getAttach cleared after 90s unchanged');
  assert.ok(mail.events.some(e => e.event === 'stale_getAttach_cleared'));
  assert.equal(mail.reason, 'mail_receive_retry_backoff', '120s backoff still honored after clear');
  assert.equal(counts.award, 2);

  advance(30000); api.sync();
  assert.equal(counts.award, 3, 'third attempt after backoff');
  model.getAttach = false;
  advance(1000); api.sync();
  advance(3000); api.sync();
  mail = api.status().mail;
  assert.equal(mail.reason, 'mail_receive_retry_cap_exhausted');
  assert.equal(mail.attempts, 3);
  advance(500000); api.sync();
  assert.equal(counts.award, 3, 'cap is hard for this signature');
  api.stop();
});

test('mail: externally stuck getAttach recovers (refresh, 90s clear, capped retry sends)', async () => {
  const { counts, model } = mailSetup({ rows: [mailRow('a', 0)], getAttach: true });
  await load('01-red-dot-module.mjs');
  const api = globalThis.KVPV_RED_DOT_MODULE;
  api.start();
  let mail = api.status().mail;
  assert.equal(counts.award, 0);
  assert.equal(counts.refresh, 1);
  assert.equal(mail.reason, 'mail_receive_already_pending_refreshing');
  advance(30000); api.sync();
  assert.equal(counts.refresh, 1, 'refresh only once');
  assert.equal(api.status().mail.reason, 'mail_receive_already_pending');
  advance(60001); api.sync();
  mail = api.status().mail;
  assert.equal(counts.award, 1, 'retry sends in same tick after stale clear');
  assert.equal(mail.attempts, 1);
  assert.ok(mail.events.some(e => e.event === 'stale_getAttach_cleared'));
  api.stop();
});

test('mail: claimable is state 0/1 only, excluded rows named; waiting reasons split per gate', async () => {
  const { counts } = mailSetup({ rows: [mailRow('a', 2), mailRow('b', 3), mailRow('c', 0, [])] });
  await load('01-red-dot-module.mjs');
  const api = globalThis.KVPV_RED_DOT_MODULE;
  api.start();
  let mail = api.status().mail;
  assert.equal(counts.award, 0, 'state 2/unknown never swept into getAwardAll');
  assert.deepEqual(mail.probe.claimIds, []);
  assert.deepEqual(mail.probe.excluded.map(e => e.reason),
    ['state_2_already_claimed', 'state_unknown_3', 'unread_no_attachments']);
  assert.equal(mail.reason, 'no_claimable_mail_excluded_state_2_already_claimed');
  assert.ok(mail.events.some(e => e.event === 'excluded_rows'));
  api.stop();

  // Waiting gates split instead of one waiting_safe_context.
  const s2 = mailSetup({ rows: [mailRow('a', 0)] });
  globalThis.__KVPV_USER_UI_UNTIL = now + 60000;
  await load('01-red-dot-module.mjs');
  const api2 = globalThis.KVPV_RED_DOT_MODULE;
  api2.start();
  assert.equal(api2.status().mail.reason, 'waiting_user_using_ui');
  assert.equal(s2.counts.award, 0);
  globalThis.__KVPV_USER_UI_UNTIL = 0;
  globalThis._Ba._$a._yo.ins.isInMission = true;
  advance(1000); api2.sync();
  assert.equal(api2.status().mail.reason, 'waiting_unsafe_scene');
  assert.equal(s2.counts.award, 0);
  globalThis._Ba._$a._yo.ins.isInMission = false;
  advance(1000); api2.sync();
  assert.equal(s2.counts.award, 1, 'sends once context is safe again');
  api2.stop();
});
