/* Offline: daily P0/P2 client-first fixes.
 * Boot red-dot-only stops the legacy daily timer (58-idle-daily); timed
 * modules 74 Tiên Tôn / 75 thuyền rồng must not silently block on it.
 *   node --test tests/logic/daily-boot.test.mjs
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const ROOT = path.resolve(fileURLToPath(new URL('../..', import.meta.url)));
const read = f => fs.readFileSync(path.join(ROOT, f), 'utf8');
const RealDate = Date;
let nowMs = 0, seq = 0;
class FakeDate extends RealDate {
  constructor(...a) { super(...(a.length ? a : [nowMs])); }
  static now() { return nowMs; }
}
globalThis.window = globalThis;
globalThis.__KVPV_UNIVERSAL_HALTED = false;
let timeouts = [];
globalThis.setTimeout = (fn, ms) => { timeouts.push({ fn, ms }); return timeouts.length; };
globalThis.clearTimeout = () => {};
const atVN = (h, mi) => { nowMs = RealDate.UTC(2026, 11, 14, h - 7, mi, 0); globalThis.Date = FakeDate; };

async function load74({ h, mi, daily }) {
  atVN(h, mi); timeouts = [];
  globalThis.__KVPV_OWN_ACTOR_ID = '11111';
  globalThis.KVPV = {}; globalThis.KVPV_TIEN_TON_AUTO = undefined;
  globalThis.KVPV_DAILY = daily;
  globalThis._C = { _Mn: { _Cn: { currentID: 1000 } } };
  globalThis._Ba = {
    _rJ: { _O$: { ins: { actorId: '11111' } } },
    _Xit: { _nst: { inst: { ttiScore: [0, 0, 0, 5], times: [0], atMatch: false, joinAwardStates: [] } },
            _hst: { inst: { getTti() {}, getTtiJoinAward() {} } } },
    _sst: { _ist: { inst: { getCpSceneStateByType: () => [0, 0, 2] } },
            _Cht: { inst: { checkEnterScene: () => true } } },
    _$a: { SceneUtil: { isCommonScene: true }, _yo: { ins: { intoSce: [1000], isInArena: false } } },
    _cm: { _vJ: { ins: { matState: 2 } } },
  };
  globalThis._ft = { _Y4n: { ins: { getPanelById: () => null, getDialogById: () => null, isOpened: () => false, open() {} } } };
  const mod = await import(pathToFileURL(path.join(ROOT, 'esm/modules/74-tien-ton-native-auto.mjs')).href + '?v=' + (++seq));
  mod.initialize();
  return globalThis.KVPV_TIEN_TON_AUTO;
}

test('74 Tiên Tôn: default ON + auto-start, daily timer stopped does not block', async () => {
  const api = await load74({ h: 19, mi: 35, daily: { config: {}, quickState: () => ({ running: false, job: 'rảnh' }) } });
  const s = api.status();
  assert.equal(s.enabled, true);
  assert.equal(s.timerActive, true);
  assert.equal(s.dailyTimerRunning, false);
  assert.notEqual(s.reason, 'daily_or_event_disabled');
  api.stop();
});

test('74 Tiên Tôn: opt-out config still respected', async () => {
  const api = await load74({ h: 19, mi: 35, daily: { config: { enableTienTonAuto: false }, quickState: () => ({ running: false, job: 'rảnh' }) } });
  assert.equal(api.status().reason, 'daily_or_event_disabled');
  api.stop();
});

test('75 thuyền rồng: no waiting_daily_running gate left', () => {
  const src = read('esm/modules/75-dragon-boat-auto.mjs');
  assert.ok(!src.includes('waiting_daily_running'));
  assert.ok(src.includes("q?.running===true&&q?.job"));
});

test('red-dot holds + marry arena + events idle: no timer-alive requirement', () => {
  const rd = read('esm/modules/01-red-dot-module.mjs');
  const hold = rd.slice(rd.indexOf('function dispatchHoldReason'), rd.indexOf('function tickPending'));
  assert.ok(!hold.includes('running === true'), hold);
  assert.ok(read('esm/modules/65-marry-arena.mjs').includes("if(q?.running===true){const job=q.job;if(job!=='rảnh'&&job!=='ranh')return false;}"));
  const ev = read('esm/modules/05-event-manager.mjs');
  assert.ok(!ev.includes('autoEscortFree=false'));
  assert.ok(ev.includes('autoEscortFree:true'));
});

test('lịch client: Đào Nguyên T2/T4/T6/CN, Chiến Tuyến cắt 12:25 chừa đội Lãnh Địa, Hộ Tống slots', () => {
  const core = read('esm/modules/03-daily-core.mjs');
  assert.ok(core.includes("{key:'dao_nguyen'") && core.includes('days:[0,1,3,5]')); // CN,T2,T4,T5,T6
  // Client window is 12:00-12:30 but bot deliberately exits at 12:25 (#47 gap).
  assert.ok(core.includes("slots:['12:00-12:25','21:30-22:00']"));
  assert.ok(core.includes("slots:['15:15-17:00','21:45-22:45']"));
});

test('88 Rèn Luyện: points visibility, 1002 spend task never suggested', () => {
  const src = read('esm/modules/88-lilian-team-rewards.mjs');
  assert.ok(src.includes('lilian:lilianProgress()'));
  assert.ok(src.includes('id!==1002'));
  assert.ok(src.includes('target:300'));
});
