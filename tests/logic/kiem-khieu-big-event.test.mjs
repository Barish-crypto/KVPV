/* Kiem Khieu Quan Hung is a big timed event (Abigail live 2026-12-20
 * 20:02 Sunday: one tab entered 8501 late, the train tab stayed in
 * Thien Quan at ring distance 0 and never registered). Pins:
 * - EVENT_SCHEDULE priority 4 + action auto + entry (03 canonical, 04
 *   fallback identical), timeline lead 5m, module 71 rank 5.
 * - 71 registers c2sName(1581) and enters rqEtScene(8501,1) straight
 *   from far-ring train (daily busy, lease held, mission, team, HitRun
 *   running, non-common scene); only manual entry policy blocks it.
 * - Late registration after the match-start stamp still attempts.
 * - Context label 8501 = Kiem Khieu Quan Hung (was unknown_scene_8501).
 *   node --test tests/logic/kiem-khieu-big-event.test.mjs
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(fileURLToPath(new URL('../..', import.meta.url)));
const read = f => fs.readFileSync(path.join(ROOT, f), 'utf8');

test('schedule/timeline/rank/label: kiem khieu is big event priority 4, rank 5', () => {
  const s = read('esm/modules/03-daily-core.mjs');
  assert.match(s, /\{key:'kiem_khieu_quan_hung'[^}]*slots:\['20:00-20:30'\], days:\[0\], action:'auto', entry:'kiem_khieu_quan_hung'[^}]*priority:4\}/);
  assert.match(s, /case 'kiem_khieu_quan_hung':\{const st=window\._Ba\?\._T_t\?\._k_t\?\.ins\?\.getSceneState1/, 'readiness native');
  // 04-engine removed; no duplicate schedule/readiness copy remains.
  assert.equal(fs.existsSync(path.join(ROOT, 'esm/modules/04-engine.mjs')), false, '04-engine removed');
  assert.ok(!read('esm/manifest.json').includes('04-engine'), '04-engine not in manifest');
  assert.match(read('esm/modules/03-timeline.mjs'), /kiem_khieu_quan_hung:5/, 'timeline lead 5m');
  assert.match(read('esm/modules/00-bot-manager.mjs'), /\['71-kiem-khieu\.js', 5\]/, '71 rank 5');
  assert.match(read('esm/modules/43-context-brain.mjs'), /8501:'Kiếm Khiếu Quần Hùng'/, '8501 label');
  const ev = read('esm/modules/62-event-priority.mjs');
  assert.match(ev, /kiem_khieu_quan_hung:true/, '62 manual priority list');
  assert.match(ev, /e\.key==='kiem_khieu_quan_hung'&&!!globalThis\._Ba\?\._T_t\?\._k_t\?\.ins\?\.getSceneState1/, '62 verified unlock');
  assert.match(ev, /kiem_khieu_quan_hung:8501/, '62 inside map table');
  // 62 only reserves/yields; entry is delegated to 71, no second sender.
  assert.match(ev, /event\.key==='kiem_khieu_quan_hung'\)\{S\.reason='entry_delegated_to_71_kiem_khieu';return;\}/,
    '62 delegates entry to 71, no second sender');
  assert.ok(!ev.includes('KVPV_KIEM_KHIEU.sync'), '62 never sends kiem-khieu entry itself');
});

// --- 71 functional: far-ring train context must not block register/entry ---
const RealDate = Date;
let now = RealDate.UTC(2026, 11, 20, 12, 55, 0); // 19:55 VN, before 20:00
class FakeDate extends RealDate {
  constructor(...a) { super(...(a.length ? a : [now])); }
  static now() { return now; }
}
globalThis.Date = FakeDate;
globalThis.window = globalThis;
globalThis.__KVPV_OWN_ACTOR_ID = 'actor1';
globalThis.localStorage = { _m: {}, getItem(k) { return this._m[k] ?? null; }, setItem(k, v) { this._m[k] = v; } };
globalThis.KVPV_V1 = { timers: { setInterval: () => 1, clearInterval() {} } };
// Train state: daily busy, scene lease held by train, HitRun running.
globalThis.KVPV_DAILY = { config: {}, quickState: () => ({ running: true, job: 'thien_quan' }) };
globalThis.KVPV_DAILY_CLOCK = { key: () => '2026-12-20' };
globalThis.KVPV_HITRUN1 = { statusLite: () => ({ running: true }) };
globalThis.KVPV = { core: { scene: { statusLite: () => ({ owner: 'train' }) } } };
globalThis.KVPV_ENTRY_POLICY = { manual: false };
globalThis._C = { _Mn: { _Cn: { currentID: 2998 } } }; // Thien Quan map
globalThis._ft = {
  _po: { ins: { getCfgById: () => [0, 0, 0, 0, 0, 0, 0, 35] } },
  _UAh: { ins: { getRewardCfgByType: () => [] } },
};
const regs = [], entries = [], queries = [];
let matchStart = now + 5 * 60000; // state[4]: registration until 20:00
const kiemModel = {
  enterInfo: [0, 0, 0, []],
  stageStat: 0, isChampion: false, matchCd: 0,
  getSceneState1: () => [0, 0, 2, 0, matchStart, 0, 0, true],
  reqInfo: (...a) => queries.push(a),
};
globalThis._Sa = { get svrTime() { return now; } };
globalThis._Ba = {
  _rJ: { _O$: { ins: { actorId: 'actor1', isDead: false } } },
  // Inside far-ring train: non-common scene, in mission, in a team.
  _$a: { SceneUtil: { isCommonScene: false }, _yo: { ins: { isInMission: true } } },
  _cm: { _q3t: { ins: { getHasTeams: () => true } } },
  _T_t: { _k_t: { ins: kiemModel }, _O3n: { ins: { reqHurtReward() {}, reqKeepOutSize() {} } } },
  _a2t: { _P3n: { ins: { c2sName: id => regs.push(id) } } },
  _sst: { _Cht: { inst: { rqEtScene: (...a) => entries.push(a) } } },
};
const kiem = await import('../../esm/modules/71-kiem-khieu.mjs');
kiem.initialize();
const kk = globalThis.KVPV_KIEM_KHIEU;

test('71 registers from far-ring train, enters at match start, manual blocks', () => {
  assert.deepEqual(regs, [1581], 'registered straight from Thien Quan train');
  assert.equal(kk.status().reason, 'registration_requested_wait_server');

  // Registered; match starts, native match cooldown up: enter from train.
  kiemModel.enterInfo = [0, 5, 0, []];
  kiemModel.matchCd = 30;
  now = matchStart + 1000;
  kk.sync();
  assert.deepEqual(entries, [[8501, 1]], 'rqEtScene(8501,1) straight from train map');
  assert.equal(kk.status().reason, 'entry_requested_wait_server');

  // Manual entry policy is the safety stop that still wins.
  globalThis.KVPV_ENTRY_POLICY = { manual: true };
  now += 21000;
  kk.sync();
  assert.equal(entries.length, 1, 'manual-off blocks entry retry');
  assert.equal(kk.status().reason, 'yield_manual_entry_policy');
  globalThis.KVPV_ENTRY_POLICY = { manual: false };
});

test('71 late registration after match start still attempts (train tab recovery)', () => {
  // New window, already past match start, never registered.
  matchStart = now - 60000;
  kiemModel.enterInfo = [0, 0, 0, []];
  const before = regs.length;
  kk.sync();
  assert.equal(regs.length, before + 1, 'c2sName(1581) attempted late');
  assert.equal(regs.at(-1), 1581);
});
