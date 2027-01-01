/* Làn 9 vòng 1: queue floor/EDF/waiter/generation/delegate, observer sweep,
 * smelt guard fail-closed, DPS 10x, manual-entry preserve.
 *   node --test tests/logic/infra-lane9-round1.test.mjs
 */
import test, { after } from 'node:test';
import assert from 'node:assert/strict';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const ROOT = path.resolve(fileURLToPath(new URL('../..', import.meta.url)));
const load = (f, q) => import(pathToFileURL(path.join(ROOT, 'esm/modules', f)).href + q);
globalThis.window = globalThis;
const realNow = Date.now;
let now = realNow();
Date.now = () => now;
const advance = ms => { now += ms; };

delete globalThis.KVPV_BOT_MANAGER;
const bmMod = await load('00-bot-manager.mjs', '?lane9r1=1');
bmMod.initialize();
const bm = globalThis.KVPV_BOT_MANAGER;

test('queue floor: aged/EDF daily never crosses timed/safety band, safety stays 100', () => {
  bm.stop();
  assert.equal(bm.effectivePriority('02-scene.js', 'scene', null, now), 100, 'safety base not raised');
  assert.equal(bm.acquire('scene', '62-event-priority.js', 60000).ok, true);
  assert.equal(bm.acquire('scene', '03-daily-core.js', 60000).ok, false);
  for (let i = 0; i < 7; i++) { advance(60000); bm.acquire('scene', '62-event-priority.js', 60000); bm.canRun('03-daily-core.js', 'scene'); }
  assert.equal(bm.effectivePriority('03-daily-core.js', 'scene', null, now), 111, 'aging floor 111');
  assert.equal(bm.acquire('scene', '03-daily-core.js', 60000).ok, false, 'aged daily cannot preempt timed');
  assert.equal(bm.acquire('scene', '03-daily-core.js', 60000, now + 60000).ok, false, 'EDF daily cannot preempt timed');
  bm.stop();
  // Skill package 08/50 sits at rank -1 since 2026-12-31 (top lease
  // priority), above the EDF/aging floor 111: daily cannot preempt it.
  assert.equal(bm.acquire('scene', '08-range-evidence.js', 60000).ok, true);
  assert.equal(bm.acquire('scene', '03-daily-core.js', 60000, now + 60000).ok, false, 'EDF daily cannot preempt skill-package band');
  bm.stop();
  // EDF daily still preempts below-band holders (red-dot rank 35).
  assert.equal(bm.acquire('scene', '01-red-dot-module.js', 60000).ok, true);
  assert.equal(bm.acquire('scene', '03-daily-core.js', 60000, now + 60000).ok, true, 'EDF daily still preempts red-dot band');
  bm.stop();
});

test('past deadline gets no EDF boost', () => {
  bm.stop();
  const base = bm.priorityOf('03-daily-core.js');
  assert.equal(bm.effectivePriority('03-daily-core.js', 'scene', now - 86400000, now), base);
  assert.equal(bm.effectivePriority('03-daily-core.js', 'scene', now + 11 * 60000, now), base);
  assert.ok(bm.effectivePriority('03-daily-core.js', 'scene', now + 60000, now) < base);
});

test('boosted priority is stored in lease: timed reclaims from EDF holder', () => {
  bm.stop();
  assert.equal(bm.acquire('scene', '03-daily-core.js', 60000, now + 60000).ok, true);
  const reclaim = bm.acquire('scene', '62-event-priority.js', 60000);
  assert.equal(reclaim.ok, true, 'timed reclaims scene from EDF daily holder');
  assert.equal(reclaim.preempted, '03-daily-core.js');
  bm.stop();
});

test('aged holder keeps aging credit in lease: old holder cannot steal back at once', () => {
  bm.stop();
  assert.equal(bm.acquire('ui', '44-red-navigator.js', 600000, now - 1000).ok, true);
  assert.equal(bm.acquire('ui', '01-parallel-actions.js', 60000, now - 1000).ok, false);
  for (let i = 0; i < 7; i++) { advance(60000); bm.acquire('ui', '44-red-navigator.js', 60000, now - 1000); bm.canRun('01-parallel-actions.js', 'ui'); }
  assert.equal(bm.acquire('ui', '01-parallel-actions.js', 600000, now - 1000).ok, true, 'aged waiter preempts same rank');
  assert.equal(bm.acquire('ui', '44-red-navigator.js', 60000, now - 1000).ok, false, 'no 1-minute ping-pong steal-back');
  bm.stop();
});

test('waiter credit expires when the waiter stops polling', () => {
  bm.stop();
  assert.equal(bm.acquire('scene', '03-daily-core.js', 600000).ok, true);
  assert.equal(bm.acquire('scene', '01-quest-priority.js', 60000).ok, false);
  advance(2 * 3600000);
  // Past deadline isolates waiter credit from the EDF default reset
  // deadline: advancing 2h from ~02:50 VN lands inside the 10-minute
  // pre-reset boost window and made this assertion time-of-day flaky.
  assert.equal(bm.effectivePriority('01-quest-priority.js', 'scene', now - 1, now),
    bm.priorityOf('01-quest-priority.js'), 'stale waiter credit gone');
  bm.stop();
});

