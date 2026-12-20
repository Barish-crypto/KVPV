/* Lane 14 learning core: UCB bandit + stuck diagnosis + event schedule +
 * day plan, learning only from server-confirmed outcomes.
 *   node --test tests/logic/learning-core.test.mjs
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const ROOT = path.resolve(fileURLToPath(new URL('../..', import.meta.url)));
const store = new Map();
globalThis.window = globalThis;
globalThis.localStorage = {
  getItem: k => store.get(k) ?? null,
  setItem: (k, v) => store.set(k, String(v)),
};
delete globalThis.indexedDB;
delete globalThis.KVPV_LEARNING;
const mod = await import(pathToFileURL(path.join(ROOT, 'esm/modules/00-learning.mjs')).href + '?lane14=1');
mod.initialize();
const L = globalThis.KVPV_LEARNING;

test('only server-confirmed outcomes in allowlisted domains are learned', () => {
  assert.equal(L.observe({ domain: 'skill', arm: '1001', reward: 500 }).reason, 'unconfirmed');
  assert.equal(L.observe({ domain: 'spend', arm: 'auction', reward: 1, confirmed: true }).reason, 'domain_not_allowed');
  assert.equal(L.observe({ domain: 'skill', arm: '1001', reward: NaN, confirmed: true }).ok, false);
  assert.equal(L.observe({ domain: 'skill', context: 'boss', arm: '1001', reward: 500, confirmed: true }).ok, true);
  const s = L.status();
  assert.equal(s.observed, 1);
  assert.ok(s.rejected >= 3 && s.cleanRatio < 0.5);
});

test('UCB ranks measured arm first, bonus bounded, unknown arm never invented', () => {
  for (let i = 0; i < 20; i++) L.observe({ domain: 'companion', context: 'pet', arm: '4001', reward: 100, confirmed: true });
  for (let i = 0; i < 20; i++) L.observe({ domain: 'companion', context: 'pet', arm: '4002', reward: 10, confirmed: true });
  const ranked = L.rank('companion', 'pet', ['4002', '4001', '4999']);
  assert.equal(ranked[0].arm, '4001');
  assert.ok(ranked.every(r => r.bonus <= Math.max(Math.abs(r.mean), Math.abs(r.prior), 1) + 1e-9), 'explore cap');
  assert.equal(L.pick('companion', 'pet', ['4002']).arm, '4002', 'pick stays inside candidate list');
  assert.equal(L.pick('companion', 'pet', []), null);
});

test('stale lessons decay so a meta change can be relearned', () => {
  const old = Date.now() - 60 * 86400000;
  for (let i = 0; i < 30; i++) L.observe({ domain: 'position', context: 'tq', arm: '305', reward: 50, confirmed: true, at: old });
  const [row] = L.rank('position', 'tq', ['305']);
  assert.equal(row.n, 30);
  assert.ok(row.effectiveN < 2, `effectiveN ${row.effectiveN} decayed`);
});

test('repeated reason becomes a stuck diagnosis with rotating strategy + journal', () => {
  const t0 = Date.now();
  let last;
  for (let i = 0; i < 5; i++) last = L.noteReason('03-daily-core.js', 'waiting_actor', t0 + i * 1000);
  assert.equal(last.diagnosis.strategy, 'retry_alternate_path');
  assert.equal(last.diagnosis.count, 5);
  assert.ok(L.diagnose().some(d => d.reason === 'waiting_actor'));
  assert.ok(L.status().journal.some(j => j.kind === 'stuck_diagnosis'));
});

test('event schedule learned from confirmed starts only', () => {
  const day = 86400000, t0 = Date.now() - 5 * day;
  assert.equal(L.observeEvent('dragon-boat', t0, false).ok, false);
  for (let i = 0; i < 5; i++) L.observeEvent('dragon-boat', t0 + i * day, true);
  const p = L.predictEvent('dragon-boat', t0 + 4 * day + 1000);
  assert.equal(p.intervalMs, day);
  assert.equal(p.nextAt, t0 + 5 * day);
  assert.ok(p.confidence >= 0.8);
});

test('day plan respects windows, reports skipped, uses learned value', () => {
  L.observe({ domain: 'daily-order', arm: 'quiz', reward: 90, confirmed: true });
  const { plan, skipped } = L.planDay([
    { id: 'late', estMin: 60, windowStart: 0, windowEnd: 30, value: 1000 },
    { id: 'quiz', estMin: 10, windowStart: 0, windowEnd: 600 },
    { id: 'boss', estMin: 20, windowStart: 100, windowEnd: 200, value: 50 },
  ], { startMin: 0 });
  assert.deepEqual(plan.map(p => p.id), ['boss', 'quiz'], 'earliest deadline first');
  assert.equal(plan[0].begin, 100);
  assert.deepEqual(skipped, [{ id: 'late', reason: 'window_missed', windowEnd: 30, earliestEnd: 60 }]);
});

test('snapshot/restore/reset give rollback', () => {
  const snap = L.snapshot();
  const armsBefore = L.status().arms;
  L.reset('skill');
  assert.ok(L.status().arms < armsBefore);
  assert.equal(L.restore(snap).ok, true);
  assert.equal(L.status().arms, armsBefore);
  assert.equal(L.restore({ v: 2 }).ok, false);
});

test('perception: global snapshot diff, completeness, anomalies', () => {
  const t0 = Date.now() - 2 * 86400000;
  L.perceive({ at: t0, level: 100, power: 1000000, hp: 900, hpMax: 1000, mapId: 1, bagFree: 50, gold: 100, ingot: 500 });
  const r = L.perceive({ at: t0 + 86400000, level: 101, power: 1100000, hp: 100, hpMax: 1000, mapId: 2, bagFree: 1, gold: 300, ingot: 400 });
  assert.equal(r.deltas.power, 100000);
  assert.ok(r.completeness > 0.5 && r.completeness < 1);
  for (const a of ['currency_decrease', 'hp_low', 'bag_almost_full', 'map_changed']) assert.ok(r.anomalies.includes(a), a);
});

test('long-term goal: progress + ETA from measured rate + day decomposition', () => {
  assert.equal(L.setGoal({ id: 'power-2m', metric: 'power', target: 2000000 }).ok, true);
  assert.equal(L.setGoal({ id: 'bad', metric: 'nonsense', target: 1 }).ok, false);
  const p = L.planGoal('power-2m', [{ id: 'daily', estMin: 30, windowEnd: 600, value: 10 }]);
  assert.equal(p.current, 1100000);
  assert.ok(Math.abs(p.progress - 0.55) < 1e-9);
  assert.equal(p.ratePerDay, 100000);
  assert.equal(p.etaDays, 9);
  assert.equal(p.day.plan[0].id, 'daily');
});

test('discovery: novel panel recorded, observe-only until classified', () => {
  const first = L.discover('panel', '9999');
  assert.equal(first.novel, true);
  assert.equal(first.suggestion, 'observe_only_do_not_open_or_spend');
  assert.equal(L.discover('panel', '9999').novel, false);
  assert.equal(L.discover('panel', '9999', { classified: true }).suggestion, 'known');
  assert.equal(L.status().unknownDiscoveries, 0);
});

test('self-evaluate: switch only with enough samples and margin', () => {
  for (let i = 0; i < 15; i++) L.observe({ domain: 'strategy', context: 'farm', arm: 'old', reward: 10, confirmed: true });
  for (let i = 0; i < 15; i++) L.observe({ domain: 'strategy', context: 'farm', arm: 'new', reward: 20, confirmed: true });
  const v = L.selfEvaluate('strategy', 'farm', 'old', ['old', 'new']);
  assert.equal(v.shouldSwitch, true);
  assert.equal(v.best, 'new');
  assert.equal(L.selfEvaluate('strategy', 'farm', 'new', ['old', 'new']).shouldSwitch, false);
  assert.equal(L.selfEvaluate('strategy', 'empty', 'x', ['x', 'y']).reason, 'insufficient_samples');
});

test('server clock: lessons timestamped by _Sa.svrTime, skew reported', () => {
  globalThis._Sa = { svrTime: Date.now() + 3600000 };
  L.observe({ domain: 'event', context: 'clock', arm: 'x', reward: 1, confirmed: true });
  const [row] = L.rank('event', 'clock', ['x']);
  assert.ok(Math.abs(row.lastAt - globalThis._Sa.svrTime) < 5000, 'observe used server time');
  assert.ok(Math.abs(L.status().clockSkewMs - 3600000) < 5000);
  delete globalThis._Sa;
  assert.equal(L.status().clockSkewMs, null);
});

test('perceive maps client currency ids to economy fields', () => {
  const r = L.perceive({ currency: { 90140001: 777, 90530001: 42 } });
  assert.equal(r.snapshot.gold, 777);
  assert.equal(r.snapshot.skillCurrency, 42);
});

test('perceiveNative reads hp/map through KVPV_NATIVE, missing fields stay absent', () => {
  globalThis.KVPV_NATIVE = {
    user: () => ({ hp: [250, 1000], level: 120 }),
    scene: () => ({ curSceneId: 2241 }),
  };
  const r = L.perceiveNative();
  assert.equal(r.snapshot.hp, 250);
  assert.equal(r.snapshot.hpMax, 1000);
  assert.equal(r.snapshot.mapId, 2241);
  assert.equal(r.snapshot.level, 120);
  assert.ok(r.anomalies.includes('map_changed') || r.completeness < 0.5);
  delete globalThis.KVPV_NATIVE;
});

test('shadow consumer wired in 50: observe + divergence, pick unchanged', async () => {
  const { readFileSync } = await import('node:fs');
  const src = readFileSync(new URL('../../esm/modules/50-companion-combat.mjs', import.meta.url), 'utf8');
  assert.match(src, /KVPV_LEARNING\?\.observe\(\{domain:'companion',context:lane,arm:String\(id\),reward:perCast,confirmed:true\}\)/);
  assert.match(src, /KVPV_LEARNING\?\.pick\('companion',lane,list\.map\(String\)\)/);
  assert.match(src, /divergenceRate/);
  // SKILL_UCB still owns the actual pick.
  assert.match(src, /const picked=skillUcb\.enabled&&skillUcbReady\(lane,pool\)\?companionSkillRank\(lane,pool\)\[0\]\?\.id:null;/);
});

test('autoGoal proposes next milestones only for metrics without a goal', () => {
  L.perceive({ level: 120, power: 1100000, gold: 1000 });
  const r = L.autoGoal();
  const byMetric = Object.fromEntries(r.proposed.map(g => [g.metric, g.target]));
  assert.equal(byMetric.level, 125);
  assert.equal(byMetric.power, undefined, 'existing power goal not overwritten');
  assert.equal(byMetric.gold, 1500);
  assert.equal(L.autoGoal().proposed.length, 0, 'no overwrite on second call');
});

test('discover throttles repeat sightings, 22 wires record-only', async () => {
  const a = L.discover('panel', '4242');
  const b = L.discover('panel', '4242');
  assert.equal(a.novel, true);
  assert.equal(b.throttled, true);
  assert.equal(b.seen, a.seen);
  const { readFileSync } = await import('node:fs');
  const src = readFileSync(new URL('../../esm/modules/22-confirm-popups.mjs', import.meta.url), 'utf8');
  assert.match(src, /KVPV_LEARNING\?\.discover\('panel',String\(id\)\)/);
});

test('shadowCompare measures pick divergence without changing behavior', () => {
  for (let i = 0; i < 10; i++) L.observe({ domain: 'skill', context: 'basic', arm: '8001', reward: 50, confirmed: true });
  for (let i = 0; i < 10; i++) L.observe({ domain: 'skill', context: 'basic', arm: '8002', reward: 5, confirmed: true });
  assert.equal(L.shadowCompare('skill', 'basic', '8001', ['8001', '8002']).diverged, 0);
  const r = L.shadowCompare('skill', 'basic', '8002', ['8001', '8002']);
  assert.equal(r.compared, 2);
  assert.equal(r.divergenceRate, 0.5);
  assert.equal(L.status().shadow['skill|basic'].diverged, 1);
});

test('ingestReasons feeds stuck diagnosis, skips idle/ok', () => {
  const t0 = Date.now();
  let out;
  for (let i = 0; i < 5; i++) out = L.ingestReasons('03-daily-core.js', [{ reason: 'waiting_scene' }, 'idle', 'ok'], t0 + i * 1000);
  assert.equal(out.fed, 1);
  assert.equal(out.diagnoses.length, 1);
  assert.equal(out.diagnoses[0].reason, 'waiting_scene');
});

test('08 basic shadow wired: delta observe + shadowCompare, order unchanged', async () => {
  const { readFileSync } = await import('node:fs');
  const src = readFileSync(new URL('../../esm/modules/08-range-evidence.mjs', import.meta.url), 'utf8');
  assert.match(src, /KVPV_LEARNING\.observe\(\{domain:'skill',context:'basic'/);
  assert.match(src, /KVPV_LEARNING\.shadowCompare\('skill','basic',String\(ranked\[0\]\)/);
  assert.match(src, /nowMs-learningShadow\.at>=5000/);
  assert.match(src, /const ranked=finishBasicOrder\(ids\.slice\(\)\.sort/);
});

test('08 TH shadow wired at thUcbRank consumption point', async () => {
  const { readFileSync } = await import('node:fs');
  const src = readFileSync(new URL('../../esm/modules/08-range-evidence.mjs', import.meta.url), 'utf8');
  assert.match(src, /function thLearningShadow\(ranked\)/);
  assert.match(src, /domain:'skill',context:'th'/);
  assert.match(src, /shadowCompare\('skill','th'/);
  assert.match(src, /thLearningShadow\(ucbRank\);/);
});

test('brainTick: periodic perception + reason ingest + autoGoal, source errors isolated', () => {
  globalThis.KVPV_NATIVE = { user: () => ({ hp: [900, 1000], level: 130 }), scene: () => ({ curSceneId: 1 }) };
  globalThis.KVPV_CONTEXT_BRAIN = { statusLite: () => ({ reason: 'quest_first_unknown_remaining_work', remainingWork: [{ reason: 'waiting_daily' }] }) };
  globalThis.KVPV_DAILY = { statusLite: () => { throw Error('boom'); } };
  const before = L.status().brainTicks;
  const r = L.brainTick();
  assert.equal(r.tick, before + 1);
  assert.equal(r.reasonsFed, 2);
  assert.ok(r.completeness > 0);
  assert.ok(L.diagnose().length >= 0);
  delete globalThis.KVPV_NATIVE; delete globalThis.KVPV_CONTEXT_BRAIN; delete globalThis.KVPV_DAILY;
});

test('brainTick learns event starts only on readyNative transition', () => {
  let ready = false;
  globalThis.KVPV_EVENTS25 = { status: () => ({ rows: [{ key: 'boss_test', readyNative: ready }] }) };
  assert.equal(L.brainTick().eventsObserved, 0);
  ready = true;
  assert.equal(L.brainTick().eventsObserved, 1);
  assert.equal(L.brainTick().eventsObserved, 0); // no double count while open
  assert.ok(L.predictEvent('boss_test').samples >= 1);
  delete globalThis.KVPV_EVENTS25;
});

test('brainTick learns daily-order value from job completion duration', () => {
  let items = [{ id: 'phuVan', state: 'actionable', reason: 'current_job_running' }];
  globalThis.KVPV_DAILY = { remainingWork: () => ({ items }) };
  L.brainTick();
  items = [];
  const r = L.brainTick();
  assert.equal(r.dailyLearned, 1);
  const ranked = L.rank('daily-order', 'job', ['phuVan', 'other']);
  assert.ok(ranked[0].n >= 1);
  delete globalThis.KVPV_DAILY;
});

test('brainTick position learning: ring arm rewarded by hp loss', () => {
  let hp = 100;
  globalThis.KVPV_RANGE_KEEP310 = { statusLite: () => ({ hpPct: hp, distance: 305.2, scope: 'FAR' }) };
  L.brainTick();
  hp = 97;
  assert.equal(L.brainTick().positionLearned, 1);
  const ranked = L.rank('position', 'FAR', ['ring305', 'ring310']);
  assert.equal(ranked.find(r => r.arm === 'ring305').n >= 1, true);
  delete globalThis.KVPV_RANGE_KEEP310;
});

test('divergenceReport verdicts + summary one line', () => {
  for (let i = 0; i < 210; i++) L.shadowCompare('skill', 'verdict-test', 'a', ['a', 'b']);
  const row = L.divergenceReport().find(r => r.key === 'skill|verdict-test');
  assert.equal(row.compared, 210);
  assert.ok(['ready_to_discuss_replace', 'keep_shadow', 'investigate_divergence'].includes(row.verdict));
  assert.match(L.summary(), /learning arms \d+ · clean/);
  assert.match(L.summary(), /skill\|verdict-test 210 lần/);
});

test('strategy learning: resolved stuck pattern rewards its escape strategy', () => {
  const past = Date.now() - 700000;
  let diag = null;
  for (let i = 0; i < 5; i++) diag = L.noteReason('mod-x', 'stuck_reason_test', past + i * 1000).diagnosis || diag;
  assert.ok(diag && diag.strategy);
  const r = L.brainTick();
  assert.ok(r.strategyLearned >= 1);
  const ranked = L.rank('strategy', 'stuck_reason_test', [diag.strategy]);
  assert.ok(ranked[0].n >= 1 && ranked[0].mean > 0);
});

test('perceiveNative enriches quest/event fields, completeness rises', () => {
  globalThis.KVPV_NATIVE = { user: () => ({ hp: [900, 1000], level: 130, power: 2000000, exp: 5 }), scene: () => ({ curSceneId: 7 }) };
  globalThis.KVPV_DAILY = { remainingWork: () => ({ items: [{ state: 'actionable' }, { state: 'excluded' }, { state: 'deferred' }] }) };
  globalThis.KVPV_EVENTS25 = { status: () => ({ rows: [{ readyNative: true }, { readyNative: false }] }) };
  const p = L.perceiveNative();
  assert.equal(p.snapshot.questTotal, 3);
  assert.equal(p.snapshot.questDone, 1);
  assert.equal(p.snapshot.eventActive, 1);
  assert.ok(p.completeness >= 9 / 14);
  delete globalThis.KVPV_NATIVE; delete globalThis.KVPV_DAILY; delete globalThis.KVPV_EVENTS25;
});
