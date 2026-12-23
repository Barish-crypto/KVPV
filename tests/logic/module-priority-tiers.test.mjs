/* All modules P1 (Abigail, 2026-12-20 "tao muốn để tất cả P1"): no P2/P3
 * module or job; order inside P1 is rank (safety 0 < timed 10 < cast 20 <
 * daily/quest 30 < red-dot 35 < farm 40 < misc 50) + aging/EDF. Enabling
 * everything must not conflict: shared-resource leases yield with a named
 * reason, start order is best-rank first, stop is its exact reverse,
 * manual-off and no-touch policy are untouched.
 *   node --test tests/logic/module-priority-tiers.test.mjs
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const ROOT = path.resolve(fileURLToPath(new URL('../..', import.meta.url)));
globalThis.window = globalThis;
delete globalThis.KVPV_BOT_MANAGER;
const mod = await import(pathToFileURL(path.join(ROOT, 'esm/modules/00-bot-manager.mjs')).href + '?tiers=1');
mod.initialize();
const bm = globalThis.KVPV_BOT_MANAGER;

test('every manifest module is P1, none in P2/P3', () => {
  const manifest = JSON.parse(fs.readFileSync(path.join(ROOT, 'esm/manifest.json'), 'utf8'));
  const names = manifest.modules.map(m => m.name);
  const tiers = bm.tiers();
  const all = [...tiers[1], ...tiers[2], ...tiers[3]];
  assert.equal(all.length, names.length);
  assert.equal(new Set(all).size, names.length, 'no module in two tiers');
  assert.deepEqual([...all].sort(), [...names].sort());
  assert.equal(tiers[1].length, names.length);
  assert.deepEqual(tiers[2], []);
  assert.deepEqual(tiers[3], []);
});

test('tier anchors: everything P1 incl. former P2 infra and P3 background/red-dot', () => {
  for (const f of ['62-event-priority.js', '74-tien-ton-native-auto.js', '75-dragon-boat-auto.js',
    '09-combat-engine.js', '50-companion-combat.js', '02-scene.js', '72-desktop-control.js',
    '00-spending-policy.js', '22-confirm-popups.js', '01-parallel-actions.js',
    '01-quest-priority.js', '03-daily-core.js', '20-daily-trial.js', '44-red-navigator.js',
    '86-xianfu-tasks.js', '88-lilian-team-rewards.js', '43-context-brain.js'])
    assert.equal(bm.tierOf(f), 1, f);
  for (const f of ['23-beast-island.js', '24-summon-boss.js', '25-rune-boss.js',
    '14-eight-floor.js', '20-daily-trial.js', '67-login-streak.js', '89-free-daily-sign.js',
    '48-guild-boss.js', '49-adventure.js', '99-z-pb-boss-daily.js'])
    assert.equal(bm.tierOf(f), 1, f + ' daily is P1');
  for (const f of ['04-engine.js', '47-boss-team.js', '03-timeline.js', '00-learning.js'])
    assert.equal(bm.tierOf(f), 1, f + ' former P2 is P1');
  for (const f of ['01-red-dot-module.js', '28-appearance-auto.js', '21-quick-use.js', '42-world-eye.js'])
    assert.equal(bm.tierOf(f), 1, f + ' former P3 is P1');
  assert.equal(bm.tierOf('99-unknown-future.js'), 1, 'unknown is P1 at misc rank');
});

test('lease: better P1 rank preempts, worse rank yields with named reason', () => {
  bm.stop();
  assert.equal(bm.acquire('scene', '21-quick-use.js', 5000).ok, true); // P1 misc rank 50
  assert.equal(bm.canRun('03-daily-core.js', 'scene').ok, true, 'daily rank 30 outranks misc holder');
  const preempt = bm.acquire('scene', '03-daily-core.js', 5000);
  assert.equal(preempt.ok, true);
  assert.equal(preempt.preempted, '21-quick-use.js');
  const denied = bm.acquire('scene', '42-world-eye.js', 5000); // misc rank vs daily
  assert.equal(denied.ok, false);
  assert.match(denied.reason, /^waiting_priority_tier1_03-daily-core\.js$/);
  assert.equal(bm.canRun('42-world-eye.js', 'scene').ok, false);
  const p1 = bm.acquire('scene', '62-event-priority.js', 5000); // timed P1 preempts daily P1
  assert.equal(p1.ok, true);
  assert.equal(p1.preempted, '03-daily-core.js');
  assert.equal(bm.canRun('01-red-dot-module.js', 'scene').ok, false, 'red-dot rank 35 yields to timed event');
  assert.equal(bm.release('scene', '03-daily-core.js'), false, 'only holder releases');
  assert.equal(bm.release('scene', '62-event-priority.js'), true);
  assert.equal(bm.canRun('01-red-dot-module.js', 'scene').ok, true);
});

test('lease: same rank first-come, expiry frees, stop drops leases', async () => {
  bm.stop();
  assert.equal(bm.acquire('ui', '03-daily-core.js', 250).ok, true);
  assert.equal(bm.acquire('ui', '01-quest-priority.js', 250).ok, false, 'same rank waits');
  assert.equal(bm.acquire('ui', '03-daily-core.js', 250).ok, true, 'holder renews');
  await new Promise(r => setTimeout(r, 300));
  assert.equal(bm.holder('ui'), null, 'expired lease frees resource');
  assert.equal(bm.acquire('ui', '01-quest-priority.js', 5000).ok, true);
  bm.stop();
  assert.equal(bm.holder('ui'), null, 'stop drops phantom holders');
});

test('start order by P1 rank, stop exact reverse, stable within rank', () => {
  const files = ['21-quick-use.js', '01-red-dot-module.js', '62-event-priority.js', '42-world-eye.js', '03-daily-core.js'];
  assert.deepEqual(bm.orderByTier(files),
    ['62-event-priority.js', '03-daily-core.js', '01-red-dot-module.js', '42-world-eye.js', '21-quick-use.js']); // misc sub-band: 42 L2 rank52 < 21 L5 rank55
  // Stop order is the exact reverse of start order, ties included
  // (lane11: stable descending sort stopped same-priority dependents
  // after their dependencies).
  assert.deepEqual(bm.orderByTier(files, true),
    [...bm.orderByTier(files)].reverse());
  const st = bm.status();
  assert.deepEqual(st.tiers, {1: 125, 2: 0, 3: 0});
  // Rank bands: timed10 < cast20 < daily/quest30 < red-dot35 < far40.
  assert.ok(bm.priorityOf('62-event-priority.js') < bm.priorityOf('08-range-evidence.js'));
  assert.ok(bm.priorityOf('50-companion-combat.js') < bm.priorityOf('01-quest-priority.js'));
  assert.ok(bm.priorityOf('01-quest-priority.js') < bm.priorityOf('11-auto-tianquan.js'));
  assert.ok(bm.priorityOf('86-xianfu-tasks.js') < bm.priorityOf('12-basic-outside.js'));
  assert.ok(bm.priorityOf('03-daily-core.js') < bm.priorityOf('01-red-dot-module.js'), 'daily before red-dot');
  assert.ok(bm.priorityOf('44-red-navigator.js') < bm.priorityOf('01-red-dot-module.js'), 'navigator before red-dot');
  assert.ok(bm.priorityOf('01-red-dot-module.js') < bm.priorityOf('12-basic-outside.js'), 'red-dot before farm');
  assert.ok(bm.priorityOf('59-road-cadence.js') < bm.priorityOf('12-basic-outside.js'));
  assert.ok(bm.priorityOf('83-movement-observer.js') < bm.priorityOf('82-move-visual99.js'));
});

test('aging + EDF: waiting and near-deadline boost effective priority', () => {
  const realNow = Date.now;
  let now = Date.UTC(2026, 11, 20, 5, 0, 0); // 12:00 VN, far from 05:00 EDF reset window
  Date.now = () => now;
  try {
    bm.stop();
    assert.equal(bm.acquire('scene', '03-daily-core.js', 600000, now - 1000).ok, true);
    assert.equal(bm.acquire('scene', '01-quest-priority.js', 60000, now - 1000).ok, false, 'same rank waits first');
    const base = bm.priorityOf('01-quest-priority.js');
    // 7 minutes of continuous waiting (polling each minute): -35 aging
    // boost, floored at 111 so it never crosses the timed band (110).
    for (let i = 0; i < 7; i++) { now += 60000; bm.acquire('scene', '03-daily-core.js', 60000, now - 1000); bm.canRun('01-quest-priority.js', 'scene'); }
    assert.equal(bm.effectivePriority('01-quest-priority.js', 'scene', now - 1000, now),
      Math.max(111, base - 35));
    // Deadline in 1 minute: EDF boost lets it preempt the same-rank holder.
    assert.equal(bm.acquire('scene', '01-quest-priority.js', 60000, now + 60000).ok, true,
      'near deadline preempts');
    bm.stop();
  } finally { Date.now = realNow; }
});
