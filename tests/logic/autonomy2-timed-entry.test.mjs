/* Autonomy round 2: timed auto-entry (live 2026-12-14 evening).
 * Tiên Tôn 19:30 manual Tham gia+Ghép/Ghép tự động, Vinh Dự 19:45 stood
 * still until manual Tìm Quái, Tiên Duyên Mon 20:00 manual Đến.
 * Client-verified natives only; bounded retries; no KNB/tickets/fireworks.
 *   node --test tests/logic/autonomy2-timed-entry.test.mjs
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const ROOT = path.resolve(fileURLToPath(new URL('../..', import.meta.url)));
const read = f => fs.readFileSync(path.join(ROOT, f), 'utf8');
const ACTOR = '12345';
let seq = 0;
const load = async name => {
  const mod = await import(pathToFileURL(path.join(ROOT, 'esm/modules', name)).href + '?v=' + (++seq));
  mod.initialize();
};

globalThis.window = globalThis;
globalThis.__KVPV_OWN_ACTOR_ID = ACTOR;
globalThis.__KVPV_UNIVERSAL_HALTED = false;
let timeouts = [];
globalThis.setTimeout = (fn, ms) => { timeouts.push({ fn, ms }); return timeouts.length; };
globalThis.clearTimeout = () => {};
globalThis.setInterval = (fn, ms) => { timeouts.push({ fn, ms }); return timeouts.length; };
globalThis.clearInterval = () => {};

const RealDate = Date;
let nowMs = 0;
class FakeDate extends RealDate {
  constructor(...a) { super(...(a.length ? a : [nowMs])); }
  static now() { return nowMs; }
}
const withClock = async (ms, fn) => {
  nowMs = ms; globalThis.Date = FakeDate;
  try { await fn(); } finally { globalThis.Date = RealDate; }
};
// 2026-12-14 is a Monday. VN = UTC+7.
const vn = (h, m, s = 0) => RealDate.UTC(2026, 11, 14, h - 7, m, s);

test('74: auto Ghép tự động + Ghép via direct native RPC, no panel, claim milestone first', async () => {
  await withClock(vn(19, 35), async () => {
    timeouts = [];
    const calls = { match: 0, claim: [], getTti: 0, panelOpen: 0 };
    const model = { ttiScore: [0, 0, 0, 3], times: [0], atMatch: false, joinAwardStates: [[5, 1]] };
    globalThis.KVPV = {};
    globalThis.KVPV_TIEN_TON_AUTO = undefined;
    // Untimed daily job running must not block the 15-minute window.
    globalThis.KVPV_DAILY = { config: {}, quickState: () => ({ running: true, job: 'smelt' }) };
    globalThis.KVPV_HITRUN1 = undefined;
    globalThis._Ba = {
      _rJ: { _O$: { ins: { actorId: ACTOR } } },
      _Xit: {
        _nst: { inst: model },
        _hst: { inst: {
          getTti() { calls.getTti++; },
          getTtiJoinAward(i) { calls.claim.push(i); },
          rqBeginMatch() { calls.match++; },
        } },
      },
      _sst: {
        _ist: { inst: { getCpSceneStateByType: () => [0, 0, 2] } },
        _Cht: { inst: { checkEnterScene: () => true } },
      },
      _$a: { _yo: { ins: { intoSce: [1], isInArena: false } }, SceneUtil: { isCommonScene: true } },
      _cm: { _vJ: { ins: { matState: 2 } } },
    };
    globalThis._C = { _Mn: { _Cn: { currentID: 1 } } };
    globalThis._ft = { _Y4n: { ins: {
      getPanelById: () => null, getDialogById: () => null, isOpened: () => false,
      open() { calls.panelOpen++; },
    } } };
    await load('74-tien-ton-native-auto.mjs');
    const api = globalThis.KVPV_TIEN_TON_AUTO;
    api.tick(); // milestone claim before matching
    assert.deepEqual(calls.claim, [5 - 5], 'joinAwardStates[0][1]===1 claimed via getTtiJoinAward(0)');
    assert.equal(calls.match, 0);
    model.joinAwardStates = [[5, 2]]; // server ACK
    nowMs += 1000;
    api.tick();
    assert.equal(api.status().claims, 1);
    api.tick(); // next 250ms poll after claim ACK
    assert.equal(model.atMatch, true, 'Ghép tự động enabled (native _U4i effect)');
    assert.equal(calls.match, 1, 'Ghép sent via rpc.rqBeginMatch (native _G4i tail)');
    assert.equal(calls.panelOpen, 0, 'panel 203 is not required');
    assert.equal(api.status().reason, 'native_match_requested');
    api.stop();
    assert.equal(model.atMatch, false, 'stop releases owned auto');
  });
});

test('74: queue retry limit backs off and resets instead of latching', () => {
  const s = read('esm/modules/74-tien-ton-native-auto.mjs');
  assert.match(s, /queueBackoffUntil=Date\.now\(\)\+60000/);
  assert.match(s, /native_match_backoff/);
  assert.doesNotMatch(s, /waiting_native_panel_or_result/);
  assert.doesNotMatch(s, /panel\._U4i|panel\._G4i/);
});

test('15: Vinh Dự entry finds player first, then Tìm Quái nearest alive boss', async () => {
  await withClock(vn(19, 46), async () => {
    timeouts = [];
    const selects = [], bossTargets = [];
    globalThis.KVPV_HONOR_TARGET = undefined;
    globalThis._Sa = { notify: { on() {}, off() {} } };
    globalThis._d = { _Yct: { _Het: 'het' } };
    globalThis._C = {
      _Mn: { _Cn: { currentID: 2162 } },
      _Ba: { instance: { getRole: () => ({
        property: { get: k => (k === 'position' ? { x: 0, y: 0 } : null) },
        getComponent: () => ({ target: null, isValidTarget: () => false }),
      }) } },
    };
    globalThis._ft = {
      _po: { ins: { getCfgById: () => [0, 0, 0, 0, 0, 0, 0, 42] } },
      _Yrs: { ins: { getCopyBosssList: () => [[0, 0, 111], [0, 0, 222], [0, 0, 333]] } },
      _tY: { ins: { isBoss: () => true } },
    };
    globalThis._Ba = {
      _rJ: { _O$: { ins: { actorId: ACTOR, isDead: false, selectTar: (t, id) => selects.push([t, id]) } } },
      _Zpt: { _Jpt: { inst: {
        fireGodInfo: null, getRankDataById: () => null,
        setBossTarget: id => bossTargets.push(id),
      } }, _nZt: { ins: {} } },
      _a1: { _h1: { inst: { getMyFightTeamId: () => 7 } } },
      _sst: { _ist: { inst: { getBsInfoById: id => ({
        111: [[], [], [1], [1, 1]],       // dead
        222: [[], [], [0], [30, 40]],     // alive, farther
        333: [[], [], [0], [3, 4]],       // alive, nearest
      })[id] } } },
      _$a: { _yo: { ins: { intoSce: [2162] } }, SceneUtil: { curScene: 42 } },
    };
    await load('15-honor-targets.mjs');
    const api = globalThis.KVPV_HONOR_TARGET;
    assert.deepEqual(selects, [[2, -1]], 'entry: native Find Player first');
    assert.equal(api.status().reason, 'entry_find_player_first');
    nowMs += 3001;
    api.sync();
    assert.deepEqual(bossTargets, [333], 'Tìm Quái: nearest alive boss via setBossTarget');
    assert.equal(api.status().monsterSearches, 1);
    assert.equal(api.status().reason, 'find_monster_boss');
    api.stop();
  });
});

test('86: Tiên Duyên Mon 20:00 auto-enter, boss exit latches done_today', async () => {
  await withClock(vn(20, 1), async () => {
    timeouts = [];
    let mapId = 100;
    const entries = [];
    let battleEnabled = false;
    globalThis.KVPV = { marryBattle: {
      version: '11.8.0', config: {},
      status: () => ({ enabled: battleEnabled }),
      start() { battleEnabled = true; }, stop() { battleEnabled = false; },
    } };
    globalThis.KVPV_TIEN_DUYEN_DAI_CHIEN = undefined;
    globalThis.KVPV_DAILY = { config: {}, lichData: () => ({ active: [] }) };
    globalThis._rka = { inst: { getFcIsOpen: id => id === 859 } };
    globalThis._Ba = {
      _rJ: { _O$: { ins: { actorId: ACTOR } } },
      _$a: { _yo: { ins: { get intoSce() { return [mapId]; } } },
             SceneUtil: { isCommonScene: true, curScene: 1, isCommonSceneByType: () => true } },
      _cm: { _q3t: { ins: { getHasTeams: () => false } } },
      _Yo: { _tdt: { instance: { isMarry: () => true } } },
      _sst: { _Cht: { inst: { rqEtScene: m => { entries.push(m); return true; } } } },
      _B_: { _I_t: { ins: { getIsCrossGlobal: () => false } } },
    };
    globalThis._C = { _Mn: { _Cn: { get currentID() { return mapId; } } } };
    await load('86-tien-duyen-dai-chien.mjs');
    const api = globalThis.KVPV_TIEN_DUYEN_DAI_CHIEN;
    assert.deepEqual(entries, [2811], 'weekday window auto-enters without lichData');
    assert.equal(api.status().entry.attempts, 1);
    mapId = 2812; // boss stage
    api.tick();
    assert.equal(battleEnabled, true);
    mapId = 100; // boss dead, server exits ~20:12
    nowMs += 11 * 60000;
    api.tick();
    // Done latch now needs a short stable common-scene exit (2s) so a
    // transient flicker/kick mid-boss cannot falsely finish the event.
    assert.equal(api.status().doneToday, false);
    assert.equal(api.status().reason, 'confirming_boss_completion');
    nowMs += 2001;
    api.tick();
    assert.equal(api.status().doneToday, true);
    assert.equal(api.status().reason, 'done_today');
    api.tick();
    assert.deepEqual(entries, [2811], 'done latch: no re-entry while window still open');
    api.stop();
  });
});

test('86: entry attempts count sends only, reset per day, bounded 6', () => {
  const s = read('esm/modules/86-tien-duyen-dai-chien.mjs');
  assert.doesNotMatch(s, /S\.entryPending=false;S\.entryAttempts\+\+/);
  assert.match(s, /entryAttempts>=6/);
  assert.match(s, /S\.dayKey!==c\.dayKey\)\{S\.dayKey=c\.dayKey;S\.entryAttempts=0/);
  assert.match(s, /weekday===1&&c\.minute>=1200&&c\.minute<1225/);
});

test('audit: Hồng Hoang 20:45 / Đỉnh Cao 21:00 / Chiến Tuyến 21:30 / Hộ Tống 21:45 gates', () => {
  const daily = read('esm/modules/03-daily-core.mjs');
  // Named waiting reasons instead of silent false returns.
  for (const r of ['waiting_server_open', 'waiting_leave_team', 'waiting_common_map',
    'need_fight_team', 'waiting_config_match', 'waiting_map_choice_ambiguous',
    'entry_retry_limit', 'exiting_2000'])
    assert.ok(daily.includes(r), r);
  assert.match(daily, /hongHoangRetryMs: 30000/);
  assert.match(daily, /dinhCaoMaxAttempts: 40/);
  assert.match(daily, /vinhMinute\(\)>=1200/);
  assert.doesNotMatch(daily, /sinceEnd\*60000>C\.vinhDuExitGraceMs/);
  // Chiến Tuyến: daily yields entry to red-dot 110 while its dot is active.
  assert.equal((daily.match(/!red\(110\)/g) || []).length, 2);
  // Tiên Duyên is auto in the schedule and reserved in the timeline.
  assert.match(daily, /tien_duyen_tac_chien.*action:'auto'/);
  assert.match(read('esm/modules/03-timeline.mjs'), /tien_duyen_tac_chien:5/);
  // Frontline attempts count sends only, cap 6 per slot.
  const red = read('esm/modules/01-red-dot-module.mjs');
  assert.match(red, /F\.attempts >= 6/);
  assert.doesNotMatch(red, /F\.pending = null; F\.attempts\+\+/);
  // Hộ Tống: claim RPC is not idle-gated (lane7 r190), start keeps idle gate.
  const ev = read('esm/modules/05-event-manager.mjs');
  assert.match(ev, /waiting_idle_context/);
  assert.match(ev, /executable:!!\(claim\|\|\(start&&idle\)\|\|!e\.active\)/);
});
