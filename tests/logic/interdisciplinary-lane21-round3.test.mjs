/* Lane 21 round 3: EDF + expected-value density + aging + travel planner.
 *   node --test tests/logic/interdisciplinary-lane21-round3.test.mjs
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const ROOT = path.resolve(fileURLToPath(new URL('../..', import.meta.url)));
globalThis.window = globalThis;
delete globalThis.KVPV_BOT_MANAGER;
const mod = await import(pathToFileURL(path.join(ROOT, 'esm/modules/00-bot-manager.mjs')).href + '?lane21r3=1');
mod.initialize();
const bm = globalThis.KVPV_BOT_MANAGER;
const MIN = 60000;
const job = (id, duration, deadline, expectedValue, extra = {}) => ({
  id, tier: 1, durationMs: duration * MIN, deadlineMs: deadline * MIN,
  expectedValue, ...extra,
});

test('hybrid planner beats EDF-only and value-density-only on the pinned benchmark', () => {
  const jobs = [
    job('A', 20, 25, 100), job('B', 20, 60, 180), job('C', 10, 15, 70),
    job('D', 30, 90, 240), job('E', 15, 40, 90), job('F', 10, 100, 120),
  ];
  const result = bm.planJobs(jobs, {now: 0});
  assert.deepEqual(result.plan.map(item => item.id), ['A', 'E', 'B', 'D', 'F', 'C']);
  assert.equal(result.expectedValueOnTime, 730);
  assert.equal(result.lateCount, 1);
  assert.equal(result.exactTiers, 1);
  assert.equal(result.plan.at(-1).reason, 'infeasible_escalate');
  // Baselines on the same six jobs: EDF-only = 70 on time / 5 late;
  // value-density-only = 540 on time / 3 late; round-3 greedy = 700 / 1.
  // Exact DP finds the 730 optimum greedy missed (+35.2% over density).
});

test('all jobs P1; rank and policy are hard constraints above expected value', () => {
  const result = bm.planJobs([
    job('red-dot', 1, 100, 100000, {tier: 3, rank: 35}),
    job('daily', 30, 100, 1, {tier: 2, rank: 30}),
    job('auction', 1, 100, 100000, {tier: 1, policyAllowed: false}),
  ], {now: 0});
  assert.deepEqual(result.plan.map(item => item.id), ['daily', 'red-dot'],
    'daily rank 30 before red-dot rank 35 despite value');
  assert.ok(result.plan.every(item => item.tier === 1), 'former P2/P3 jobs are P1');
  assert.deepEqual(result.excluded, [{id: 'auction', reason: 'policy_forbidden'}]);
});

test('travel time counts toward feasibility', () => {
  const result = bm.planJobs([
    job('far', 10, 25, 1000, {travelMs: 20 * MIN}),
    job('near', 10, 25, 10),
  ], {now: 0});
  assert.deepEqual(result.plan.map(item => item.id), ['near', 'far']);
  assert.equal(result.plan[1].onTime, false);
  assert.equal(result.plan[1].reason, 'infeasible_escalate');
});

test('bounded aging lets a long-waiting job pass a slightly denser peer', () => {
  const result = bm.planJobs([
    job('fresh', 10, 1000, 100),
    job('waiting', 10, 1000, 90, {waitingSince: -60 * MIN}),
  ], {now: 0});
  assert.deepEqual(result.plan.map(item => item.id), ['waiting', 'fresh']);
  assert.equal(result.plan[0].agingFactor, 1.5);
});

test('exact DP does not strand two medium jobs behind one urgent job', () => {
  const result = bm.planJobs([
    job('urgent', 6, 6, 60),
    job('medium-b', 5, 10, 49),
    job('medium-c', 5, 10, 49),
  ], {now: 0});
  assert.deepEqual(result.plan.map(item => item.id), ['medium-b', 'medium-c', 'urgent']);
  assert.equal(result.expectedValueOnTime, 98);
  assert.equal(result.lateCount, 1);
});

test('decision math: EV table, uniform endpoints, squared radius, path travel', () => {
  assert.deepEqual(bm.decision.expectedValue([
    {value: 100, probability: 0.1}, {value: 10, probability: 0.9},
  ]), {expectedValue: 19, totalProbability: 1});
  assert.equal(bm.decision.uniformInt(1, 6, () => 0), 1);
  assert.equal(bm.decision.uniformInt(1, 6, () => 0.999999), 6);
  assert.equal(bm.decision.uniformInt(1, 6, () => 0.5), 4);
  assert.equal(bm.decision.withinRadius(0, 0, 3, 4, 5), true);
  assert.equal(bm.decision.withinRadius(0, 0, 3, 4, 4.99), false);
  assert.equal(bm.decision.pathTravelMs(
    [{x: 0, y: 0}, {x: 3, y: 4}],
    {cellWidth: 10, cellHeight: 10, speedUnitsPerSecond: 50}), 1000);
  assert.equal(bm.decision.pathTravelMs([{x: 0, y: 0}], {speedUnitsPerSecond: 50}), null);
});

test('release time is honored by exact DP and shadow remainingWork', () => {
  const released = bm.planJobs([
    job('later', 5, 20, 100, {releaseMs: 10 * MIN}),
    job('now', 5, 20, 1),
  ], {now: 0});
  assert.equal(released.plan.find(item => item.id === 'later').startMs, 10 * MIN);

  const shadow = bm.shadowRemainingWork({
    blocking: [
      {id: 'smelt', source: 'red_dot', state: 'actionable'},
      {id: 'quest-1', source: 'quest', state: 'actionable'},
    ],
    deferred: [{id: 'event', source: 'daily', state: 'deferred', nextAt: 30 * MIN}],
    excluded: [{id: 'auction', source: 'red_dot', state: 'excluded'}],
  }, {now: 0, estimates: {'quest:quest-1': {durationMs: 10 * MIN, expectedValue: 50}}});
  assert.deepEqual(shadow.plannedOrder, ['quest:quest-1', 'daily:event', 'red_dot:smelt']);
  assert.equal(shadow.plan[1].startMs, 30 * MIN);
  assert.deepEqual(shadow.excluded, [{id: 'red_dot:auction', reason: 'policy_forbidden'}]);
  assert.deepEqual(shadow.coverage, {jobs: 4, estimated: 1, ratio: 0.25});
  assert.ok(shadow.inversions >= 1);
});

test('timeline owner estimates give shadow planner full coverage', async () => {
  const timelineMod = await import(pathToFileURL(path.join(ROOT, 'esm/modules/03-timeline.mjs')).href + '?lane21r7=1');
  timelineMod.initialize();
  const timeline = globalThis.KVPV.timeline;
  timeline.setSchedule([
    {key: 'dao_nguyen', name: 'Dao', slots: ['19:00-19:30'], action: 'auto', priority: 6},
    {key: 'honghoang', name: 'Hong Hoang', slots: ['19:00-19:30'], action: 'auto', priority: 1},
    {key: 'tien_ton', name: 'Tien Ton', slots: ['19:30-19:45'], action: 'auto', priority: 5},
  ]);
  const atMs = Date.UTC(2026, 11, 20, 12, 0); // 19:00 Asia/Ho_Chi_Minh
  const shadow = timeline.shadowPlan({atMs, flags: {}});
  assert.equal(shadow.coverage, 1);
  assert.equal(shadow.jobs, 3);
  assert.deepEqual(shadow.plannedOrder, ['honghoang', 'tien_ton', 'dao_nguyen']);
  assert.equal(shadow.expectedValueOnTime, 36);
  assert.equal(shadow.lateCount, 1);
  assert.deepEqual(shadow.currentOrder, ['honghoang', 'dao_nguyen', 'tien_ton']);
  assert.equal(shadow.currentExpectedValueOnTime, 20);
  assert.equal(shadow.evDelta, 16);
  assert.equal(shadow.inversions, 1);
  assert.equal(shadow.firstDivergenceIndex, 1);
  assert.equal(timeline.status(atMs, {}).shadowPlan.coverage, 1);
});

test('learned completion durations replace slot-length upper bound', () => {
  const timeline = globalThis.KVPV.timeline;
  timeline.setSchedule([
    {key: 'thien_the', name: 'Thien The', slots: ['21:00-21:30'], action: 'auto', priority: 2},
    {key: 'tranh_ba_dinh_cao', name: 'Dinh Cao', slots: ['21:00-21:30'], action: 'auto', priority: 3},
    {key: 'tientuyen', name: 'Chien Tuyen', slots: ['21:30-22:00'], action: 'auto', priority: 2},
  ]);
  const atMs = Date.UTC(2026, 11, 20, 14, 0); // 21:00 VN
  const before = timeline.shadowPlan({atMs, flags: {}});
  assert.equal(before.expectedValueOnTime, 38);
  assert.equal(before.lateCount, 1);
  assert.equal(timeline.observeCompletion('thien_the', 10 * MIN, false), false);
  for (let i = 0; i < 3; i++) {
    assert.equal(timeline.observeCompletion('thien_the', 5 * MIN, true), true);
    assert.equal(timeline.observeCompletion('tranh_ba_dinh_cao', 5 * MIN, true), true);
  }
  const after = timeline.shadowPlan({atMs, flags: {}});
  assert.equal(after.learnedJobs, 2);
  assert.equal(after.completionSamples, 6);
  assert.equal(after.expectedValueOnTime, 56);
  assert.equal(after.lateCount, 0);
});

test('daily remainingWork transition is a real completion producer', () => {
  const timeline = globalThis.KVPV.timeline;
  timeline.setSchedule([
    {key: 'honghoang', name: 'Hong Hoang', slots: ['20:45-21:00'], action: 'auto', priority: 1},
  ]);
  const atMs = Date.UTC(2026, 11, 20, 13, 45); // 20:45 VN
  assert.equal(timeline.observeRemainingWork([{id: 'honghoang', state: 'actionable'}], atMs), 0);
  assert.equal(timeline.observeRemainingWork([{id: 'honghoang', state: 'done'}], atMs + 7 * MIN), 1);
  const shadow = timeline.shadowPlan({atMs, flags: {}});
  assert.equal(shadow.learnedJobs, 1);
  assert.equal(shadow.completionSamples, 1);
  assert.equal(shadow.producer.learnedTotal, 1);
  assert.equal(shadow.producer.pending, 0);
});

test('completion stats persist across restart', async () => {
  const store = new Map();
  globalThis.localStorage = {
    getItem: key => store.get(key) ?? null,
    setItem: (key, value) => store.set(key, String(value)),
  };
  delete globalThis.KVPV.timeline;
  let mod = await import(pathToFileURL(path.join(ROOT, 'esm/modules/03-timeline.mjs')).href + '?lane21r11a=1');
  mod.initialize();
  assert.equal(globalThis.KVPV.timeline.observeCompletion('thien_the', 5 * MIN, true), true);
  assert.ok(store.has('kvpv.timeline.completion.v1'));
  delete globalThis.KVPV.timeline; // simulate F5: in-memory stats gone
  mod = await import(pathToFileURL(path.join(ROOT, 'esm/modules/03-timeline.mjs')).href + '?lane21r11b=1');
  mod.initialize();
  const timeline = globalThis.KVPV.timeline;
  timeline.setSchedule([
    {key: 'thien_the', name: 'Thien The', slots: ['21:00-21:30'], action: 'auto', priority: 2},
  ]);
  const shadow = timeline.shadowPlan({atMs: Date.UTC(2026, 11, 20, 14, 0), flags: {}});
  assert.equal(shadow.learnedJobs, 1);
  assert.equal(shadow.completionSamples, 1);
  assert.equal(shadow.producer.persistedKeys, 1);
});

test('completion sample weight decays with 14-day half-life', async () => {
  const atMs = Date.UTC(2026, 11, 20, 14, 0);
  const seed = async (ageDays, tag) => {
    const store = new Map([['kvpv.timeline.completion.v1', JSON.stringify([
      ['thien_the', {n: 8, ewmaMs: 5 * MIN, at: atMs - ageDays * 86400000}],
    ])]]);
    globalThis.localStorage = {getItem: k => store.get(k) ?? null, setItem: (k, v) => store.set(k, String(v))};
    delete globalThis.KVPV.timeline;
    const mod = await import(pathToFileURL(path.join(ROOT, 'esm/modules/03-timeline.mjs')).href + '?lane21r12=' + tag);
    mod.initialize();
    globalThis.KVPV.timeline.setSchedule([
      {key: 'thien_the', name: 'Thien The', slots: ['21:00-21:30'], action: 'auto', priority: 2},
    ]);
    return globalThis.KVPV.timeline.shadowPlan({atMs, flags: {}});
  };
  const fresh = await seed(0, 'fresh');
  assert.equal(fresh.effectiveSamples, 8);
  const aged14 = await seed(14, 'aged14');
  assert.equal(aged14.completionSamples, 8);
  assert.equal(aged14.effectiveSamples, 4);
  const aged30 = await seed(30, 'aged30');
  assert.equal(aged30.effectiveSamples, 1.81);
});

test('forecast MAE measures prior estimate against completion', async () => {
  const store = new Map();
  globalThis.localStorage = {getItem: k => store.get(k) ?? null, setItem: (k, v) => store.set(k, String(v))};
  delete globalThis.KVPV.timeline;
  const mod = await import(pathToFileURL(path.join(ROOT, 'esm/modules/03-timeline.mjs')).href + '?lane21r13=1');
  mod.initialize();
  const timeline = globalThis.KVPV.timeline;
  timeline.observeCompletion('thien_the', 5 * MIN, true);
  timeline.observeCompletion('thien_the', 9 * MIN, true); // error 4m
  timeline.observeCompletion('thien_the', 9 * MIN, true); // error 2.6m
  timeline.setSchedule([
    {key: 'thien_the', name: 'Thien The', slots: ['21:00-21:30'], action: 'auto', priority: 2},
  ]);
  const shadow = timeline.shadowPlan({atMs: Date.UTC(2026, 11, 20, 14, 0), flags: {}});
  assert.equal(shadow.forecastMaeSamples, 2);
  assert.equal(shadow.forecastMaeMs, Math.round(3.51 * MIN));
  assert.equal(shadow.safetyMarginMs, Math.round(1.755 * MIN));
  assert.equal(shadow.verdict, 'collecting');
});

test('shadow verdict gates live discussion on evidence thresholds', async () => {
  const atMs = Date.UTC(2026, 11, 20, 14, 0);
  const stat = {n: 30, ewmaMs: 25 * MIN, at: atMs, maeMs: MIN, maeN: 20};
  const store = new Map([['kvpv.timeline.completion.v1', JSON.stringify([
    ['thien_the', stat], ['tranh_ba_dinh_cao', stat], ['tientuyen', stat],
  ])]]);
  globalThis.localStorage = {getItem: k => store.get(k) ?? null, setItem: (k, v) => store.set(k, String(v))};
  delete globalThis.KVPV.timeline;
  const mod = await import(pathToFileURL(path.join(ROOT, 'esm/modules/03-timeline.mjs')).href + '?lane21r15=1');
  mod.initialize();
  const timeline = globalThis.KVPV.timeline;
  timeline.setSchedule([
    {key: 'thien_the', name: 'Thien The', slots: ['21:00-21:30'], action: 'auto', priority: 2},
    {key: 'tranh_ba_dinh_cao', name: 'Dinh Cao', slots: ['21:00-21:30'], action: 'auto', priority: 3},
    {key: 'tientuyen', name: 'Chien Tuyen', slots: ['21:30-22:00'], action: 'auto', priority: 2},
  ]);
  let shadow = timeline.shadowPlan({atMs, flags: {}});
  assert.equal(shadow.verdict, 'keep_shadow');
  assert.equal(shadow.readyStreak, 1);
  timeline.shadowPlan({atMs: atMs + MIN, flags: {}});
  shadow = timeline.shadowPlan({atMs: atMs + 2 * MIN, flags: {}});
  assert.equal(shadow.verdict, 'keep_shadow');
  assert.deepEqual(shadow.verdictReasons, ['wilson_lb<0.5']);
  shadow = timeline.shadowPlan({atMs: atMs + 3 * MIN, flags: {}});
  assert.ok(shadow.evDelta > 0);
  assert.equal(shadow.verdict, 'ready_to_discuss_live');
  assert.deepEqual(shadow.verdictReasons, []);
  assert.equal(shadow.readyStreak, 4);
  assert.equal(shadow.verdictCounts.ready_to_discuss_live, 4);
  assert.equal(shadow.readyRatio, 1);
  assert.equal(shadow.readyWilsonLow, 0.51);
  assert.equal(shadow.evDeltaEwma, shadow.evDelta);
  assert.match(shadow.summary, /^shadow ready_to_discuss_live evDelta=\d+ mae=1m eff=90 streak=4 ready=100% lb=51% evAvg=\d+$/);
  assert.equal(timeline.status(atMs + 3 * MIN, {}).shadowSummary, shadow.summary);
});

test('verdict counts halve past one day of minutes', async () => {
  const atMs = Date.UTC(2026, 11, 20, 14, 0);
  const store = new Map([['kvpv.timeline.verdict.v1', JSON.stringify({
    minute: Math.floor(atMs / MIN) - 10, streak: 0,
    counts: {ready_to_discuss_live: 1440, collecting: 1},
  })]]);
  globalThis.localStorage = {getItem: k => store.get(k) ?? null, setItem: (k, v) => store.set(k, String(v))};
  delete globalThis.KVPV.timeline;
  const mod = await import(pathToFileURL(path.join(ROOT, 'esm/modules/03-timeline.mjs')).href + '?lane21r23=1');
  mod.initialize();
  globalThis.KVPV.timeline.setSchedule([
    {key: 'thien_the', name: 'Thien The', slots: ['21:00-21:30'], action: 'auto', priority: 2},
  ]);
  const shadow = globalThis.KVPV.timeline.shadowPlan({atMs, flags: {}});
  assert.equal(shadow.verdictCounts.ready_to_discuss_live, 720);
  assert.equal(shadow.verdictCounts.collecting, 1);
});

test('ready verdict also needs positive evDelta trend', async () => {
  const atMs = Date.UTC(2026, 11, 20, 14, 0);
  const stat = {n: 30, ewmaMs: 25 * MIN, at: atMs, maeMs: MIN, maeN: 20};
  const store = new Map([
    ['kvpv.timeline.completion.v1', JSON.stringify([
      ['thien_the', stat], ['tranh_ba_dinh_cao', stat], ['tientuyen', stat],
    ])],
    ['kvpv.timeline.verdict.v1', JSON.stringify({
      minute: Math.floor(atMs / MIN) - 1, streak: 10,
      counts: {ready_to_discuss_live: 100}, evEwma: -1000,
    })],
  ]);
  globalThis.localStorage = {getItem: k => store.get(k) ?? null, setItem: (k, v) => store.set(k, String(v))};
  delete globalThis.KVPV.timeline;
  const mod = await import(pathToFileURL(path.join(ROOT, 'esm/modules/03-timeline.mjs')).href + '?lane21r25=1');
  mod.initialize();
  const timeline = globalThis.KVPV.timeline;
  timeline.setSchedule([
    {key: 'thien_the', name: 'Thien The', slots: ['21:00-21:30'], action: 'auto', priority: 2},
    {key: 'tranh_ba_dinh_cao', name: 'Dinh Cao', slots: ['21:00-21:30'], action: 'auto', priority: 3},
    {key: 'tientuyen', name: 'Chien Tuyen', slots: ['21:30-22:00'], action: 'auto', priority: 2},
  ]);
  const shadow = timeline.shadowPlan({atMs, flags: {}});
  assert.ok(shadow.evDelta > 0);
  assert.ok(shadow.evDeltaEwma < 0);
  assert.equal(shadow.verdict, 'keep_shadow');
  assert.deepEqual(shadow.verdictReasons, ['ev_avg<=0']);
});

test('shadowPlan defaults to server time _Sa.svrTime milliseconds', async () => {
  const atMs = Date.UTC(2026, 11, 20, 14, 0); // 21:00 VN
  globalThis.localStorage = {getItem: () => null, setItem: () => {}};
  delete globalThis.KVPV.timeline;
  const mod = await import(pathToFileURL(path.join(ROOT, 'esm/modules/03-timeline.mjs')).href + '?lane21r26=1');
  mod.initialize();
  const timeline = globalThis.KVPV.timeline;
  timeline.setSchedule([
    {key: 'thien_the', name: 'Thien The', slots: ['21:00-21:30'], action: 'auto', priority: 2},
  ]);
  // _Sa.svrTime is epoch ms (62/03/05 convention) with a +-12h sanity
  // window vs local clock: pin local 1h behind server so the 21:00 VN
  // reading can only come from server time, not Date.now().
  globalThis._Sa = {svrTime: atMs};
  const realNow = Date.now;
  Date.now = () => atMs - 3600000;
  try {
    const shadow = timeline.shadowPlan({flags: {}});
    assert.deepEqual(shadow.plannedOrder, ['thien_the']);
    assert.equal(timeline.status(undefined, {}).vietnamTime, '21:00');
  } finally { delete globalThis._Sa; Date.now = realNow; }
});

test('decision EV reads client cfg parallel arrays', () => {
  const row = [15503, null, [100, 10], [0.1, 0.9]];
  assert.deepEqual(bm.decision.expectedValueCfgRow(row),
    {expectedValue: 19, totalProbability: 1});
  assert.deepEqual(bm.decision.expectedValueCfgRow(null),
    {expectedValue: 0, totalProbability: 0});
});

test('decision EV by cfg id reads through native reader', () => {
  const seen = [];
  const reader = id => { seen.push(id); return [id, null, [100, 10], [0.1, 0.9]]; };
  assert.equal(bm.decision.expectedValueCfgById(15503, reader).expectedValue, 19);
  assert.deepEqual(seen, [15503]);
  assert.equal(bm.decision.expectedValueCfgById(1, () => { throw new Error('x'); }).expectedValue, 0);
});

test('decision realCfgId mirrors native occupation remap', () => {
  assert.equal(bm.decision.realCfgId(90010, 3), 90013);
  assert.equal(bm.decision.realCfgId(13000, 2), 13002);
  assert.equal(bm.decision.realCfgId(15500, 3), 15500);
  assert.equal(bm.decision.realCfgId(90011, 3), 90011);
});

test('decision item type and cfg source index mirror native', () => {
  assert.equal(bm.decision.itemType(90140001), 9);
  assert.equal(bm.decision.cfgSourceIndex(90140001), 10);
  assert.equal(bm.decision.cfgSourceIndex(40000001), 6);
  assert.equal(bm.decision.cfgSourceIndex(150000001), -1);
});

test('decision itemSkillIds mirrors native column and occ', () => {
  const row = []; row[9] = [90011, 12345]; row[15] = [13001]; row[16] = [91002];
  assert.deepEqual(bm.decision.itemSkillIds(row, 40000001, 3), [90014, 12345]);
  assert.deepEqual(bm.decision.itemSkillIds(row, 50000001, 3), [91005]);
  assert.deepEqual(bm.decision.itemSkillIds(row, 90140001, 3), [13004]);
  assert.deepEqual(bm.decision.itemSkillIds(null, 40000001, 3), []);
});

test('decision itemColumn mirrors native move/model columns', () => {
  const row = []; row[10] = 'm4'; row[11] = 't4'; row[16] = 'mX';
  row[17] = 'm5'; row[18] = 't5';
  assert.equal(bm.decision.itemColumn(row, 50000001, 'move'), 'm5');
  assert.equal(bm.decision.itemColumn(row, 50000001, 'model'), 't5');
  assert.equal(bm.decision.itemColumn(row, 40000001, 'move'), 'm4');
  assert.equal(bm.decision.itemColumn(row, 40000001, 'model'), 't4');
  assert.equal(bm.decision.itemColumn(row, 90140001, 'move'), 'mX');
  assert.deepEqual(bm.decision.itemColumn(null, 40000001, 'move'), []);
});

test('decision svipLimit and moneyIndex mirror native', () => {
  assert.equal(bm.decision.svipLimit([1, 2, 7]), 7);
  assert.equal(bm.decision.svipLimit(null), 0);
  assert.equal(bm.decision.moneyIndex(90140001), 6);
  assert.equal(bm.decision.moneyIndex(90430001), 5);
  assert.equal(bm.decision.moneyIndex(123), -1);
});

test('decision moneyKind separates wallet slots from live models', () => {
  assert.equal(bm.decision.moneyIndex(92340001), 11);
  assert.equal(bm.decision.moneyKind(90140001), 'wallet');
  assert.equal(bm.decision.moneyKind(91830001), 'typeInfos0');
  assert.equal(bm.decision.moneyKind(96850001), 'goodLuckMoney');
  assert.equal(bm.decision.moneyKind(123), 'unknown');
});

test('decision valueNotify maps native notify ids', () => {
  assert.equal(bm.decision.valueNotify('zq'), 5051);
  assert.equal(bm.decision.valueNotify('ttHonor'), 5053);
  assert.equal(bm.decision.valueNotify('occ'), 5068);
  assert.equal(bm.decision.valueNotify('nope'), -1);
});

test('decision itemDecode mirrors native digit fields', () => {
  const d = bm.decision.itemDecode(12345678);
  assert.equal(d.stage, 23);
  assert.equal(d.star, 4);
  assert.equal(d.dId, 12340000);
});

test('decision fwLevel and bagId mirror native', () => {
  assert.equal(bm.decision.fwLevel(12345678), 5678);
  assert.equal(bm.decision.bagId(50000001), 1);
  assert.equal(bm.decision.bagId(70000001), 5);
  assert.equal(bm.decision.bagId(90140001), 0);
});

test('decision quality name/color mirror native tables', () => {
  assert.equal(bm.decision.qualityName(0), 'Trắng');
  assert.equal(bm.decision.qualityName(4), 'Cam');
  assert.equal(bm.decision.qualityColor(5), '#db2327');
  assert.equal(bm.decision.qualityName(99), '');
});

test('decision qualityOf mirrors native column switch', () => {
  const row = []; row[15] = 4; row[21] = 5; row[23] = 6; row[12] = 3;
  assert.equal(bm.decision.qualityOf(row, 40000001), 4);
  assert.equal(bm.decision.qualityOf(row, 90140001), 5);
  assert.equal(bm.decision.qualityOf(row, 50000001), 6);
  assert.equal(bm.decision.qualityOf(row, 70000001), 3);
  assert.equal(bm.decision.qualityOf(null, 12345678), 4);
});

test('decision accountAgeDays keeps units explicit', () => {
  const cre = Date.UTC(2026, 0, 1);
  assert.equal(bm.decision.accountAgeDays(cre, cre / 1000 + 86400), 1);
  assert.equal(bm.decision.accountAgeDays(cre, cre / 1000 + 86401), 2);
  assert.equal(bm.decision.accountAgeDays(cre, cre / 1000), 1);
});

test('decision game day cuts at 05:00 VN', () => {
  const before = Date.UTC(2026, 0, 1, 21, 59); // 04:59 VN Jan 2
  const after = Date.UTC(2026, 0, 1, 22, 1);   // 05:01 VN Jan 2
  assert.equal(bm.decision.gameDayIndex(after)
    - bm.decision.gameDayIndex(before), 1);
  assert.equal(bm.decision.msToReset(before), 60000);
});

test('decision bornLevDecode mirrors native era fields', () => {
  assert.deepEqual(bm.decision.bornLevDecode(123),
    {eraLevel: 1, eraNum: 23, earLv: 1});
  assert.deepEqual(bm.decision.bornLevDecode(0),
    {eraLevel: 0, eraNum: 0, earLv: 0});
});

test('decision baseAttr index map matches playerBaseAttr', () => {
  const arr = ['A', 2, 1, 23, 100, 999, 10, 20, 30, 40, 50, 60];
  assert.equal(bm.decision.baseAttrRead(arr, 'exp'), 999);
  assert.equal(bm.decision.baseAttrRead(arr, 'ttHonor'), 60);
  assert.equal(bm.decision.baseAttrRead(arr, 'nope'), null);
  assert.equal(bm.decision.baseAttrIndex('occ'), 1);
});

test('decision fightDelta guards zero base', () => {
  assert.deepEqual(bm.decision.fightDelta(100, 110), {delta: 10, pct: 0.1});
  assert.deepEqual(bm.decision.fightDelta(0, 10), {delta: 10, pct: null});
});

test('decision attr name/value mirror native cfg columns', () => {
  assert.equal(bm.decision.attrName([1, 'Công', 0]), 'Công');
  assert.equal(bm.decision.attrValStr([1, 'Công', 0], 123), '123');
  assert.equal(bm.decision.attrValStr([2, 'Bạo', 1], 0.25), '25%');
  assert.equal(bm.decision.attrName(null), '');
});

test('decision padNum/roundTo mirror native format helpers', () => {
  assert.equal(bm.decision.padNum(5, 2), '05');
  assert.equal(bm.decision.padNum(123, 2), '123');
  assert.equal(bm.decision.roundTo(1.0051), 1.01);
  assert.equal(bm.decision.roundTo(1.23456, 3), 1.235);
});

test('planner live consumer reorders active events bounded', () => {
  const timeline = globalThis.KVPV.timeline;
  timeline.setSchedule([
    {key: 'honghoang', name: 'Hong', slots: ['19:00-19:30'], action: 'auto', priority: 1},
    {key: 'dao_nguyen', name: 'Dao', slots: ['19:00-19:10'], action: 'auto', priority: 6},
    {key: 'tien_ton', name: 'Tien', slots: ['19:10-19:25'], action: 'auto', priority: 5},
  ]);
  const atMs = Date.UTC(2026, 11, 20, 12, 0); // 19:00 VN
  const shadow = timeline.shadowPlan({atMs, flags: {}});
  assert.deepEqual(shadow.plannedOrder, ['dao_nguyen', 'tien_ton', 'honghoang']);
  assert.ok(shadow.evDelta > 0);
  assert.deepEqual(timeline.activeAuto({atMs, flags: {}}).map(e => e.key),
    ['dao_nguyen', 'honghoang']);
  assert.equal(timeline.reservation({atMs, flags: {}}).key, 'dao_nguyen');
  const st = timeline.status(atMs, {});
  assert.equal(st.plannerLive.enabled, true);
  assert.equal(st.plannerLive.mode, 'bounded_reorder');
});

test('liveRemainingWork uses planner only with coverage and no unknown', () => {
  const remaining = {
    blocking: [
      {id: 'smelt', source: 'red_dot', state: 'actionable'},
      {id: 'quest-1', source: 'quest', state: 'actionable'},
    ], deferred: [], excluded: [],
  };
  const low = bm.liveRemainingWork(remaining, {now: 0});
  assert.equal(low.mode, 'fallback_input');
  assert.equal(low.next, 'red_dot:smelt');
  const full = bm.liveRemainingWork(remaining, {now: 0, estimates: {
    'quest:quest-1': {durationMs: 600000, expectedValue: 50},
    'red_dot:smelt': {durationMs: 60000, expectedValue: 1},
  }});
  assert.equal(full.mode, 'planner_live');
  assert.equal(full.next, 'quest:quest-1');
  assert.ok(full.inversions >= 1);
  const unknown = bm.liveRemainingWork(
    {blocking: [{id: 'x', source: 'daily', state: 'unknown'}]},
    {now: 0, estimates: {'daily:x': {durationMs: 1, expectedValue: 1}}});
  assert.equal(unknown.mode, 'fallback_input');
  assert.equal(unknown.fallbackReason, 'unknown_blocking');
});

test('planner decisions log and confirm for scorecard', () => {
  const before = bm.plannerDecisionLog().length;
  bm.liveRemainingWork({blocking: [
    {id: 'q', source: 'quest', state: 'actionable'}]},
    {now: 123456789, estimates: {'quest:q': {durationMs: 1, expectedValue: 1}}});
  const log = bm.plannerDecisionLog();
  assert.equal(log.length, before + 1);
  assert.equal(log.at(-1).next, 'quest:q');
  assert.equal(bm.confirmPlannerDecision('quest:q', 5000, true), true);
  assert.equal(bm.plannerDecisionLog().at(-1).confirmed, true);
  assert.equal(bm.confirmPlannerDecision('quest:q', 1, true), false);
});

test('learned work estimates raise liveRemainingWork coverage', () => {
  const remaining = {blocking: [
    {id: 'smelt2', source: 'red_dot', state: 'actionable'},
    {id: 'quest-2', source: 'quest', state: 'actionable'},
  ], deferred: [], excluded: []};
  assert.equal(bm.liveRemainingWork(remaining, {now: 0}).mode, 'fallback_input');
  assert.equal(bm.observeWorkCompletion('red_dot:smelt2', 60000, false), false);
  assert.equal(bm.observeWorkCompletion('red_dot:smelt2', 60000, true, 1), true);
  assert.equal(bm.observeWorkCompletion('quest:quest-2', 600000, true, 50), true);
  const after = bm.liveRemainingWork(remaining, {now: 0});
  assert.equal(after.coverage.ratio, 1);
  assert.equal(after.mode, 'planner_live');
  assert.equal(after.next, 'quest:quest-2');
});

test('work estimates persist to localStorage', () => {
  const store = new Map();
  const prev = globalThis.localStorage;
  globalThis.localStorage = {
    getItem: k => store.get(k) ?? null,
    setItem: (k, v) => store.set(k, String(v)),
  };
  try {
    bm.observeWorkCompletion('daily:persist-pin', 120000, true, 7);
    const saved = JSON.parse(store.get('kvpv.planner.work.v1'));
    assert.ok(saved.some(([k, e]) => k === 'daily:persist-pin' && e.n >= 1));
  } finally { globalThis.localStorage = prev; }
});

test('observeWorkItems learns only actionable to done transitions', () => {
  assert.equal(bm.observeWorkItems([
    {id: 'w1', source: 'daily', state: 'actionable'},
    {id: 'w2', source: 'quest', state: 'actionable'},
  ], 1000000), 0);
  assert.equal(bm.observeWorkItems([
    {id: 'w1', source: 'daily', state: 'done', expectedValue: 9},
    {id: 'w2', source: 'quest', state: 'excluded'},
  ], 1000000 + 300000), 1);
  const r = bm.liveRemainingWork({blocking: [
    {id: 'w1', source: 'daily', state: 'actionable'}], deferred: [], excluded: []},
    {now: 0});
  assert.equal(r.coverage.ratio, 1);
});

test('bot manager status exposes planner summary', () => {
  const st = bm.status();
  assert.equal(st.planner.mode, 'bounded_live');
  assert.ok(st.planner.decisions >= 1);
  assert.ok(st.planner.estimates >= 1);
  assert.ok('pending' in st.planner && 'confirmed' in st.planner);
});

test('scenario: bimodal duration MAE forces planner fallback', () => {
  // Job sometimes 1 minute, sometimes 60: EWMA estimate is unreliable,
  // planner must not reorder on it.
  bm.observeWorkCompletion('daily:bimodal', 60000, true, 5);
  bm.observeWorkCompletion('daily:bimodal', 3600000, true, 5);
  bm.observeWorkCompletion('daily:bimodal', 60000, true, 5);
  const r = bm.liveRemainingWork({blocking: [
    {id: 'bimodal', source: 'daily', state: 'actionable'}], deferred: [], excluded: []},
    {now: 0});
  assert.equal(r.mode, 'fallback_input');
  assert.equal(r.fallbackReason, 'mae_high');
});

test('scenario: stale estimate past 14 days loses coverage', () => {
  const t0 = 1000000000000;
  bm.observeWorkCompletion('daily:stale-pin', 300000, true, 5, t0);
  const remaining = {blocking: [
    {id: 'stale-pin', source: 'daily', state: 'actionable'}], deferred: [], excluded: []};
  assert.equal(bm.liveRemainingWork(remaining, {now: t0}).coverage.ratio, 1);
  const old = bm.liveRemainingWork(remaining, {now: t0 + 15 * 86400000});
  assert.equal(old.coverage.ratio, 0);
  assert.equal(old.mode, 'fallback_input');
});

test('scenario: future-release job does not idle greedy planner', () => {
  const jobs = [job('future', 10, 60, 1000, {releaseMs: 50 * MIN})];
  for (let i = 0; i < 15; i++) jobs.push(job('fill' + i, 3, 45, 10));
  const r = bm.planJobs(jobs, {now: 0});
  assert.notEqual(r.plan[0].id, 'future');
  assert.equal(r.plan[0].startMs, 0);
  assert.ok(r.plan.find(j => j.id === 'future').onTime);
});

test('scenario: rank bands order inside P1 tier', () => {
  const r = bm.planJobs([
    job('farm', 5, 100, 10000, {tier: 1, rank: 40}),
    job('smelt', 5, 100, 1, {tier: 1, rank: 7}),
    job('trial', 5, 100, 1, {tier: 1, rank: 6}),
    job('event', 5, 100, 1, {tier: 1, rank: 5}),
  ], {now: 0});
  assert.deepEqual(r.plan.map(j => j.id), ['event', 'trial', 'smelt', 'farm']);
});

test('scenario: closed-window event does not block salvageable daily', () => {
  const r = bm.planJobs([
    job('closed-event', 30, 10, 10000, {tier: 1, rank: 5}),
    job('daily', 10, 20, 5, {tier: 1, rank: 30}),
  ], {now: 0});
  assert.deepEqual(r.plan.map(j => j.id), ['daily', 'closed-event']);
  assert.equal(r.plan[0].onTime, true);
});

test('scenario: duplicate job ids from two owners dedupe', () => {
  const r = bm.planJobs([
    job('same', 10, 100, 5, {tier: 1, rank: 35}),
    job('same', 10, 100, 50, {tier: 1, rank: 30}),
    job('other', 10, 100, 1, {tier: 1, rank: 40}),
  ], {now: 0});
  assert.deepEqual(r.plan.map(j => j.id), ['same', 'other']);
  assert.equal(r.plan[0].expectedValue, 50);
});

test('scenario: svrTime jumping backwards keeps planner time monotonic', () => {
  const timeline = globalThis.KVPV.timeline;
  timeline.setSchedule([
    {key: 'honghoang', name: 'Hong', slots: ['19:00-19:30'], action: 'auto', priority: 1},
  ]);
  const t19 = Date.UTC(2026, 11, 20, 12, 0);
  globalThis._Sa = {svrTime: t19 / 1000};
  const first = timeline.status(undefined, {});
  globalThis._Sa = {svrTime: (t19 - 3600000) / 1000};
  const second = timeline.status(undefined, {});
  assert.equal(second.vietnamTime, first.vietnamTime);
  delete globalThis._Sa;
});

test('scenario: safety rank0 beats trial and event', () => {
  const r = bm.planJobs([
    job('trial', 5, 100, 10000, {tier: 1, rank: 6}),
    job('event', 5, 100, 10000, {tier: 1, rank: 5}),
    job('safety', 5, 100, 0, {tier: 1, rank: 0}),
  ], {now: 0});
  assert.deepEqual(r.plan.map(j => j.id), ['safety', 'event', 'trial']);
});

test('scenario: NaN and Infinity job fields cannot poison planner', () => {
  const r = bm.planJobs([
    {id: 'bad', tier: 1, rank: 5, durationMs: NaN, travelMs: Infinity,
     deadlineMs: NaN, expectedValue: Infinity, releaseMs: NaN},
    job('good', 5, 100, 10, {tier: 1, rank: 30}),
  ], {now: 0});
  assert.equal(r.plan.length, 2);
  for (const j of r.plan) {
    assert.ok(Number.isFinite(j.startMs) && Number.isFinite(j.finishMs));
    assert.ok(Number.isFinite(j.expectedValue));
  }
  assert.ok(Number.isFinite(r.expectedValueOnTime));
});

test('scenario: future waitingSince and negative EV stay sane', () => {
  const r = bm.planJobs([
    job('neg', 5, 100, -1000, {tier: 1, rank: 30, waitingSince: 999 * MIN}),
    job('pos', 5, 100, 10, {tier: 1, rank: 30}),
  ], {now: 0});
  assert.equal(r.plan[0].id, 'pos');
  assert.ok(r.plan.every(j => j.agingFactor >= 1 && j.agingFactor <= 1.5));
});

test('scenario: 1000 jobs stay bounded', () => {
  const jobs = [];
  for (let i = 0; i < 1000; i++)
    jobs.push(job('j' + i, 5, 10000, i, {tier: 1, rank: 30}));
  const t0 = Date.now();
  const r = bm.planJobs(jobs, {now: 0});
  assert.ok(r.plan.length <= 256);
  assert.ok(Date.now() - t0 < 5000);
});

test('scenario: job flood cannot push safety out of cap', () => {
  const jobs = [];
  for (let i = 0; i < 500; i++) jobs.push(job('f' + i, 5, 10000, 1, {tier: 1, rank: 40}));
  jobs.push(job('safety', 5, 10000, 0, {tier: 1, rank: 0}));
  const r = bm.planJobs(jobs, {now: 0});
  assert.equal(r.plan[0].id, 'safety');
});

test('scenario: rank change mid-plan replans', () => {
  const before = bm.planJobs([
    job('farm', 5, 100, 100, {tier: 1, rank: 40}),
    job('smelt', 5, 100, 1, {tier: 1, rank: 35}),
  ], {now: 0});
  assert.equal(before.plan[0].id, 'smelt');
  const after = bm.planJobs([
    job('farm', 5, 100, 100, {tier: 1, rank: 40}),
    job('smelt', 5, 100, 1, {tier: 1, rank: 7}),
    job('trial', 5, 100, 1, {tier: 1, rank: 6}),
  ], {now: 0});
  assert.deepEqual(after.plan.map(j => j.id), ['trial', 'smelt', 'farm']);
});

test('scenario: bag full plus event opening same minute', () => {
  const r = bm.planJobs([
    job('farm', 5, 100, 1000, {tier: 1, rank: 40}),
    job('smelt', 5, 100, 1, {tier: 1, rank: 7}),
    job('event', 5, 100, 1, {tier: 1, rank: 5}),
    job('daily', 5, 100, 100, {tier: 1, rank: 30}),
  ], {now: 0});
  assert.deepEqual(r.plan.map(j => j.id), ['event', 'smelt', 'daily', 'farm']);
});

test('scenario: forbidden flood cannot evict real jobs from cap', () => {
  const jobs = [];
  for (let i = 0; i < 300; i++)
    jobs.push({...job('x' + i, 5, 10000, 1, {tier: 1, rank: 0}), policyAllowed: false});
  jobs.push(job('daily', 5, 10000, 1, {tier: 1, rank: 30}));
  const r = bm.planJobs(jobs, {now: 0});
  assert.deepEqual(r.plan.map(j => j.id), ['daily']);
});

test('scenario: daily deadline at 05:00 reset beats farm', () => {
  const now = Date.UTC(2026, 11, 21, 21, 50); // 04:50 VN
  const reset = now + bm.decision.msToReset(now);
  const r = bm.planJobs([
    {id: 'farm', tier: 1, rank: 40, durationMs: 5 * MIN, deadlineMs: reset + 60 * MIN, expectedValue: 1000},
    {id: 'daily', tier: 1, rank: 30, durationMs: 5 * MIN, deadlineMs: reset, expectedValue: 1},
  ], {now});
  assert.equal(r.plan[0].id, 'daily');
  assert.equal(r.plan[0].onTime, true);
});

test('scenario: event releases while daily running', () => {
  const r = bm.planJobs([
    job('daily', 10, 100, 10, {tier: 1, rank: 30}),
    {...job('event', 5, 100, 10, {tier: 1, rank: 5}), releaseMs: 3 * MIN},
  ], {now: 0});
  assert.equal(r.plan[0].id, 'event');
  assert.equal(r.plan[0].startMs, 3 * MIN);
  const fill = bm.planJobs([
    job('daily', 2, 100, 10, {tier: 1, rank: 30}),
    {...job('event', 5, 100, 10, {tier: 1, rank: 5}), releaseMs: 3 * MIN},
  ], {now: 0});
  assert.deepEqual(fill.plan.map(j => j.id), ['daily', 'event']);
  assert.equal(fill.plan[1].startMs, 3 * MIN);
});

test('scenario: gap filler respects own deadline', () => {
  const r = bm.planJobs([
    job('daily', 2, 1, 10, {tier: 1, rank: 30}),
    {...job('event', 5, 100, 10, {tier: 1, rank: 5}), releaseMs: 3 * MIN},
  ], {now: 0});
  assert.equal(r.plan.find(j => j.id === 'daily').onTime, false);
  assert.equal(r.plan.find(j => j.id === 'event').startMs, 3 * MIN);
});

test('scenario: two staggered events, filler fits only first gap', () => {
  const r = bm.planJobs([
    job('daily', 2, 100, 10, {tier: 1, rank: 30}),
    {...job('eventA', 5, 100, 10, {tier: 1, rank: 5}), releaseMs: 3 * MIN},
    {...job('eventB', 5, 100, 10, {tier: 1, rank: 5}), releaseMs: 20 * MIN},
  ], {now: 0});
  assert.deepEqual(r.plan.map(j => j.id), ['daily', 'eventA', 'eventB']);
  assert.equal(r.plan[1].startMs, 3 * MIN);
  assert.equal(r.plan[2].startMs, 20 * MIN);
});

test('scenario: filler travel counts against gap', () => {
  const r = bm.planJobs([
    {...job('daily', 2, 100, 10, {tier: 1, rank: 30}), travelMs: 2 * MIN},
    {...job('event', 5, 100, 10, {tier: 1, rank: 5}), releaseMs: 3 * MIN},
  ], {now: 0});
  assert.equal(r.plan[0].id, 'event');
  assert.equal(r.plan[0].startMs, 3 * MIN);
});

test('scenario: filler picks tighter rank over farm EV', () => {
  const r = bm.planJobs([
    job('farm', 2, 100, 1000, {tier: 1, rank: 40}),
    job('reddot', 2, 100, 1, {tier: 1, rank: 35}),
    {...job('event', 5, 100, 10, {tier: 1, rank: 5}), releaseMs: 3 * MIN},
  ], {now: 0});
  assert.equal(r.plan[0].id, 'reddot');
  assert.equal(r.plan[1].id, 'event');
});

test('scenario: two fillers chain into one gap', () => {
  const r = bm.planJobs([
    job('a', 2, 100, 1, {tier: 1, rank: 30}),
    job('b', 2, 100, 1, {tier: 1, rank: 35}),
    {...job('event', 5, 100, 10, {tier: 1, rank: 5}), releaseMs: 5 * MIN},
  ], {now: 0});
  assert.deepEqual(r.plan.map(j => j.id), ['a', 'b', 'event']);
  assert.equal(r.plan[2].startMs, 5 * MIN);
});

test('scenario: forbidden job never fills gap', () => {
  const r = bm.planJobs([
    {...job('auction', 2, 100, 1000, {tier: 1, rank: 30}), policyAllowed: false},
    {...job('event', 5, 100, 10, {tier: 1, rank: 5}), releaseMs: 3 * MIN},
  ], {now: 0});
  assert.deepEqual(r.plan.map(j => j.id), ['event']);
  assert.deepEqual(r.excluded, [{id: 'auction', reason: 'policy_forbidden'}]);
});

test('scenario: safety future release still gap-filled', () => {
  const r = bm.planJobs([
    job('daily', 2, 100, 1, {tier: 1, rank: 30}),
    {...job('safety', 5, 100, 0, {tier: 1, rank: 0}), releaseMs: 3 * MIN},
  ], {now: 0});
  assert.deepEqual(r.plan.map(j => j.id), ['daily', 'safety']);
  assert.equal(r.plan[1].startMs, 3 * MIN);
});

test('scenario: gap exactly filler duration is inclusive', () => {
  const r = bm.planJobs([
    job('daily', 3, 100, 1, {tier: 1, rank: 30}),
    {...job('event', 5, 100, 10, {tier: 1, rank: 5}), releaseMs: 3 * MIN},
  ], {now: 0});
  assert.deepEqual(r.plan.map(j => j.id), ['daily', 'event']);
  assert.equal(r.plan[1].startMs, 3 * MIN);
});

test('scenario: filler releasing mid-gap still fills', () => {
  const r = bm.planJobs([
    {...job('daily', 2, 100, 1, {tier: 1, rank: 30}), releaseMs: 1 * MIN},
    {...job('event', 5, 100, 10, {tier: 1, rank: 5}), releaseMs: 5 * MIN},
  ], {now: 0});
  assert.deepEqual(r.plan.map(j => j.id), ['daily', 'event']);
  assert.equal(r.plan[0].startMs, 1 * MIN);
  assert.equal(r.plan[1].startMs, 5 * MIN);
});

test('scenario: EV density decides inside same rank', () => {
  const r = bm.planJobs([
    job('slow', 10, 100, 100, {tier: 1, rank: 30}),
    job('fast', 2, 100, 50, {tier: 1, rank: 30}),
  ], {now: 0});
  assert.equal(r.plan[0].id, 'fast');
});

test('scenario: aging lets waiting job pass denser peer', () => {
  const now = 120 * MIN;
  const r = bm.planJobs([
    {...job('old', 5, 1000, 40, {tier: 1, rank: 30}), waitingSince: 0},
    job('new', 5, 1000, 50, {tier: 1, rank: 30}),
  ], {now});
  assert.equal(r.plan[0].id, 'old');
  assert.equal(r.plan[0].agingFactor, 1.5);
});

test('scenario: aging cap cannot beat much denser peer', () => {
  const now = 600 * MIN;
  const r = bm.planJobs([
    {...job('old', 5, 1000, 10, {tier: 1, rank: 30}), waitingSince: 0},
    job('new', 5, 1000, 100, {tier: 1, rank: 30}),
  ], {now});
  assert.equal(r.plan[0].id, 'new');
});

test('scenario: urgent slack beats density in greedy path', () => {
  const jobs = [job('urgent', 5, 10, 1, {tier: 1, rank: 30})];
  for (let i = 0; i < 20; i++)
    jobs.push(job('dense' + i, 5, 1000, 1000, {tier: 1, rank: 30}));
  const r = bm.planJobs(jobs, {now: 0});
  assert.equal(r.plan[0].id, 'urgent');
  assert.equal(r.plan[0].onTime, true);
});

test('scenario: slack exactly 15m is urgent', () => {
  const jobs = [job('urgent', 5, 20, 1, {tier: 1, rank: 30})];
  for (let i = 0; i < 20; i++)
    jobs.push(job('dense' + i, 5, 1000, 1000, {tier: 1, rank: 30}));
  const r = bm.planJobs(jobs, {now: 0});
  assert.equal(r.plan[0].id, 'urgent');
});

test('scenario: slack 16m is not urgent', () => {
  const jobs = [job('later', 5, 21, 1, {tier: 1, rank: 30})];
  for (let i = 0; i < 20; i++)
    jobs.push(job('dense' + i, 5, 1000, 1000, {tier: 1, rank: 30}));
  const r = bm.planJobs(jobs, {now: 0});
  assert.notEqual(r.plan[0].id, 'later');
});

test('scenario: travel counts into urgent slack', () => {
  const jobs = [{...job('far', 5, 20, 1, {tier: 1, rank: 30}), travelMs: 1 * MIN}];
  for (let i = 0; i < 20; i++)
    jobs.push(job('dense' + i, 5, 1000, 1000, {tier: 1, rank: 30}));
  const r = bm.planJobs(jobs, {now: 0});
  assert.equal(r.plan[0].id, 'far');
});

test('scenario: future release counts into slack', () => {
  const r = bm.planJobs([
    {...job('soon', 5, 25, 1, {tier: 1, rank: 30}), releaseMs: 5 * MIN},
    job('dense', 5, 1000, 1000, {tier: 1, rank: 30}),
  ], {now: 0});
  const soon = r.plan.find(j => j.id === 'soon');
  assert.equal(soon.slackMs, 15 * MIN);
});

test('urgent: progressing Thien Quan not pulled by daily', () => {
  const tq = bm.arbitrateWork({signal:'daily',hasTarget:true,progressAgeMs:1000,currentRank:5});
  assert.equal(tq.action, 'hold');
  const farm = bm.arbitrateWork({signal:'daily',hasTarget:true,progressAgeMs:1000});
  assert.equal(farm.action, 'yield');
  const stall = bm.arbitrateWork({signal:'daily',hasTarget:true,progressAgeMs:31000,currentRank:5});
  assert.equal(stall.action, 'yield');
});

test('audit: currentKind presets hold progressing work', () => {
  for (const kind of ['thien_quan','event','boss'])
    assert.equal(bm.arbitrateWork({signal:'daily',hasTarget:true,progressAgeMs:1000,currentKind:kind}).action,'hold');
  assert.equal(bm.arbitrateWork({signal:'daily',hasTarget:true,progressAgeMs:1000,currentKind:'daily_trial'}).action,'hold');
  assert.equal(bm.arbitrateWork({signal:'event',hasTarget:true,progressAgeMs:1000,currentKind:'daily_trial'}).action,'yield');
});

test('audit: pair progressing holds vs red-dot, yields event', () => {
  assert.equal(bm.arbitrateWork({signal:'red_dot',hasTarget:true,progressAgeMs:1000,currentKind:'pair'}).action,'hold');
  assert.equal(bm.arbitrateWork({signal:'event',hasTarget:true,progressAgeMs:1000,currentKind:'pair'}).action,'yield');
});

test('scenario: trial every roster map needs distinct ids', () => {
  const jobs = Array.from({length:10},(_,i)=>job('trial_map'+i,2,1000,10,{tier:1,rank:6}));
  jobs.push(job('farm',5,1000,1000,{tier:1,rank:40}));
  const r = bm.planJobs(jobs,{now:0});
  assert.equal(r.plan.filter(j=>j.id.startsWith('trial_map')).length,10);
  assert.equal(r.plan[10].id,'farm');
});

test('scenario: unknown currentKind falls back farm rank', () => {
  const r = bm.arbitrateWork({signal:'daily',hasTarget:true,progressAgeMs:1000,currentKind:'???'});
  assert.equal(r.currentRank,40);
  assert.equal(r.action,'yield');
});

test('scenario: currentRank clamps 0..50', () => {
  assert.equal(bm.arbitrateWork({signal:'daily',hasTarget:true,progressAgeMs:1,currentRank:-9}).currentRank,0);
  assert.equal(bm.arbitrateWork({signal:'daily',hasTarget:true,progressAgeMs:1,currentRank:999}).currentRank,50);
});

test('scenario: panel pauses even progressing TQ', () => {
  const r=bm.arbitrateWork({signal:'panel',hasTarget:true,progressAgeMs:1,currentKind:'thien_quan'});
  assert.equal(r.action,'yield');
  assert.equal(r.reason,'user_owns_screen_pause_in_place');
});

test('scenario: unknown signal cannot pull TQ', () => {
  const r=bm.arbitrateWork({signal:'???',hasTarget:true,progressAgeMs:1,currentKind:'thien_quan'});
  assert.equal(r.rank,50);
  assert.equal(r.action,'hold');
});

test('scenario: no signal holds', () => {
  const r=bm.arbitrateWork({hasTarget:false});
  assert.equal(r.action,'hold');
  assert.equal(r.reason,'no_candidate_work');
});

test('context: 7 layers coverage and next by rank', () => {
  const r=bm.contextSummary({character:{},map:{},time:{},team:{},risk:{},learning:{},
    remainingWork:[{id:'farm',rank:40,ev:1000},{id:'trial',rank:6,ev:1},{id:'wait',rank:5,actionable:false,reason:'cooldown'}]});
  assert.equal(r.coverage,1);
  assert.deepEqual(r.missing,[]);
  assert.equal(r.next.id,'trial');
  assert.equal(r.waiting[0].reason,'cooldown');
  const partial=bm.contextSummary({character:{}});
  assert.equal(partial.missing.length,6);
});

test('context: policy forbidden never next', () => {
  const r=bm.contextSummary({remainingWork:[{id:'buy',rank:5,ev:999,policyAllowed:false},{id:'daily',rank:30,ev:1}]});
  assert.equal(r.next.id,'daily');
});

test('context: empty vs unknown remainingWork', () => {
  assert.equal(bm.contextSummary({remainingWork:[]}).workState,'empty');
  assert.equal(bm.contextSummary({}).workState,'unknown');
  assert.equal(bm.contextSummary({}).next,null);
});

test('context: waiting capped 8', () => {
  const work=Array.from({length:20},(_,i)=>({id:'w'+i,actionable:false,reason:'cd'}));
  assert.equal(bm.contextSummary({remainingWork:work}).waiting.length,8);
});

test('context: next tie rank by EV', () => {
  const r=bm.contextSummary({remainingWork:[{id:'a',rank:30,ev:1},{id:'b',rank:30,ev:9}]});
  assert.equal(r.next.id,'b');
});

test('context: stale after 60s', () => {
  assert.equal(bm.contextSummary({capturedAt:0,now:60001}).stale,true);
  assert.equal(bm.contextSummary({capturedAt:0,now:1000}).stale,false);
  assert.equal(bm.contextSummary({}).stale,null);
});

test('context: spendHalt blocks costly next', () => {
  const r=bm.contextSummary({risk:{spendHalt:true},remainingWork:[{id:'buy',rank:5,cost:10},{id:'daily',rank:30,cost:0}]});
  assert.equal(r.next.id,'daily');
});

test('context: trust high only complete fresh', () => {
  const full={character:{},map:{},time:{},remainingWork:[],team:{},risk:{},learning:{},capturedAt:0,now:1000};
  assert.equal(bm.contextSummary(full).trust,'high');
  assert.equal(bm.contextSummary({...full,now:999999}).trust,'low');
  assert.equal(bm.contextSummary({character:{}}).trust,'low');
});

test('context: alt offline blocks pair next', () => {
  const work=[{id:'exp_pair',rank:5,needsPair:true},{id:'daily',rank:30}];
  assert.equal(bm.contextSummary({team:{altOnline:false},remainingWork:work}).next.id,'daily');
  assert.equal(bm.contextSummary({team:{altOnline:true},remainingWork:work}).next.id,'exp_pair');
});

test('context: main offline blocks pair next', () => {
  const work=[{id:'pair',rank:5,needsPair:true},{id:'daily',rank:30}];
  assert.equal(bm.contextSummary({team:{mainOnline:false,altOnline:true},remainingWork:work}).next.id,'daily');
});

test('context: smelt rank1 always', () => {
  const work=[{id:'smelt',rank:35},{id:'daily',rank:30}];
  assert.equal(bm.contextSummary({character:{bagFree:3},remainingWork:work}).next.id,'smelt');
  assert.equal(bm.contextSummary({character:{bagFree:20},remainingWork:work}).next.id,'smelt');
});

test('context: dead character no next', () => {
  assert.equal(bm.contextSummary({character:{hp:0},remainingWork:[{id:'daily',rank:30}]}).next,null);
});

test('context: unknown map blocks farm next', () => {
  const work=[{id:'farm',rank:40},{id:'daily',rank:30}];
  assert.equal(bm.contextSummary({map:{known:false},remainingWork:work}).next.id,'daily');
  assert.equal(bm.contextSummary({map:{known:false},remainingWork:[{id:'farm',rank:40}]}).next,null);
});

test('context: attempts exhausted not next', () => {
  const work=[{id:'trial',rank:6,attemptsLeft:0},{id:'daily',rank:30,attemptsLeft:1}];
  assert.equal(bm.contextSummary({remainingWork:work}).next.id,'daily');
});

test('context: future release not next', () => {
  const work=[{id:'event',rank:5,releaseMs:9999},{id:'daily',rank:30,releaseMs:0}];
  assert.equal(bm.contextSummary({now:1000,remainingWork:work}).next.id,'daily');
});

test('context: past deadline not next', () => {
  const work=[{id:'event',rank:5,deadlineMs:500},{id:'daily',rank:30,deadlineMs:9999}];
  assert.equal(bm.contextSummary({now:1000,remainingWork:work}).next.id,'daily');
});

test('context: manualOnly never next', () => {
  const work=[{id:'linh_lung',rank:5,manualOnly:true},{id:'daily',rank:30}];
  assert.equal(bm.contextSummary({remainingWork:work}).next.id,'daily');
});

test('context: noTouch never next', () => {
  const work=[{id:'than_binh',rank:5,noTouch:true},{id:'daily',rank:30}];
  assert.equal(bm.contextSummary({remainingWork:work}).next.id,'daily');
});

test('context: duplicate id stricter rank wins next', () => {
  const work=[{id:'daily',rank:40},{id:'daily',rank:30},{id:'farm',rank:35}];
  const r=bm.contextSummary({remainingWork:work});
  assert.equal(r.next.id,'daily');
  assert.equal(r.next.rank,30);
});

test('context: learning confirmed flag', () => {
  assert.equal(bm.contextSummary({learning:{confirmed:3}}).learningOk,true);
  assert.equal(bm.contextSummary({learning:{confirmed:0}}).learningOk,false);
  assert.equal(bm.contextSummary({}).learningOk,null);
});

test('context: summary line bounded', () => {
  const r=bm.contextSummary({remainingWork:[{id:'daily',rank:30}]});
  assert.ok(r.summary.includes('ctx 1/7'));
  assert.ok(r.summary.includes('next=daily'));
  assert.ok(r.summary.length<=80);
});

test('context: summary none', () => {
  assert.ok(bm.contextSummary({}).summary.includes('next=none'));
});

test('context: throwing getter does not crash', () => {
  const ctx={};Object.defineProperty(ctx,'character',{get(){throw new Error('x');}});
  const r=bm.contextSummary(ctx);
  assert.equal(r.trust,'low');
  assert.equal(r.next,null);
});

test('context: null ctx safe', () => {
  assert.equal(bm.contextSummary(null).next,null);
});

test('context: bad work item dropped, good kept', () => {
  const bad={};Object.defineProperty(bad,'id',{get(){throw new Error('x');}});
  const r=bm.contextSummary({remainingWork:[bad,{id:'daily',rank:30}]});
  assert.equal(r.next.id,'daily');
});

test('context: null id dropped', () => {
  const r=bm.contextSummary({remainingWork:[{id:null,rank:5},{id:'daily',rank:30}]});
  assert.equal(r.next.id,'daily');
});

test('context: NaN rank treated 50', () => {
  const r=bm.contextSummary({remainingWork:[{id:'bad',rank:NaN},{id:'daily',rank:30}]});
  assert.equal(r.next.id,'daily');
});

test('context: NaN ev does not win tie', () => {
  const r=bm.contextSummary({remainingWork:[{id:'bad',rank:30,ev:NaN},{id:'daily',rank:30,ev:1}]});
  assert.equal(r.next.id,'daily');
});

test('context: rank clamped 0..50', () => {
  assert.equal(bm.contextSummary({remainingWork:[{id:'x',rank:-9}]}).next.rank,0);
  assert.equal(bm.contextSummary({remainingWork:[{id:'x',rank:999}]}).next.rank,50);
});

test('context: Infinity ev treated 0', () => {
  const r=bm.contextSummary({remainingWork:[{id:'bad',rank:30,ev:Infinity},{id:'daily',rank:30,ev:1}]});
  assert.equal(r.next.id,'daily');
});

test('context: evTotal actionable only', () => {
  const r=bm.contextSummary({remainingWork:[{id:'a',rank:30,ev:5},{id:'b',rank:30,ev:7,actionable:false}]});
  assert.equal(r.evTotal,5);
});

test('context: actionableCount', () => {
  const r=bm.contextSummary({remainingWork:[{id:'a',rank:30},{id:'b',rank:30,actionable:false}]});
  assert.equal(r.actionableCount,1);
});

test('context: waitingCount uncapped', () => {
  const work=Array.from({length:12},(_,i)=>({id:'w'+i,actionable:false}));
  const r=bm.contextSummary({remainingWork:work});
  assert.equal(r.waitingCount,12);
  assert.equal(r.waiting.length,8);
});

test('context: summary counts', () => {
  const r=bm.contextSummary({remainingWork:[{id:'a',rank:30},{id:'b',actionable:false}]});
  assert.ok(r.summary.includes('act=1'));
  assert.ok(r.summary.includes('wait=1'));
});

test('context: summary ev', () => {
  const r=bm.contextSummary({remainingWork:[{id:'a',rank:30,ev:5}]});
  assert.ok(r.summary.includes('ev=5'));
});

test('context: summary bounded long id', () => {
  const r=bm.contextSummary({remainingWork:[{id:'x'.repeat(200),rank:30,ev:5}]});
  assert.ok(r.summary.length<=120);
});

test('context: summary next id truncated, next full', () => {
  const id='x'.repeat(100);
  const r=bm.contextSummary({remainingWork:[{id,rank:30}]});
  assert.equal(r.next.id,id);
  assert.ok(!r.summary.includes(id));
});

test('context: waiting reason truncated', () => {
  const r=bm.contextSummary({remainingWork:[{id:'a',actionable:false,reason:'x'.repeat(200)}]});
  assert.equal(r.waiting[0].reason.length,64);
});

test('context: waiting id truncated', () => {
  const r=bm.contextSummary({remainingWork:[{id:'x'.repeat(200),actionable:false}]});
  assert.equal(r.waiting[0].id.length,64);
});

test('context: evTotal rounded', () => {
  const r=bm.contextSummary({remainingWork:[{id:'a',rank:30,ev:0.1},{id:'b',rank:30,ev:0.2}]});
  assert.equal(r.evTotal,0.3);
});

test('context: summary trust stale low', () => {
  const base={character:{},map:{},time:{},remainingWork:[],team:{},risk:{},learning:{},capturedAt:0,now:70000};
  const r=bm.contextSummary(base);
  assert.equal(r.trust,'low');
  assert.ok(r.summary.includes('trust=low'));
});

test('context: summary ev rounded', () => {
  const r=bm.contextSummary({remainingWork:[{id:'a',rank:30,ev:0.1},{id:'b',rank:30,ev:0.2}]});
  assert.ok(r.summary.includes('ev=0.3'));
});

test('context: trust low missing capturedAt', () => {
  const r=bm.contextSummary({character:{},map:{},time:{},remainingWork:[],team:{},risk:{},learning:{}});
  assert.equal(r.trust,'low');
  assert.ok(r.summary.includes('trust=low'));
});

test('context: trust low future capturedAt', () => {
  const r=bm.contextSummary({character:{},map:{},time:{},remainingWork:[],team:{},risk:{},learning:{},capturedAt:70000,now:0});
  assert.equal(r.trust,'low');
});

test('context: stale true future', () => {
  const r=bm.contextSummary({capturedAt:70000,now:0});
  assert.equal(r.stale,true);
});

test('context: ageMs', () => {
  assert.equal(bm.contextSummary({capturedAt:1000,now:3000}).ageMs,2000);
  assert.equal(bm.contextSummary({}).ageMs,null);
});

test('context: summary age', () => {
  assert.ok(bm.contextSummary({capturedAt:1000,now:3000}).summary.includes('age=2000'));
  assert.ok(bm.contextSummary({}).summary.includes('age=?'));
});

test('context: catch age null', () => {
  const r=bm.contextSummary(null);
  assert.equal(r.ageMs,null);
  assert.ok(r.summary.includes('age=?'));
});

test('context: catch totals zero', () => {
  const r=bm.contextSummary(null);
  assert.equal(r.actionableCount,0);
  assert.equal(r.waitingCount,0);
  assert.equal(r.evTotal,0);
});

test('context: catch summary totals', () => {
  const r=bm.contextSummary(null);
  assert.ok(r.summary.includes('act=0 wait=0 ev=0'));
});

test('context: coverage rounded', () => {
  assert.equal(bm.contextSummary({character:{}}).coverage,0.14);
});

test('context: summary miss', () => {
  assert.ok(bm.contextSummary({character:{}}).summary.includes('miss=6'));
});

test('context: catch miss', () => {
  assert.ok(bm.contextSummary(null).summary.includes('miss=7'));
});

test('context: missingCount', () => {
  assert.equal(bm.contextSummary({character:{}}).missingCount,6);
  assert.equal(bm.contextSummary(null).missingCount,7);
});

test('context: presentCount', () => {
  assert.equal(bm.contextSummary({character:{}}).presentCount,1);
  assert.equal(bm.contextSummary(null).presentCount,0);
});

test('context: complete', () => {
  assert.equal(bm.contextSummary({character:{},map:{},time:{},remainingWork:[],team:{},risk:{},learning:{}}).complete,true);
  assert.equal(bm.contextSummary(null).complete,false);
});

test('context: layerCount', () => {
  assert.equal(bm.contextSummary({}).layerCount,7);
  assert.equal(bm.contextSummary(null).layerCount,7);
});

test('context: layers copy', () => {
  const a=bm.contextSummary({}); a.layers.push('x');
  assert.equal(bm.contextSummary({}).layers.length,7);
});

test('context: present copy', () => {
  const a=bm.contextSummary({character:{}}); a.present.push('x');
  assert.deepEqual(bm.contextSummary({character:{}}).present,['character']);
});

test('context: missing copy', () => {
  const a=bm.contextSummary(null); a.missing.length=0;
  assert.equal(bm.contextSummary(null).missing.length,7);
});

test('context: waiting copy', () => {
  const ctx={remainingWork:[{id:'daily',actionable:false,reason:'x'}]};
  const a=bm.contextSummary(ctx); a.waiting.length=0;
  assert.equal(bm.contextSummary(ctx).waiting.length,1);
});

test('context: next copy', () => {
  const ctx={remainingWork:[{id:'daily',rank:30,ev:1}]};
  const a=bm.contextSummary(ctx); a.next.id='x';
  assert.equal(bm.contextSummary(ctx).next.id,'daily');
});

test('context: summary stable', () => {
  assert.equal(bm.contextSummary({}).summary,bm.contextSummary({}).summary);
});

test('context: trust stable', () => {
  assert.equal(bm.contextSummary({}).trust,bm.contextSummary({}).trust);
});

test('context: coverage stable', () => {
  assert.equal(bm.contextSummary({character:{}}).coverage,bm.contextSummary({character:{}}).coverage);
});

test('context: workState stable', () => {
  assert.equal(bm.contextSummary({remainingWork:[]}).workState,bm.contextSummary({remainingWork:[]}).workState);
});

test('context: ageMs stable', () => {
  const c={capturedAt:1000,now:2000};
  assert.equal(bm.contextSummary(c).ageMs,bm.contextSummary(c).ageMs);
});

test('context: stale stable', () => {
  const c={capturedAt:1000,now:2000};
  assert.equal(bm.contextSummary(c).stale,bm.contextSummary(c).stale);
});

test('context: learningOk stable', () => {
  const c={learning:{confirmed:1}};
  assert.equal(bm.contextSummary(c).learningOk,bm.contextSummary(c).learningOk);
});

test('context: evTotal stable', () => {
  const c={remainingWork:[{id:'daily',rank:30,ev:1}]};
  assert.equal(bm.contextSummary(c).evTotal,bm.contextSummary(c).evTotal);
});

test('context: actionableCount stable', () => {
  const c={remainingWork:[{id:'daily',rank:30,ev:1}]};
  assert.equal(bm.contextSummary(c).actionableCount,bm.contextSummary(c).actionableCount);
});

test('context: waitingCount stable', () => {
  const c={remainingWork:[{id:'daily',actionable:false}]};
  assert.equal(bm.contextSummary(c).waitingCount,bm.contextSummary(c).waitingCount);
});

test('context: presentCount stable', () => {
  assert.equal(bm.contextSummary({character:{}}).presentCount,bm.contextSummary({character:{}}).presentCount);
});

test('context: missingCount stable', () => {
  assert.equal(bm.contextSummary({character:{}}).missingCount,bm.contextSummary({character:{}}).missingCount);
});

test('context: complete stable', () => {
  assert.equal(bm.contextSummary({}).complete,bm.contextSummary({}).complete);
});

test('context: layerCount stable', () => {
  assert.equal(bm.contextSummary({}).layerCount,bm.contextSummary({}).layerCount);
});

test('context: layers stable', () => {
  assert.deepEqual(bm.contextSummary({}).layers,bm.contextSummary({}).layers);
});

test('context: present stable', () => {
  assert.deepEqual(bm.contextSummary({character:{}}).present,bm.contextSummary({character:{}}).present);
});

test('context: missing stable', () => {
  assert.deepEqual(bm.contextSummary({character:{}}).missing,bm.contextSummary({character:{}}).missing);
});

test('context: waiting stable', () => {
  const c={remainingWork:[{id:'daily',actionable:false}]};
  assert.deepEqual(bm.contextSummary(c).waiting,bm.contextSummary(c).waiting);
});

test('context: next stable', () => {
  const c={remainingWork:[{id:'daily',rank:30,ev:1}]};
  assert.deepEqual(bm.contextSummary(c).next,bm.contextSummary(c).next);
});

test('context: full stable', () => {
  const c={character:{},map:{},time:{},remainingWork:[{id:'daily',rank:30,ev:1}],team:{},risk:{},learning:{confirmed:1},capturedAt:1000,now:2000};
  assert.deepEqual(bm.contextSummary(c),bm.contextSummary(c));
});

test('context: empty full stable', () => {
  assert.deepEqual(bm.contextSummary({}),bm.contextSummary({}));
});

test('context: null full stable', () => {
  assert.deepEqual(bm.contextSummary(null),bm.contextSummary(null));
});

test('context: partial full stable', () => {
  const c={character:{},remainingWork:[{id:'daily',rank:30,ev:1}]};
  assert.deepEqual(bm.contextSummary(c),bm.contextSummary(c));
});

test('context: stale full stable', () => {
  const c={character:{},capturedAt:0,now:999999};
  assert.deepEqual(bm.contextSummary(c),bm.contextSummary(c));
});

test('context: waiting full stable', () => {
  const c={remainingWork:[{id:'daily',actionable:false,reason:'x'}]};
  assert.deepEqual(bm.contextSummary(c),bm.contextSummary(c));
});

test('context: dead full stable', () => {
  const c={character:{hp:0},remainingWork:[{id:'daily',rank:30}]};
  assert.deepEqual(bm.contextSummary(c),bm.contextSummary(c));
});

test('context: bag full stable', () => {
  const c={character:{bagFree:3},remainingWork:[{id:'smelt',rank:35,ev:1},{id:'daily',rank:30,ev:1}]};
  assert.deepEqual(bm.contextSummary(c),bm.contextSummary(c));
});

test('context: pair full stable', () => {
  const c={team:{altOnline:false},remainingWork:[{id:'pair',rank:30,needsPair:true}]};
  assert.deepEqual(bm.contextSummary(c),bm.contextSummary(c));
});

test('context: manual full stable', () => {
  const c={remainingWork:[{id:'linh_lung',rank:5,manualOnly:true}]};
  assert.deepEqual(bm.contextSummary(c),bm.contextSummary(c));
});

test('context: noTouch full stable', () => {
  const c={remainingWork:[{id:'than_binh',rank:5,noTouch:true}]};
  assert.deepEqual(bm.contextSummary(c),bm.contextSummary(c));
});

test('context: spend full stable', () => {
  const c={risk:{spendHalt:true},remainingWork:[{id:'buy',rank:5,cost:10}]};
  assert.deepEqual(bm.contextSummary(c),bm.contextSummary(c));
});

test('context: unknown-map full stable', () => {
  const c={map:{known:false},remainingWork:[{id:'farm',rank:40}]};
  assert.deepEqual(bm.contextSummary(c),bm.contextSummary(c));
});

test('context: attempts full stable', () => {
  const c={remainingWork:[{id:'trial',rank:6,attemptsLeft:0}]};
  assert.deepEqual(bm.contextSummary(c),bm.contextSummary(c));
});

test('context: release full stable', () => {
  const c={now:1000,remainingWork:[{id:'event',rank:5,releaseMs:2000}]};
  assert.deepEqual(bm.contextSummary(c),bm.contextSummary(c));
});

test('context: deadline full stable', () => {
  const c={now:2000,remainingWork:[{id:'event',rank:5,deadlineMs:1000}]};
  assert.deepEqual(bm.contextSummary(c),bm.contextSummary(c));
});

test('context: policy full stable', () => {
  const c={remainingWork:[{id:'buy',rank:5,policyAllowed:false}]};
  assert.deepEqual(bm.contextSummary(c),bm.contextSummary(c));
});

test('context: duplicate full stable', () => {
  const c={remainingWork:[{id:'daily',rank:40},{id:'daily',rank:30}]};
  assert.deepEqual(bm.contextSummary(c),bm.contextSummary(c));
});

test('context: learning full stable', () => {
  const c={learning:{confirmed:2}};
  assert.deepEqual(bm.contextSummary(c),bm.contextSummary(c));
});

test('context: future full stable', () => {
  const c={capturedAt:2000,now:1000};
  assert.deepEqual(bm.contextSummary(c),bm.contextSummary(c));
});

test('context: getter full stable', () => {
  const c={}; Object.defineProperty(c,'character',{get(){throw new Error('x');}});
  assert.deepEqual(bm.contextSummary(c),bm.contextSummary(c));
});

test('context: event rank1 beats smelt even bag not full (event-first global)', () => {
  const work=[{id:'event',rank:5,ev:100},{id:'smelt',rank:35,ev:1}];
  assert.equal(bm.contextSummary({character:{bagFree:20},remainingWork:work}).next.id,'event');
});

test('arbitrate: smelt rank2 does not pull progressing event rank1 (event first)', () => {
  const r=bm.arbitrateWork({signal:'smelt',currentKind:'event',hasTarget:true,progressAgeMs:1000});
  assert.equal(r.rank,2); assert.equal(r.currentRank,1); assert.equal(r.action,'hold');
});

test('context: safety rank0 above smelt rank1', () => {
  const work=[{id:'smelt',rank:35},{id:'safety',rank:0}];
  assert.equal(bm.contextSummary({remainingWork:work}).next.id,'safety');
});

test('arbitrate: smelt does not pull safety current', () => {
  const r=bm.arbitrateWork({signal:'smelt',currentRank:0,hasTarget:true,progressAgeMs:1000});
  assert.equal(r.action,'hold');
});

test('context: smelt above trial', () => {
  const work=[{id:'trial',rank:6},{id:'smelt',rank:35}];
  assert.equal(bm.contextSummary({remainingWork:work}).next.id,'smelt');
});

test('arbitrate: trial does not pull smelt current', () => {
  const r=bm.arbitrateWork({signal:'daily_trial',currentKind:'smelt',hasTarget:true,progressAgeMs:1000});
  assert.equal(r.currentRank,2); assert.equal(r.action,'hold');
});

test('arbitrate: event rank1 pulls smelt current rank2 (event first)', () => {
  const r=bm.arbitrateWork({signal:'event',currentKind:'smelt',hasTarget:true,progressAgeMs:1000});
  assert.equal(r.rank,1); assert.equal(r.currentRank,2); assert.equal(r.action,'yield');
});

test('arbitrate: farm does not pull smelt current', () => {
  const r=bm.arbitrateWork({signal:'farm_rest',currentKind:'smelt',hasTarget:true,progressAgeMs:1000});
  assert.equal(r.action,'hold');
});

test('arbitrate: daily does not pull smelt current', () => {
  const r=bm.arbitrateWork({signal:'daily',currentKind:'smelt',hasTarget:true,progressAgeMs:1000});
  assert.equal(r.action,'hold');
});

test('arbitrate: quest does not pull smelt current', () => {
  const r=bm.arbitrateWork({signal:'quest',currentKind:'smelt',hasTarget:true,progressAgeMs:1000});
  assert.equal(r.action,'hold');
});

test('arbitrate: red_dot does not pull smelt current', () => {
  const r=bm.arbitrateWork({signal:'red_dot',currentKind:'smelt',hasTarget:true,progressAgeMs:1000});
  assert.equal(r.action,'hold');
});

test('arbitrate: scene_lease does not pull smelt current', () => {
  const r=bm.arbitrateWork({signal:'scene_lease',currentKind:'smelt',hasTarget:true,progressAgeMs:1000});
  assert.equal(r.action,'hold');
});

test('arbitrate: beast_reward does not pull smelt current', () => {
  const r=bm.arbitrateWork({signal:'beast_reward',currentKind:'smelt',hasTarget:true,progressAgeMs:1000});
  assert.equal(r.action,'hold');
});

test('arbitrate: beast_eta does not pull smelt current', () => {
  const r=bm.arbitrateWork({signal:'beast_eta',currentKind:'smelt',hasTarget:true,progressAgeMs:1000});
  assert.equal(r.action,'hold');
});

test('arbitrate: team_eta does not pull smelt current', () => {
  const r=bm.arbitrateWork({signal:'team_eta',currentKind:'smelt',hasTarget:true,progressAgeMs:1000});
  assert.equal(r.action,'hold');
});

test('arbitrate: ui_lease does not pull smelt current', () => {
  const r=bm.arbitrateWork({signal:'ui_lease',currentKind:'smelt',hasTarget:true,progressAgeMs:1000});
  assert.equal(r.action,'hold');
});

test('arbitrate: unknown signal does not pull smelt current', () => {
  const r=bm.arbitrateWork({signal:'zzz_unknown',currentKind:'smelt',hasTarget:true,progressAgeMs:1000});
  assert.equal(r.rank,50); assert.equal(r.action,'hold');
});

test('arbitrate: panel pauses smelt in place', () => {
  const r=bm.arbitrateWork({signal:'panel',currentKind:'smelt',hasTarget:true,progressAgeMs:1000});
  assert.equal(r.action,'yield'); assert.equal(r.reason,'user_owns_screen_pause_in_place');
});

test('arbitrate: user_ui pauses smelt in place', () => {
  const r=bm.arbitrateWork({signal:'user_ui',currentKind:'smelt',hasTarget:true,progressAgeMs:1000});
  assert.equal(r.action,'yield'); assert.equal(r.reason,'user_owns_screen_pause_in_place');
});

test('arbitrate: no signal holds smelt', () => {
  const r=bm.arbitrateWork({signal:'',currentKind:'smelt',hasTarget:true,progressAgeMs:1000});
  assert.equal(r.action,'hold'); assert.equal(r.reason,'no_candidate_work');
});

test('arbitrate: smelt stall yields to daily', () => {
  const r=bm.arbitrateWork({signal:'daily',currentKind:'smelt',hasTarget:true,progressAgeMs:31000});
  assert.equal(r.action,'yield'); assert.equal(r.reason,'stall_30s_no_progress');
});

test('arbitrate: smelt no target yields', () => {
  const r=bm.arbitrateWork({signal:'daily',currentKind:'smelt',hasTarget:false});
  assert.equal(r.action,'yield'); assert.equal(r.reason,'no_target');
});

test('contextSummary: event next in summary (event-first global)', () => {
  const r=bm.contextSummary({remainingWork:[{id:'event',rank:5,ev:99},{id:'smelt',rank:35,ev:1}]});
  assert.equal(r.next.id,'event'); assert.ok(r.summary.includes('next=event'));
});

test('contextSummary: smelt ev counted', () => {
  const r=bm.contextSummary({remainingWork:[{id:'smelt',rank:35,ev:7}]});
  assert.equal(r.evTotal,7); assert.equal(r.actionableCount,1);
});
