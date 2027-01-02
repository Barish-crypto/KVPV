/* Rivera 2027-01-02: daily 24/24 (bỏ cửa sổ 05-17h) + hiển thị hàng đợi
 * scheduler đúng (queueDepth thật, deferred/overBudget là tổng tích lũy).
 *   node --test tests/logic/daily-247-queue.test.mjs
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';
import { fileURLToPath, pathToFileURL } from 'node:url';

const ROOT = path.resolve(fileURLToPath(new URL('../..', import.meta.url)));
const require = createRequire(import.meta.url);
const monitor = require(path.join(ROOT, 'monitor-local.cjs'));
const v2 = require(path.join(ROOT, 'live/dashboard-v2.cjs'));

// ---- queue display: deferred tích lũy không còn giả làm hàng đợi ----
test('hàng đợi: deferred=430 queueDepth=0 hiện 0, pill không warn vì tổng tích lũy', () => {
  const sch = monitor.normalizeScheduler({ enabled: true, tickP95Ms: 0.2, deferred: 430, queueDepth: 0, overBudget: 9 });
  assert.equal(sch.queueDepth, 0);
  assert.equal(sch.deferred, 430);
  const pill = monitor.schedulerPill({ scheduler: sch, perf: { probeDrift: 3 } });
  assert.equal(pill.cls, 'ok', 'tổng tích lũy không phải cảnh báo hiện tại');
  assert.match(pill.text, /tổng hoãn 430/);
  assert.doesNotMatch(pill.text, /hàng đợi 430/);
  const queued = monitor.schedulerPill({ scheduler: { enabled: true, queueDepth: 5, deferred: 430 } });
  assert.match(queued.text, /hàng đợi 5/);
  // healthSample: queueDepth thật 0, không fallback deferred
  const sample = v2.healthSample({ rows: [{ actor: '12345', scheduler: sch }] }, 1000);
  assert.equal(sample.queueDepth, 0);
  assert.equal(sample.deferred, 430);
  // healthPoint phía client không còn fallback deferred
  const src = fs.readFileSync(path.join(ROOT, 'monitor-local.cjs'), 'utf8');
  assert.doesNotMatch(src, /queueDepth\?\?s\.queue\?\?s\.deferred/);
  assert.doesNotMatch(src, /row\.scheduler\.queueDepth\?\?row\.scheduler\.deferred/);
});

test('overBudget incident theo delta gần đây, không theo tổng tích lũy', () => {
  const status = over => ({ rows: [{ actor: '12345', loaded: true, scheduler: { enabled: true, overBudget: over, tickP95Ms: 1 } }] });
  // lần đầu thấy tổng 9: baseline, không incident
  let prev = monitor.overBudgetBaseline(status(9), 100000);
  assert.deepEqual(prev, { 12345: 9 });
  assert.ok(!v2.buildIncidents(status(9), { overBudgetPrev: prev }).some(i => i.reason === 'scheduler_over_budget'));
  // tăng lên 12: incident +3, còn trong cửa sổ 5 phút
  prev = monitor.overBudgetBaseline(status(12), 110000);
  const inc = v2.buildIncidents(status(12), { overBudgetPrev: prev }).find(i => i.reason === 'scheduler_over_budget');
  assert.ok(inc && /\+3 gần đây \(tổng 12\)/.test(inc.detail));
  prev = monitor.overBudgetBaseline(status(12), 200000);
  assert.ok(v2.buildIncidents(status(12), { overBudgetPrev: prev }).some(i => i.reason === 'scheduler_over_budget'));
  // hết cửa sổ, không tăng thêm: hết incident
  prev = monitor.overBudgetBaseline(status(12), 110000 + 300001);
  assert.ok(!v2.buildIncidents(status(12), { overBudgetPrev: prev }).some(i => i.reason === 'scheduler_over_budget'));
  // tab nạp lại, bộ đếm reset về 1: baseline mới, không incident
  prev = monitor.overBudgetBaseline(status(1), 500000);
  assert.deepEqual(prev, { 12345: 1 });
});

// ---- daily 24/24: dispatch không bị gate giờ ----
const RealDate = Date;
let clockMs = 0;
function setVnClock(hour, minute) {
  // 2027-01-02 giờ VN = UTC+7
  clockMs = RealDate.UTC(2027, 0, 2, hour - 7, minute, 0);
  globalThis._Sa.svrTime = clockMs;
}
globalThis.window = globalThis;
globalThis.__KVPV_OWN_ACTOR_ID = '12345';
globalThis.__KVPV_UNIVERSAL_HALTED = false;
globalThis.setInterval = () => 1;
globalThis.clearInterval = () => {};
globalThis.setTimeout = () => 1;
globalThis.clearTimeout = () => {};
globalThis._Ba = {
  _rJ: { _O$: { ins: { actorId: '12345', isDead: false } } },
  _$a: { SceneUtil: { isCommonScene: true, curScene: 1 }, _yo: { ins: { isInMission: false } } },
};
globalThis._ft = {};
globalThis._Sa = { svrTime: 0 };
globalThis.KVPV_ENTRY_POLICY = { manual: false, idleDaily: false };
globalThis.KVPV_RED_DOT_MODULE = { ownsProgression: () => true, register: () => {} };
globalThis.KVPV = { core: { scene: { can: () => true, release: () => {}, acquire: () => {}, status: () => ({ owner: null }) } } };
globalThis.KVPV_V1 = { timers: { setInterval: () => 1, clearInterval: () => {}, setTimeout: () => 1, clearTimeout: () => {} } };
Date.now = () => clockMs;

test('daily 24/24: redDotDispatch 17:30/23:00/02:00 không còn night_pause', async () => {
  setVnClock(17, 30);
  const log = console.log; console.log = () => {};
  try {
    (await import(pathToFileURL(path.join(ROOT, 'esm/modules/03-daily-core.mjs')).href)).initialize();
  } finally { console.log = log; }
  const D = globalThis.KVPV_DAILY;
  for (const [h, m] of [[17, 30], [23, 0], [2, 0], [4, 59]]) {
    setVnClock(h, m);
    const out = D.redDotDispatch(36);
    assert.notEqual(out.reason, 'night_pause_untimed_daily', `${h}:${m} không bị gate giờ`);
    // chấm đỏ 36 không sáng trong fixture -> đi tiếp tới gate thật kế tiếp
    assert.equal(out.reason, 'red_dot_inactive');
    const work = D.remainingWork();
    const items = Array.isArray(work) ? work : (work?.items || []);
    assert.ok(!items.some(i => i.reason === 'night_pause_untimed_daily'), 'remainingWork không deferred night');
  }
  // Ưu tiên sự kiện tối giữ nguyên: 19-22h Tự Vượt/boss untimed nhường,
  // ngoài khung thì không nhường vì giờ nữa.
  setVnClock(20, 0);
  assert.equal(D.eveningEventYield(), true, '19-22h vẫn nhường sự kiện lớn');
  setVnClock(23, 0);
  assert.equal(D.eveningEventYield(), false);
  setVnClock(2, 0);
  assert.equal(D.eveningEventYield(), false);
});