test('generation fencing: renew keeps generation, stale release cannot drop lease', () => {
  bm.stop();
  const a = bm.acquire('ui', '44-red-navigator.js', 60000);
  const renew = bm.acquire('ui', '44-red-navigator.js', 60000);
  assert.equal(renew.generation, a.generation, 'renew same owner keeps generation');
  const b = bm.acquire('ui', '62-event-priority.js', 60000);
  assert.equal(b.ok, true);
  assert.notEqual(b.generation, a.generation);
  assert.equal(bm.release('ui', '62-event-priority.js', a.generation), false, 'stale generation release refused');
  assert.equal(bm.holder('ui').file, '62-event-priority.js');
  assert.equal(bm.release('ui', '62-event-priority.js', b.generation), true);
  assert.equal(bm.holder('ui'), null);
});

test('delegate capacity holds against re-entrant handler', () => {
  let inner = null;
  bm.register({ id: 'lane9-reenter', role: 'lane9-role', capacity: 1, handle: () => {
    if (!inner) inner = bm.delegate('lane9-role', { kind: 'nested' });
    return { deferred: true };
  } });
  const outer = bm.delegate('lane9-role', { kind: 'outer' });
  assert.equal(outer.ok, true);
  assert.equal(inner.ok, false, 'nested delegate exceeds capacity 1');
  assert.equal(inner.reason, 'specialist-busy');
  bm.finish(outer.taskId, { ok: true });
  bm.revoke('lane9-reenter');
});

test('observer sweep keeps confirmed token until TTL so late server damage matches', async () => {
  globalThis.__KVPV_OWN_ACTOR_ID = '123';
  globalThis._Ba = { _rJ: { _O$: { ins: { actorId: 123 } } } };
  const mod = await load('00-skill-async-observer.mjs', '?lane9r1=1');
  mod.initialize();
  const verify = globalThis.KVPV_SKILL_CAST_VERIFY;
  const observer = globalThis.KVPV_SKILL_ASYNC_OBSERVER;
  verify.expect(8001, 'target1', 'pin');
  verify.observe('target1', 8001);
  advance(900);
  await observer.scan();
  advance(300);
  verify.observeDamage('123', 8001 * 10000, 500, 0, 'target1');
  const st = verify.status();
  assert.equal(st.serverDamageConfirmed, 1, 'late 1012 still matches confirmed token');
  assert.equal(st.serverUnexpectedHits, 0);
  observer.stop();
  globalThis.KVPV_COMBAT_VISUAL?.stop?.();
});

test('smelt guard: disabled keeps all rows, protected union snapshot intact', async () => {
  const mod = await load('00-spending-policy.mjs', '?lane9r1=1');
  mod.initialize();
  const guard = globalThis.KVPV_SMELT_GUARD;
  globalThis.KVPV_DAILY = { config: { smeltMaxStage: 5, smeltProtectedItemIds: [501000] } };
  globalThis.KVPV_SMELT_GUARD_CONFIG = { maxStage: 'x', protectedItemIds: [] };
  assert.deepEqual([...guard.filter([[701000, 1, 'u1']])], [[701000, 1, 'u1']], 'stage 7 kept: guard disabled');
  assert.deepEqual([...guard.filter([[501000, 1, 'u2']])], [[501000, 1, 'u2']], 'guard disabled keeps protected row');
  assert.ok(guard.config().protectedItemIds.has('501000'), 'protected id from daily config in union');
  globalThis.KVPV_SMELT_GUARD_CONFIG = { protectedItemIds: '501000' };
  assert.ok(guard.config().protectedItemIds.has('501000'), 'string protected config does not break union');
  delete globalThis.KVPV_DAILY;
  delete globalThis.KVPV_SMELT_GUARD_CONFIG;
});

test('combat metrics DPS is damage per second', async () => {
  const mod = await load('00-combat-metrics.mjs', '?lane9r1=1');
  const burst = mod.combatBurstWindow({ startedAt: 0, endedAt: 10000,
    damageEvents: [{ id: 8001, damage: 1000, at: 1 }], castEvents: [] });
  assert.equal(burst.matchedDps, 100);
});

test('manual entry flag survives hot reload', async () => {
  const mod = await load('00-manual-entry-policy.mjs', '?lane9r1=1');
  mod.initialize();
  globalThis.KVPV_ENTRY_POLICY = Object.freeze({ manual: true, idleDaily: false });
  mod.initialize();
  assert.equal(globalThis.KVPV_ENTRY_POLICY.manual, true);
  delete globalThis.KVPV_ENTRY_POLICY;
  mod.initialize();
  assert.equal(globalThis.KVPV_ENTRY_POLICY.manual, false, 'fresh boot defaults to auto');
});

after(() => { Date.now = realNow; });
