/* Offline: VN clock semantics + cached formatter + diagnostics rate-limit.
 * - KVPV_DAILY.vnTime() (03-daily-core, owner of the VN clock) must keep its
 *   semantics: VN wall-clock hour/minute, calendar-day key, frontline /
 *   territory / ldTeam windows. The 05:00 logical day is KVPV_DAILY_CLOCK
 *   (00-daily-clock), NOT vnTime().key.
 * - vnTime() must not construct an Intl.DateTimeFormat per call (600ms tick).
 * - A previously silent catch on the daily path (tvData cfg probe) now records
 *   into KVPV_V1.diagnostics, and record() rate-limits identical messages so
 *   a persistent tick fault cannot churn the 100-entry ring.
 *   node --test tests/logic/vntime.test.mjs
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';
import { fileURLToPath, pathToFileURL } from 'node:url';

const ROOT = path.resolve(fileURLToPath(new URL('../..', import.meta.url)));
const load = f => import(pathToFileURL(path.join(ROOT, 'esm/modules', f)).href);
const RealDate = Date;
const RealDTF = Intl.DateTimeFormat;

// Count formatter constructions from the very start of module init.
let dtfCount = 0;
Intl.DateTimeFormat = function (...args) { dtfCount++; return new RealDTF(...args); };

globalThis.window = globalThis;
globalThis.setInterval = () => 1;
globalThis.clearInterval = () => {};
globalThis.setTimeout = () => 1;
globalThis.clearTimeout = () => {};
globalThis._Ba = {
  _rJ: { _O$: { ins: { actorId: '12345', isDead: false } } },
  _$a: { SceneUtil: { isCommonScene: true, curScene: 1 }, _yo: { ins: { isInMission: false, intoSce: [1] } } },
  _Co: { _Mo: { ins: { curLv: 10, auto: false } } },
};
globalThis._ft = {};
globalThis._Sa = { svrTime: 1000, notify: { on() {}, off() {} } };

// Real diagnostics provider (runtime-v1.js prelude), not a stub.
vm.runInThisContext(fs.readFileSync(path.join(ROOT, 'runtime-v1.js'), 'utf8'));
assert.equal(typeof globalThis.KVPV_V1?.diagnostics?.record, 'function');

// Controllable clock: module code reads global Date / Date.now() at call time.
let fakeNow = RealDate.UTC(2026, 11, 14, 3, 0, 0); // 10:00 VN
class FakeDate extends RealDate {
  constructor(...args) { super(...(args.length ? args : [fakeNow])); }
  static now() { return fakeNow; }
}
const atVN = (y, mo, d, h, mi, s = 0) => { fakeNow = RealDate.UTC(y, mo - 1, d, h - 7, mi, s); };

let vnTime, clock;
test('setup: daily clock + daily core initialize offline', async () => {
  (await load('00-daily-clock.mjs')).initialize();
  clock = globalThis.KVPV_DAILY_CLOCK;
  assert.equal(clock.status().resetHour, 5);
  const log = console.log, table = console.table;
  console.log = () => {}; console.table = () => {};
  try { (await load('03-daily-core.mjs')).initialize(); }
  finally { console.log = log; console.table = table; }
  vnTime = globalThis.KVPV_DAILY?.vnTime;
  assert.equal(typeof vnTime, 'function', '03 publishes KVPV_DAILY.vnTime');
  globalThis.Date = FakeDate;
});

test('vnTime: VN wall clock across midnight and the 05:00 logical day', () => {
  atVN(2026, 12, 14, 23, 59, 59);
  assert.deepEqual(
    (({ hour, minute, key }) => ({ hour, minute, key }))(vnTime()),
    { hour: '23', minute: '59', key: '2026-12-14' });
  atVN(2026, 12, 15, 0, 0, 0); // VN midnight flips the calendar key
  assert.deepEqual(
    (({ hour, minute, key }) => ({ hour, minute, key }))(vnTime()),
    { hour: '00', minute: '00', key: '2026-12-15' });
  // 04:59 VN: calendar key is already the new day, logical day is not.
  atVN(2026, 12, 15, 4, 59, 59);
  assert.equal(vnTime().hour, '04');
  assert.equal(vnTime().key, '2026-12-15');
  assert.equal(clock.key(fakeNow), '2026-12-14', 'logical day still yesterday before 05:00');
  assert.equal(clock.nextResetAt(fakeNow), RealDate.UTC(2026, 11, 14, 22, 0, 0)); // 05:00 VN
  atVN(2026, 12, 15, 5, 0, 0);
  assert.equal(vnTime().hour, '05');
  assert.equal(clock.key(fakeNow), '2026-12-15', 'logical day flips at 05:00 VN');
  assert.equal(clock.nextResetAt(fakeNow), RealDate.UTC(2026, 11, 15, 22, 0, 0));
});

test('vnTime: event windows unchanged (frontline/territory/ldTeam)', () => {
  const probe = (h, mi) => { atVN(2026, 12, 14, h, mi); const t = vnTime(); return [t.frontline, t.territory, t.ldTeam]; };
  assert.deepEqual(probe(11, 59), [null, false, false]);
  assert.deepEqual(probe(12, 0), ['12:00', false, false]);
  assert.deepEqual(probe(12, 24), ['12:00', false, false]);
  assert.deepEqual(probe(12, 25), [null, false, true]);   // #47 gap for Lanh Dia team
  assert.deepEqual(probe(12, 30), [null, true, false]);
  assert.deepEqual(probe(12, 45), [null, false, false]);
  assert.deepEqual(probe(21, 30), ['21:30', false, false]);
  assert.deepEqual(probe(21, 59), ['21:30', false, false]);
  assert.deepEqual(probe(22, 0), [null, false, false]);
});

test('vnTime: formatter is cached, not constructed per call', () => {
  atVN(2026, 12, 14, 10, 0);
  vnTime(); // warm: the one lazy construction
  const before = dtfCount;
  for (let i = 0; i < 200; i++) { fakeNow += 1000; vnTime(); }
  assert.equal(dtfCount, before, '200 vnTime() calls construct 0 formatters');

  // Relative cost vs the old per-call construction, same work otherwise.
  const N = 3000, opts = { timeZone: 'Asia/Ho_Chi_Minh', year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit', hourCycle: 'h23' };
  let t0 = performance.now();
  for (let i = 0; i < N; i++) vnTime();
  const cachedMs = performance.now() - t0;
  t0 = performance.now();
  for (let i = 0; i < N; i++) Object.fromEntries(new RealDTF('en-GB', opts).formatToParts(new RealDate(fakeNow)).map(x => [x.type, x.value]));
  const perCallMs = performance.now() - t0;
  console.log(`vnTime x${N}: cached=${cachedMs.toFixed(1)}ms per-call-construct=${perCallMs.toFixed(1)}ms`);
  assert.ok(cachedMs < perCallMs / 2, `cached (${cachedMs}ms) should be well under per-call construction (${perCallMs}ms)`);
});

test('diagnostics: previously silent daily-path catch is recorded, rate-limited', () => {
  const diag = globalThis.KVPV_V1.diagnostics;
  diag.clear();
  atVN(2026, 12, 14, 10, 0);
  // tvData() cfg probe used to swallow this throw (catch(_){}).
  globalThis._ft._h$ = { ins: { getCfgByLv: () => { throw Error('cfg probe boom'); } } };
  const table = console.table; console.table = () => {};
  try {
    for (let i = 0; i < 50; i++) globalThis.KVPV_DAILY.tuVuotStatus(); // tick-like repetition
  } finally { console.table = table; }
  let st = diag.status();
  assert.equal(st.total, 50, 'every record() call still counted');
  assert.equal(st.recent.length, 1, 'identical message recorded once inside 60s');
  assert.equal(st.recent[0].message, 'cfg probe boom');
  assert.equal(st.suppressed, 49);

  diag.record(Error('a different fault'));
  st = diag.status();
  assert.equal(st.recent.length, 2, 'a different message is not suppressed');

  fakeNow += 61000; // past the rate-limit window: same fault records again
  const table2 = console.table; console.table = () => {};
  try { globalThis.KVPV_DAILY.tuVuotStatus(); } finally { console.table = table2; }
  st = diag.status();
  assert.equal(st.recent.filter(r => r.message === 'cfg probe boom').length, 2);
  assert.equal(st.total, 52);
  delete globalThis._ft._h$;
});

test('diagnostics: ring stays bounded under distinct faults', () => {
  const diag = globalThis.KVPV_V1.diagnostics;
  diag.clear();
  atVN(2026, 12, 14, 10, 0);
  for (let i = 0; i < 250; i++) diag.record(Error('fault-' + i));
  const st = diag.status();
  assert.equal(st.total, 250);
  assert.equal(st.recent.length, 100, 'recent ring capped at 100');
  assert.equal(st.recent.at(-1).message, 'fault-249');
  globalThis.Date = RealDate;
  Intl.DateTimeFormat = RealDTF;
});
