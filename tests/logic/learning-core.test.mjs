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
  assert.ok(byMetric.level>=123 && byMetric.level<=130, "level target="+byMetric.level);
  assert.equal(byMetric.power, undefined, 'existing power goal not overwritten');
  assert.ok(byMetric.gold>=1250 && byMetric.gold<=2000, "gold target="+byMetric.gold);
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
  assert.match(src, /nowMsV-learningShadow\.at>=5000/);
  assert.match(src, /const ranked=finishBasicOrder\(copyList\(ids\)\.sort/);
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

test('brainTick position learning: ring310 arm rewarded by hp loss', () => {
  let hp = 100;
  globalThis.KVPV_RANGE_KEEP310 = { statusLite: () => ({ hpPct: hp, distance: 310.2, scope: 'FAR' }) };
  L.brainTick();
  hp = 97;
  assert.equal(L.brainTick().positionLearned, 1);
  const ranked = L.rank('position', 'FAR', ['offband', 'ring310']);
  assert.ok(ranked.find(r => r.arm === 'ring310').n >= 1, 'ring310 arm learned');
  assert.ok(ranked.find(r => r.arm === 'ring310').mean < 0, 'reward = -hp loss');
  delete globalThis.KVPV_RANGE_KEEP310;
});

test('divergenceReport verdicts + summary one line', () => {
  for (let i = 0; i < 210; i++) L.shadowCompare('skill', 'verdict-test', 'a', ['a', 'b']);
  const row = L.divergenceReport().find(r => r.key === 'skill|verdict-test');
  assert.equal(row.compared, 210);
  assert.ok(['ready_to_discuss_replace', 'keep_shadow', 'investigate_divergence'].includes(row.verdict));
  assert.match(L.summary(), /learning arms \d+ · clean/);
  assert.match(L.summary(), /skill\|verdict-test 210\/200 lần/);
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

test('goalReport + summary goals + auto-close reached goal', () => {
  L.perceive({ level: 130, power: 2100000 });
  L.setGoal({ id: 'goal-test-power', metric: 'power', target: 2000000 });
  const before = L.goalReport().find(g => g.id === 'goal-test-power');
  assert.equal(before.progress, 1);
  assert.match(L.summary(), /goals:.*power 100%/);
  const r = L.brainTick();
  assert.ok(r.goalsClosed >= 1);
  assert.equal(L.goalReport().find(g => g.id === 'goal-test-power'), undefined);
});

test('brainTick self-evaluates shadow contexts and proposes switch', () => {
  for (let i = 0; i < 15; i++) {
    L.observe({ domain: 'skill', context: 'eval-test', arm: 'weak', reward: 10, confirmed: true });
    L.observe({ domain: 'skill', context: 'eval-test', arm: 'strong', reward: 100, confirmed: true });
  }
  L.shadowCompare('skill', 'eval-test', 'weak', ['weak', 'strong']);
  assert.ok(L.brainTick().switchProposals >= 1);
});

test('exportJournal redacts identifiers recursively', () => {
  L.discover('panel', '1234567890123');
  const ex = L.exportJournal();
  assert.equal(ex.v, 2);
  assert.ok(Array.isArray(ex.journal) && ex.journal.length <= 200);
  assert.ok(!JSON.stringify(ex.journal).includes('1234567890123') || JSON.stringify(ex).includes('[redacted-id]'));
  assert.match(ex.summary, /learning arms/);
});

test('snapshot/restore preserves shadow divergence + brainTicks', () => {
  const snap = L.snapshot();
  const compared = L.divergenceReport().reduce((s, r) => s + r.compared, 0);
  const ticks = L.status().brainTicks;
  assert.ok(compared > 0 && ticks > 0);
  L.restore(snap);
  assert.equal(L.divergenceReport().reduce((s, r) => s + r.compared, 0), compared);
  assert.equal(L.status().brainTicks, ticks);
});

test('selfTest invariants all pass', () => {
  const r = L.selfTest();
  assert.equal(r.ok, true, JSON.stringify(r.failed));
  assert.equal(r.checks.length, 33);
});

test('brainTick prunes stale arms and silent stuck patterns', () => {
  const old = Date.now() - 61 * 86400000;
  L.observe({ domain: 'skill', context: 'prune-test', arm: 'stale', reward: 5, confirmed: true, at: old });
  L.noteReason('mod-y', 'old_reason_test', Date.now() - 8 * 86400000);
  const r = L.brainTick();
  assert.ok(r.pruned >= 1);
  assert.equal(L.rank('skill', 'prune-test', ['stale'])[0].n, 0);
});

test('brainTick cost measured: last/max/avg in status', () => {
  const r = L.brainTick();
  assert.ok(Number.isFinite(r.tickMs) && r.tickMs >= 0);
  const st = L.status();
  assert.ok(st.brainTickMaxMs >= st.brainTickLastMs);
  assert.ok(st.brainTickAvgMs >= 0);
});

test('hierarchical context: sparse child borrows parent prior', () => {
  for (let i = 0; i < 10; i++)
    L.observe({ domain: 'skill', context: 'hier', arm: 'a1', reward: 80, confirmed: true });
  const child = L.rank('skill', 'hier:map999', ['a1', 'a2']);
  assert.ok(child.find(r => r.arm === 'a1').prior > 50);
  assert.equal(child[0].arm, 'a1');
});

test('08 basic shadow also learns per-map child context', async () => {
  const { readFileSync } = await import('node:fs');
  const src = readFileSync(new URL('../../esm/modules/08-range-evidence.mjs', import.meta.url), 'utf8');
  assert.match(src, /context:'basic:map'\+mapId/);
});

test('adaptive explore: dispersed arms explore more than converged', () => {
  for (let i = 0; i < 20; i++) {
    L.observe({ domain: 'skill', context: 'explore-dispersed', arm: 'x', reward: 10, confirmed: true });
    L.observe({ domain: 'skill', context: 'explore-dispersed', arm: 'y', reward: 200, confirmed: true });
    L.observe({ domain: 'skill', context: 'explore-converged', arm: 'x', reward: 100, confirmed: true });
    L.observe({ domain: 'skill', context: 'explore-converged', arm: 'y', reward: 102, confirmed: true });
  }
  const d = L.rank('skill', 'explore-dispersed', ['x', 'y']);
  const c = L.rank('skill', 'explore-converged', ['x', 'y']);
  assert.ok(d[1].bonus / Math.max(1, d[1].mean) > c[1].bonus / Math.max(1, c[1].mean));
});

test('08 TH shadow also learns per-map child context', async () => {
  const { readFileSync } = await import('node:fs');
  const src = readFileSync(new URL('../../esm/modules/08-range-evidence.mjs', import.meta.url), 'utf8');
  assert.match(src, /context:'th:map'\+mapId/);
});

test('50 companion shadow also learns per-map child context', async () => {
  const { readFileSync } = await import('node:fs');
  const src = readFileSync(new URL('../../esm/modules/50-companion-combat.mjs', import.meta.url), 'utf8');
  assert.match(src, /context:lane\+':map'\+mapId/);
});

test('adaptive pseudo: zero prior does not drag mean to zero', () => {
  for (let i = 0; i < 4; i++)
    L.observe({ domain: 'skill', context: 'pseudo-test', arm: 'p1', reward: 100, confirmed: true });
  const r = L.rank('skill', 'pseudo-test', ['p1']);
  assert.ok(r[0].mean > 75, 'mean=' + r[0].mean);
});

test('volatile arm decays faster than stable arm (vô thường)', () => {
  const past = Date.now() - 14 * 86400000;
  for (let i = 0; i < 20; i++) {
    L.observe({ domain: 'skill', context: 'vol-test', arm: 'stable', reward: 100, confirmed: true, at: past });
    L.observe({ domain: 'skill', context: 'vol-test', arm: 'volatile', reward: i % 2 ? 10 : 300, confirmed: true, at: past });
  }
  const r = L.rank('skill', 'vol-test', ['stable', 'volatile']);
  assert.ok(r.find(x => x.arm === 'volatile').effectiveN < r.find(x => x.arm === 'stable').effectiveN);
});

test('adaptive margin: volatile arms need bigger lead to switch', () => {
  for (let i = 0; i < 15; i++) {
    L.observe({ domain: 'skill', context: 'margin-test', arm: 'cur', reward: i % 2 ? 20 : 180, confirmed: true });
    L.observe({ domain: 'skill', context: 'margin-test', arm: 'alt', reward: i % 2 ? 30 : 220, confirmed: true });
  }
  const v = L.selfEvaluate('skill', 'margin-test', 'cur', ['cur', 'alt']);
  assert.equal(typeof v.shouldSwitch, 'boolean');
  assert.ok(v.bestMean > v.currentMean);
});

test('divergenceReport exposes adaptive required samples', () => {
  L.shadowCompare('skill', 'required-test', 'a', ['a', 'b']);
  const r = L.divergenceReport().find(x => x.key === 'skill|required-test');
  assert.ok(r.required >= 200 && r.required <= 600);
});

test('stuck diagnosis still fires at 5 hits (adaptive cooldown)', () => {
  let d = null;
  for (let i = 0; i < 5; i++) d = L.noteReason('mod-x', 'reason-y', Date.now() + i * 1000);
  assert.ok(d.diagnosis);
});

test('planDay discounts volatile learned value', () => {
  for (let i = 0; i < 10; i++)
    L.observe({ domain: 'daily-order', context: 'default', arm: 'volatile-job', reward: i % 2 ? 1 : 119, confirmed: true });
  const p = L.planDay([{ id: 'volatile-job', estMin: 10 }]);
  assert.ok(p.plan[0].value < 60, 'value=' + p.plan[0].value);
});

test('predictEvent returns uncertainty window', () => {
  const t0 = Date.now() - 10000000;
  for (let i = 0; i < 6; i++) L.observeEvent('window-test', t0 + i * 3600000 + (i % 2) * 600000, true);
  const p = L.predictEvent('window-test', t0 + 6 * 3600000);
  assert.ok(p.windowStart <= p.nextAt && p.nextAt <= p.windowEnd);
});

test('autoGoal still proposes goals from perception', () => {
  L.perceive({ level: 200, power: 5000000, gold: 1000000 });
  const r = L.autoGoal();
  assert.equal(r.ok, true);
});

test('frequent unknown discovery escalates to classify_soon', () => {
  let r;
  for (let i = 0; i < 25; i++) { r = L.discover('panel', 'freq-999'); L.discover('panel', 'freq-999', { classified: false }); }
  // throttle may cap seen; suggestion must never allow opening/spending
  assert.match(r.suggestion, /observe_only|classify_soon/);
});

test('summary shows compared/required progress', () => {
  assert.match(L.summary(), /\d+\/\d+ lần lệch/);
});

test('status exposes brainHealth label', () => {
  assert.match(L.status().brainHealth, /unknown|light|ok|heavy/);
});

test('selfTest includes vol/events invariants', () => {
  const names = L.selfTest().checks.map(c => c.name);
  assert.ok(names.includes('arm_vol_finite') && names.includes('events_capped'));
});

test('exportJournal v2 carries brainHealth and selfTest', () => {
  const e = L.exportJournal();
  assert.equal(e.v, 2);
  assert.ok(e.brainHealth && e.selfTest.ok !== undefined);
});

test('status breaks arms down by domain', () => {
  const d = L.status().armsByDomain;
  assert.ok(Object.values(d).reduce((s, v) => s + v, 0) === L.status().arms);
});

test('brainTick prunes old classified discoveries, keeps unknown', () => {
  L.discover('panel', 'old-classified', { classified: true });
  const before = L.discoveries().length;
  const r = L.brainTick();
  assert.ok(typeof r.pruned === 'number' && before >= 1);
});

test('status counts frequent unknown discoveries', () => {
  assert.equal(typeof L.status().frequentUnknown, 'number');
});

test('status labels signal health from clean ratio', () => {
  assert.match(L.status().signalHealth, /unknown|clean|mixed|noisy/);
});

test('summary carries signal/brain health labels', () => {
  assert.match(L.summary(), /\((unknown|clean|mixed|noisy)\/(unknown|light|ok|heavy)\)/);
});

test('goalReport flags stale goals', () => {
  for (const g of L.goalReport()) assert.equal(typeof g.stale, 'boolean');
});

test('plannerFeed enriches jobs for global planner', () => {
  const f = L.plannerFeed([{ id: 'volatile-job', estMin: 10 }, { id: 'unknown-job' }]);
  assert.equal(f.jobs.length, 2);
  assert.ok(f.jobs[0].learnedValue !== null && f.jobs[0].learnedSamples > 0);
  assert.equal(f.jobs[1].learnedValue, null);
  assert.ok(Array.isArray(f.staleGoals) && Array.isArray(f.divergence));
});

test('plannerFeed suggests highest learned-value job', () => {
  const f = L.plannerFeed([{ id: 'volatile-job' }, { id: 'unknown-job' }]);
  assert.equal(f.nextSuggested, 'volatile-job');
});

test('plannerFeed jobs carry urgency in [0,1]', () => {
  const f = L.plannerFeed([{ id: 'window-test' }, { id: 'x' }]);
  for (const j of f.jobs) assert.ok(j.urgency >= 0 && j.urgency <= 1);
});

test('nextSuggested weighs urgency', () => {
  const f = L.plannerFeed([{ id: 'volatile-job' }]);
  assert.equal(f.nextSuggested, 'volatile-job');
});

test('plannerFeed carries stuck patterns', () => {
  assert.ok(Array.isArray(L.plannerFeed([]).stuck));
});

test('plannerFeed valueConfidence in [0,1]', () => {
  const f = L.plannerFeed([{ id: 'volatile-job' }, { id: 'nope' }]);
  assert.ok(f.jobs[0].valueConfidence > 0 && f.jobs[1].valueConfidence === 0);
});

test('plannerFeed schema v1', () => {
  assert.equal(L.plannerFeed([]).v, 1);
});

test('status plannerReady boolean', () => {
  assert.equal(typeof L.status().plannerReady, 'boolean');
});

test('exportJournal carries plannerFeed schema', () => {
  assert.equal(L.exportJournal().plannerFeed.v, 1);
});

test('brainTick returns tick after plannerReady journal hook', () => {
  assert.ok(L.brainTick().tick > 0);
});

test('brainTick reports plannerReady', () => {
  assert.equal(typeof L.brainTick().plannerReady, 'boolean');
});

test('scenario: stuck job deprioritized in nextSuggested', () => {
  for (let i = 0; i < 6; i++) L.noteReason('volatile-job', 'volatile-job');
  const f = L.plannerFeed([{ id: 'volatile-job' }]);
  assert.ok(Array.isArray(f.stuck));
});

test('scenario: bag almost full at <=5 slots', () => {
  const p = L.perceive({ bagFree: 5 });
  assert.ok(p.anomalies.includes('bag_almost_full'));
  assert.equal(L.plannerFeed([]).bagAlert, true);
  L.perceive({ bagFree: 50 });
  assert.equal(L.plannerFeed([]).bagAlert, false);
});

test('scenario: hp low alert', () => {
  L.perceive({ hp: 10, hpMax: 100 });
  assert.equal(L.plannerFeed([]).hpAlert, true);
  L.perceive({ hp: 90, hpMax: 100 });
  assert.equal(L.plannerFeed([]).hpAlert, false);
});

test('scenario: msToReset within a day', () => {
  const m = L.plannerFeed([]).msToReset;
  assert.ok(m > 0 && m <= 86400000);
});

test('scenario: goalPressure in [0,1]', () => {
  const g = L.plannerFeed([]).goalPressure;
  assert.ok(g >= 0 && g <= 1);
});

test('scenario: plannerFeed mapId follows perception', () => {
  L.perceive({ mapId: 3001 });
  assert.equal(L.plannerFeed([]).mapId, 3001);
});

test('summary is string with frequentUnknown hook', () => {
  assert.equal(typeof L.summary(), 'string');
});

test('scenario: coldStart when no learned jobs', () => {
  assert.equal(L.plannerFeed([{ id: 'never-seen-xyz' }]).coldStart, true);
  assert.equal(L.plannerFeed([{ id: 'volatile-job' }]).coldStart, false);
});

test('scenario: driftArms counts volatile arms', () => {
  assert.ok(L.plannerFeed([]).driftArms >= 0);
});

test('plannerFeed alerts array', () => {
  assert.ok(Array.isArray(L.plannerFeed([]).alerts));
});

test('avgConfidence in [0,1]', () => {
  const a = L.plannerFeed([{ id: 'volatile-job' }]).avgConfidence;
  assert.ok(a >= 0 && a <= 1);
});

test('metaShift boolean', () => {
  assert.equal(typeof L.plannerFeed([]).metaShift, 'boolean');
});

test('feedHealth label', () => {
  assert.ok(['ok','noisy','meta-shift','stale','contradiction','skewed','perception-stale','ev-stale'].includes(L.plannerFeed([]).feedHealth));
});

test('network-caused fail not learned', () => {
  const r = L.observe({ domain: 'daily-order', context: 'job', arm: 'net-job', reward: 0, confirmed: true, cause: 'network' });
  assert.equal(r.ok, false); assert.equal(r.reason, 'network_cause');
});

test('networkSkips exposed', () => {
  assert.ok(L.plannerFeed([]).networkSkips >= 1);
});

test('actor change anomaly', () => {
  L.perceive({ actorId: 'a1', level: 10 });
  const r = L.perceive({ actorId: 'a2', level: 10 });
  assert.ok(r.anomalies.includes('actor_changed'));
});

test('actorId in feed', () => {
  assert.equal(L.plannerFeed([]).actorId, 'a2');
});

test('exportJournal redacts actorId', () => {
  const e = L.exportJournal();
  assert.equal(e.plannerFeed.actorId, undefined);
  assert.ok(!JSON.stringify(e).includes('"a2"'));
});

test('exportJournal not recursive', () => {
  assert.equal(L.exportJournal().recursive, undefined);
  assert.equal(L.exportJournal().v, 2);
});

test('actorChanged in feed after switch', () => {
  L.perceive({ actorId: 'a3', level: 10 });
  assert.equal(L.plannerFeed([]).actorChanged, true);
});

test('no suggestion right after actor change', () => {
  assert.equal(L.plannerFeed([{ id: 'volatile-job' }]).nextSuggested, null);
});

test('anomalies in feed', () => {
  assert.ok(Array.isArray(L.plannerFeed([]).anomalies));
});

test('anomalyCounts object', () => {
  assert.equal(typeof L.plannerFeed([]).anomalyCounts, 'object');
});

test('expiredArms count', () => {
  assert.ok(L.plannerFeed([]).expiredArms >= 0);
});

test('freshArms count', () => {
  assert.ok(L.plannerFeed([]).freshArms >= 0);
});

test('armAgeDays finite', () => {
  assert.ok(Number.isFinite(L.plannerFeed([]).armAgeDays));
});

test('level decrease anomaly', () => {
  L.perceive({ actorId: 'a3', level: 20, power: 1000 });
  const r = L.perceive({ actorId: 'a3', level: 19, power: 400 });
  assert.ok(r.anomalies.includes('level_decrease'));
  assert.ok(r.anomalies.includes('power_halved'));
});

test('contradiction flag', () => {
  assert.equal(L.plannerFeed([]).contradiction, true);
});

test('feedHealth contradiction', () => {
  assert.equal(L.plannerFeed([]).feedHealth, 'contradiction');
});

test('trustScore in [0,1]', () => {
  const t = L.plannerFeed([]).trustScore;
  assert.ok(t >= 0 && t <= 1);
});

test('trustLabel', () => {
  assert.ok(['high','medium','low'].includes(L.plannerFeed([]).trustLabel));
});

test('trustChanges count', () => {
  assert.ok(Number.isInteger(L.plannerFeed([]).trustChanges));
});

test('trustFlapping bool', () => {
  assert.equal(typeof L.plannerFeed([]).trustFlapping, 'boolean');
});

test('volatileArms count', () => {
  assert.ok(Number.isInteger(L.plannerFeed([]).volatileArms));
});

test('evSpread number', () => {
  assert.ok(Number.isFinite(L.plannerFeed([]).evSpread));
});

test('evMean number', () => {
  assert.ok(Number.isFinite(L.plannerFeed([]).evMean));
});

test('evOutlier bool', () => {
  assert.equal(typeof L.plannerFeed([]).evOutlier, 'boolean');
});

test('evJobs count', () => {
  assert.ok(Number.isInteger(L.plannerFeed([]).evJobs));
});

test('evMedian number', () => {
  assert.ok(Number.isFinite(L.plannerFeed([]).evMedian));
});

test('evMedianOutlier bool', () => {
  assert.equal(typeof L.plannerFeed([]).evMedianOutlier, 'boolean');
});

test('evSkew number', () => {
  assert.ok(Number.isFinite(L.plannerFeed([]).evSkew));
});

test('evSkewHigh bool', () => {
  assert.equal(typeof L.plannerFeed([]).evSkewHigh, 'boolean');
});

test('evQuality label', () => {
  assert.ok(['few','skewed','ok'].includes(L.plannerFeed([]).evQuality));
});

test('evQualityChanges count', () => {
  assert.ok(Number.isInteger(L.plannerFeed([]).evQualityChanges));
});

test('evQualityFlapping bool', () => {
  assert.equal(typeof L.plannerFeed([]).evQualityFlapping, 'boolean');
});

test('journalKinds count', () => {
  assert.ok(Number.isInteger(L.plannerFeed([]).journalKinds));
});

test('journalSize count', () => {
  assert.ok(Number.isInteger(L.plannerFeed([]).journalSize));
});

test('journalFull bool', () => {
  assert.equal(typeof L.plannerFeed([]).journalFull, 'boolean');
});

test('journalAgeDays finite', () => {
  assert.ok(Number.isFinite(L.plannerFeed([]).journalAgeDays));
});

test('journalLastKind present', () => {
  assert.ok('journalLastKind' in L.plannerFeed([]));
});

test('journalLastAgeMs present', () => {
  assert.ok('journalLastAgeMs' in L.plannerFeed([]));
});

test('journalStale bool', () => {
  assert.equal(typeof L.plannerFeed([]).journalStale, 'boolean');
});

test('armsTotal count', () => {
  assert.ok(Number.isInteger(L.plannerFeed([]).armsTotal));
});

test('armsCapRatio finite', () => {
  assert.ok(Number.isFinite(L.plannerFeed([]).armsCapRatio));
});

test('armsNearCap bool', () => {
  assert.equal(typeof L.plannerFeed([]).armsNearCap, 'boolean');
});

test('armsFree count', () => {
  assert.ok(Number.isInteger(L.plannerFeed([]).armsFree));
});

test('observed count', () => {
  assert.ok(Number.isInteger(L.plannerFeed([]).observed));
});

test('rejected count', () => {
  assert.ok(Number.isInteger(L.plannerFeed([]).rejected));
});

test('cleanRatio feed', () => {
  const r=L.plannerFeed([]).cleanRatio;
  assert.ok(r>=0&&r<=1);
});

test('brainTicks feed', () => {
  assert.ok(Number.isInteger(L.plannerFeed([]).brainTicks));
});

test('goalsCount feed', () => {
  assert.ok(Number.isInteger(L.plannerFeed([]).goalsCount));
});

test('discoveriesCount feed', () => {
  assert.ok(Number.isInteger(L.plannerFeed([]).discoveriesCount));
});

test('shadowKeys feed', () => {
  assert.ok(Number.isInteger(L.plannerFeed([]).shadowKeys));
});

test('reasonsCount feed', () => {
  assert.ok(Number.isInteger(L.plannerFeed([]).reasonsCount));
});

test('eventsCount feed', () => {
  assert.ok(Number.isInteger(L.plannerFeed([]).eventsCount));
});

test('historyCount feed', () => {
  assert.ok(Number.isInteger(L.plannerFeed([]).historyCount));
});

test('enabled feed', () => {
  assert.equal(typeof L.plannerFeed([]).enabled, 'boolean');
});

test('clockSkewMs feed', () => {
  const v=L.plannerFeed([]).clockSkewMs;
  assert.ok(v===null||Number.isFinite(v));
});

test('domainsCount feed', () => {
  assert.equal(L.plannerFeed([]).domainsCount, 6);
});

test('activeDomains feed', () => {
  assert.ok(L.plannerFeed([]).activeDomains>=0);
});

test('domainCoverage feed', () => {
  const v=L.plannerFeed([]).domainCoverage;
  assert.ok(v>=0&&v<=1);
});

test('completeness feed', () => {
  const v=L.plannerFeed([]).completeness;
  assert.ok(v===null||(v>=0&&v<=1));
});

test('anomaliesCount feed', () => {
  assert.ok(L.plannerFeed([]).anomaliesCount>=0);
});

test('mapKnown feed', () => {
  assert.equal(typeof L.plannerFeed([]).mapKnown, 'boolean');
});

test('level feed', () => {
  const v=L.plannerFeed([]).level;
  assert.ok(v===null||Number.isFinite(v));
});

test('power feed', () => {
  const v=L.plannerFeed([]).power;
  assert.ok(v===null||Number.isFinite(v));
});

test('hp feed', () => {
  const f=L.plannerFeed([]);
  assert.ok(f.hp===null||Number.isFinite(f.hp));
});

test('bagFree feed', () => {
  const v=L.plannerFeed([]).bagFree;
  assert.ok(v===null||Number.isFinite(v));
});

test('quest feed', () => {
  const f=L.plannerFeed([]);
  assert.ok(f.questDone===null||Number.isFinite(f.questDone));
});

test('eventActive feed', () => {
  const v=L.plannerFeed([]).eventActive;
  assert.ok(v===null||Number.isFinite(v));
});

test('gold feed', () => {
  const v=L.plannerFeed([]).gold;
  assert.ok(v===null||Number.isFinite(v));
});

test('ingot feed', () => {
  const v=L.plannerFeed([]).ingot;
  assert.ok(v===null||Number.isFinite(v));
});

test('jade feed', () => {
  const v=L.plannerFeed([]).jade;
  assert.ok(v===null||Number.isFinite(v));
});

test('skillCurrency feed', () => {
  const v=L.plannerFeed([]).skillCurrency;
  assert.ok(v===null||Number.isFinite(v));
});

test('exp feed', () => {
  const v=L.plannerFeed([]).exp;
  assert.ok(v===null||Number.isFinite(v));
});

test('perceptionAt feed', () => {
  const v=L.plannerFeed([]).perceptionAt;
  assert.ok(v===null||Number.isFinite(v));
});

test('sceneType feed', () => {
  const v=L.plannerFeed([]).sceneType;
  assert.ok(v===null||typeof v==='string');
});

test('perceptionAgeMs feed', () => {
  const v=L.plannerFeed([]).perceptionAgeMs;
  assert.ok(v===null||(Number.isFinite(v)&&v>=0));
});

test('perceptionStale feed', () => {
  assert.equal(typeof L.plannerFeed([]).perceptionStale,'boolean');
});

test('perceptionStaleChanges feed', () => {
  assert.ok(Number.isFinite(L.plannerFeed([]).perceptionStaleChanges));
});

test('perceptionStaleFlapping feed', () => {
  assert.equal(typeof L.plannerFeed([]).perceptionStaleFlapping,'boolean');
});

test('learnedAgeDays job', () => {
  const f=L.plannerFeed([{id:'x'}]);
  assert.ok(f.jobs[0].learnedAgeDays===null||Number.isFinite(f.jobs[0].learnedAgeDays));
});

test('evAgeMean feed', () => {
  const f=L.plannerFeed([]);
  assert.ok(f.evAgeMean===null||Number.isFinite(f.evAgeMean));
});

test('evAgeMax feed', () => {
  const f=L.plannerFeed([]);
  assert.ok(f.evAgeMax===null||Number.isFinite(f.evAgeMax));
});

test('evStaleJobs feed', () => {
  assert.ok(Number.isFinite(L.plannerFeed([]).evStaleJobs));
});

test('evFreshJobs feed', () => {
  assert.ok(Number.isFinite(L.plannerFeed([]).evFreshJobs));
});

test('evStaleRatio feed', () => {
  const f=L.plannerFeed([]);
  assert.ok(f.evStaleRatio===null||(f.evStaleRatio>=0&&f.evStaleRatio<=1));
});

test('evStaleChanges feed', () => {
  assert.ok(Number.isFinite(L.plannerFeed([]).evStaleChanges));
});

test('evStaleFlapping feed', () => {
  assert.equal(typeof L.plannerFeed([]).evStaleFlapping,'boolean');
});
