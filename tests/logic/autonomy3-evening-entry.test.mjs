/* Autonomy round 3: Tu La 20:30 / Hong Hoang 20:45 / Thien The 21:00
 * did not auto-enter live 2026-12-14 (manual Tham gia/Den/Chien Khieu),
 * then native auto-fight/collect/climb worked.
 * Root paths: daily tick blocked dispatch >=17h (only red-dot loop could),
 * 04-engine stale setSchedule overwrote 03 canonical schedule, thien_the
 * had no timeline reservation, conflated waiting reasons.
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
const ROOT = path.resolve(fileURLToPath(new URL('../..', import.meta.url)));
const read = f => fs.readFileSync(path.join(ROOT, f), 'utf8');

test('evening timed dispatch runs in daily tick >=17h, untimed stays blocked', () => {
  const s = read('esm/modules/03-daily-core.mjs');
  assert.match(s, /vnHour>=17[\s\S]{0,600}dispatchFixedWindowV102\(now\(\),vnTime\(\)\)/);
  assert.match(s, /vnHour<5\|\|vnHour>=17[\s\S]{0,500}finish\(false,'ngoài cửa sổ 05-17h/);
  // 04-engine removed entirely; 03 is the single evening-dispatch owner.
  assert.ok(s.includes('evening-timed'), '03 owns evening dispatch');
  assert.equal(fs.existsSync(path.join(ROOT, 'esm/modules/04-engine.mjs')), false, '04-engine removed');
  assert.ok(!read('esm/manifest.json').includes('04-engine'), '04-engine not in manifest');
});

test('canonical schedule set once (04 stale copy gone); thien_the auto+reserved', () => {
  const s = read('esm/modules/03-daily-core.mjs');
  // No 5s periodic re-assert: with 04 gone nothing overwrites the
  // schedule, so configureTimeline only re-asserts on instance swap.
  assert.match(s, /if\(timeline===configuredTimeline\)return false;/);
  assert.match(s, /timeline\.setSchedule\?\.\(EVENT_SCHEDULE\)/);
  assert.doesNotMatch(s, /timelineConfiguredAt<5000/);
  assert.match(s, /key:'thien_the'[^}]*action:'auto'[^}]*priority:2/);
  assert.match(s, /case 'thien_the':\{const e=\(window\.KVPV_EIGHT_FLOOR/);
  const t = read('esm/modules/03-timeline.mjs');
  assert.match(t, /thien_the:5/);
  assert.match(t, /thien_the:'enableThienThe'/);
});

test('tu la named reasons + bounded retry + done latch', () => {
  const s = read('esm/modules/03-daily-core.mjs');
  for (const r of ['waiting_window','waiting_common_map','waiting_leave_team','waiting_server_open','waiting_server_map_id','entry_attempt_limit_today','entry_retry_backoff','done_today'])
    assert.ok(s.includes("tuLaReason='"+r+"'"), r);
  assert.match(s, /tuLaRetryMs: 20000/);
  assert.match(s, /tuLaMaxEntries: 6/);
});

test('hong hoang attempt cap + done slot latch', () => {
  const s = read('esm/modules/03-daily-core.mjs');
  assert.match(s, /hongAttempts>=4/);
  assert.match(s, /hongDoneSlot===slot/);
  assert.match(s, /done_this_slot/);
});

test('eight floor split reasons, no conflated gate', () => {
  const s = read('esm/modules/14-eight-floor.mjs');
  assert.ok(!s.includes('waiting_schedule_server_open_unlock'));
  assert.ok(!s.includes('entry_cooldown_or_limit'));
  for (const r of ['waiting_daily_idle:','waiting_schedule_window','waiting_server_open','waiting_function_903_unlock','waiting_native_enter_cooldown','entry_attempt_limit_today'])
    assert.ok(s.includes(r), r);
});

test('14: enters 7101 Mon 21:05 when server open, daily idle', async () => {
  const RealDate = Date;
  const nowMs = RealDate.UTC(2026, 11, 14, 14, 5, 0); // 21:05 VN Mon
  class FakeDate extends RealDate {
    constructor(...a) { super(...(a.length ? a : [nowMs])); }
    static now() { return nowMs; }
  }
  globalThis.window = globalThis;
  globalThis.__KVPV_OWN_ACTOR_ID = '12345';
  globalThis.__KVPV_UNIVERSAL_HALTED = false;
  globalThis.localStorage = { getItem: () => null, setItem() {}, removeItem() {} };
  const entered = [];
  globalThis.KVPV = { core: { scene: { acquire: () => true, release() {}, renew() {}, reason: () => '' } } };
  globalThis.KVPV_DAILY = { quickState: () => ({ job: 'rảnh' }) };
  globalThis.KVPV_ENTRY_POLICY = { manual: false };
  globalThis.KVPV_EIGHT_FLOOR = undefined;
  globalThis.KVPV_EIGHT_CHEST = undefined;
  globalThis.KVPV_EVENT_PRIORITY = undefined;
  globalThis.KVPV_HITRUN1 = undefined;
  globalThis.KVPV_TQ_SCOPE = undefined;
  globalThis.KVPV_V1 = undefined;
  globalThis._Sa = { svrTime: nowMs };
  globalThis._C = { _Mn: { _Cn: { currentID: 1 } } };
  globalThis._ft = { _po: { ins: { getCfgById: () => [0,0,0,0,0,0,0,1] } } };
  globalThis._Ba = {
    _rJ: { _O$: { ins: { actorId: '12345', isDead: false } } },
    _t8: { _w_t: { ins: { nxtEnterTime: 0, curLayer: 1, isPass: false, getRankInfo: () => [0,0,0] } },
           _Scn: { ins: { getMyAwards() {}, getRankInfo() {} } } },
    _sst: { _ist: { inst: { getCpSceneStateByType: () => [0,0,2] } },
            _Cht: { inst: { rqEtScene: id => entered.push(id) } } },
    _$a: { _yo: { ins: { intoSce: [1] } }, SceneUtil: { isCommonScene: true, curScene: 1 } },
    _Do: { _Ho: { inst: { getFcIsOpen: id => id === 903 } } },
    _cm: { _q3t: { ins: { getHasTeams: () => false } } },
    _Co: { _Mo: { ins: { auto: false } } },
  };
  globalThis.Date = FakeDate;
  try {
    const mod = await import(pathToFileURL(path.join(ROOT, 'esm/modules/14-eight-floor.mjs')).href + '?v=3');
    mod.initialize();
    const st = globalThis.KVPV_EIGHT_FLOOR.status();
    assert.deepEqual(entered, [7101]);
    assert.equal(st.reason, 'waiting_scene_71');
    globalThis.KVPV_EIGHT_FLOOR.stop();
  } finally { globalThis.Date = RealDate; }
});

test('EXP exhausted closes room/session, match timeout bounded', () => {
  const tc = read('esm/modules/46-team-coordinator.mjs');
  assert.match(tc, /exp_attempts_exhausted_closed/);
  assert.match(tc, /exitSerAreRoom\(\[2\]\)/);
  assert.match(tc, /exp_match_timeout_closed/);
  assert.match(read('esm/modules/03-daily-core.mjs'), /EXP hết lượt/);
});

test('evening status bypasses 04 overwrite; hong native-denied + panel reasons', () => {
  const d = read('esm/modules/03-daily-core.mjs');
  assert.match(d, /KVPV_EVENING_STATUS/);
  assert.match(d, /native_entry_denied_retry/);
  assert.match(d, /panel_215_unavailable/);
  assert.match(read('live/core.cjs'), /KVPV_EVENING_STATUS/);
});
