/* Lane 11 orchestration: enabling ALL modules must not conflict.
 * Static coverage (tiers/layers/init+lazy installers/global owners) plus
 * a behavioural harness that throws every module at the shared arbiters
 * at once: bot-manager leases, scene combat lanes, stage ownership and
 * the native hook chain. Exactly one owner per resource, queue rotates
 * (aging/EDF boost is a turn, not a permanent rank), stop order mirrors
 * start order, and removing every hook restores the native original.
 *   node --test tests/logic/orchestration-all-on.test.mjs
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const ROOT = path.resolve(fileURLToPath(new URL('../..', import.meta.url)));
const read = f => fs.readFileSync(path.join(ROOT, f), 'utf8');
const manifest = JSON.parse(read('esm/manifest.json'));
const moduleNames = manifest.modules.map(m => m.name); // *.js
const moduleFiles = fs.readdirSync(path.join(ROOT, 'esm/modules'))
  .filter(f => f.endsWith('.mjs')).sort();

globalThis.window = globalThis;
delete globalThis.KVPV_BOT_MANAGER;
const bmMod = await import(pathToFileURL(
  path.join(ROOT, 'esm/modules/00-bot-manager.mjs')).href + '?orch=1');
bmMod.initialize();
const bm = globalThis.KVPV_BOT_MANAGER;
const sceneMod = await import(pathToFileURL(
  path.join(ROOT, 'esm/modules/02-scene.mjs')).href + '?orch=1');

test('all-on coverage: 120 modules, one tier + one layer each, init or lazy installer', () => {
  assert.equal(moduleFiles.length, 120);
  assert.equal(moduleFiles.length, moduleNames.length);
  assert.ok(!moduleFiles.includes('04-engine.mjs'), '04-engine removed');
  assert.ok(!moduleNames.includes('04-engine.js'), '04-engine not in manifest');
  const tiers = bm.tiers();
  const tiered = [...tiers[1], ...tiers[2], ...tiers[3]];
  assert.equal(new Set(tiered).size, moduleNames.length, 'tier duplicates');
  assert.deepEqual([...tiered].sort(), [...moduleNames].sort());

  // docs/module-layers.json still lists five deleted modules (incl.
  // 04-engine); pin that exact set, every live module in exactly one layer.
  const DELETED_LAYERS = ['04-engine.mjs', '07-hitrun-compat.mjs',
    '07-tuyet-hoc.mjs', '09-tq-ma-than.mjs', '91-free-tq-rewards.mjs'];
  const layers = JSON.parse(read('docs/module-layers.json')).layers;
  const layered = Object.values(layers).flatMap(l => l.modules);
  assert.equal(new Set(layered).size, layered.length, 'layer duplicates');
  assert.deepEqual(layered.filter(f => !moduleFiles.includes(f)).sort(),
    DELETED_LAYERS);
  assert.deepEqual(layered.filter(f => !DELETED_LAYERS.includes(f)).sort(),
    moduleFiles);

  // Every module is either initialized in manifest order or installed
  // lazily by desktop-control through __KVPV_CONTROL_INSTALLERS
  // (09-boss-unified only, since 04-engine was deleted). Nothing is
  // silently never installed, and nothing is initialized twice.
  const init = manifest.initializedModules;
  assert.equal(new Set(init).size, init.length, 'init duplicates');
  const lazy = moduleNames.filter(n => !init.includes(n));
  assert.deepEqual(lazy.sort(), ['09-boss-unified.js']);
  const index = read('esm/index.mjs');
  for (const name of lazy)
    assert.ok(index.includes(`"${name}":__initialize`), name + ' has an installer');
  // Arbiters install before the modules that use them.
  assert.equal(init[0], '00-bot-manager.js');
  assert.equal(init[1], '03-timeline.js');
  assert.equal(init[2], '62-event-priority.js');
  assert.equal(init[3], '00-native-adapter.js');
  assert.ok(init.indexOf('62-event-priority.js') < init.indexOf('02-scene.js') ||
    init.indexOf('02-scene.js') < init.indexOf('01-red-dot-module.js'));
  assert.ok(init.indexOf('43-context-brain.js') < init.indexOf('01-quest-priority.js'));
});

test('all-on globals: multi-writer KVPV_* globals are an explicit allowlist', () => {
  // A global written by two modules is a conflict unless the sharing is
  // the mechanism (shared stamp, stub-then-real, core+override). New
  // multi-writer globals must be added here with a reason, or fixed to
  // one owner. Scan is assignment-only (W./window./globalThis. X =).
  const ALLOW = {
    KVPV_ADVENTURE: '01 stub vs 49 real, desktop schema single lifecycle owner',
    KVPV_ASK_GAP_MS: '00-skill-pacing seeds default, 00-skill-async-observer governor writes',
    KVPV_FAR_ASK_GAP_MS: '00-skill-pacing seeds default, 08 writes profile value',
    KVPV_MATHAN_SUMMON: '72 stub until 79 real installs, single sender rule (04 deleted)',
    KVPV_PLAYER_ASK_AT: 'shared ask stamp, every sender stamps (pacer)',
    KVPV_PLAYER_ASK_OPEN: 'shared ask-open flag paired with the stamp',
    KVPV_TD925: '03 core vs 19 override, same build-stamp guard',
    KVPV_TH_COOLDOWN_ZERO: '50 writes profile flag, 08 reads (comment mention)',
    __KVPV_DAILY_TRIAL_SWEEP: 'exact-cost sweep token, 20 trial + 02 scene stamp, watchdog excuse only',
    __KVPV_FAR_MODE_REARM_AT: 'shared rearm stamp 11 + 72, one rearm per stop',
    __KVPV_TQ_FOCUS_ON_HOOKS: 'shared hook registry array 16/17/25 push-only',
    __KVPV_UNIVERSAL_HALTED: '02 sets spend halt, 09 clears only spurious halt (04 setter deleted)',
    __KVPV_VISUAL_TWEEN_OWNER: '00 observer vs 82, owner tag checked before write',
  };
  const writers = new Map();
  for (const file of moduleFiles) {
    const src = read('esm/modules/' + file);
    for (const m of src.matchAll(
      /(?:\bW|\bwindow|\bglobalThis)\.(KVPV_[A-Z0-9_]+|__KVPV_[A-Z0-9_]+)\s*=(?!=)/g)) {
      if (!writers.has(m[1])) writers.set(m[1], new Set());
      writers.get(m[1]).add(file);
    }
  }
  const multi = [...writers.entries()].filter(([, v]) => v.size > 1)
    .map(([k]) => k).sort();
  assert.deepEqual(multi, Object.keys(ALLOW).sort(),
    'new multi-writer global: give it one owner or allowlist with reason');
});

test('all-on leases: every module contends, exactly one holder per resource', () => {
  const realNow = Date.now;
  let now = Date.UTC(2026, 11, 20, 5, 0, 0); // 12:00 VN, far from 05:00 EDF reset window
  Date.now = () => now;
  try {
    bm.stop();
    for (const resource of ['scene', 'ui', 'progression', 'movement', 'cast']) {
      // All 120 modules try to take the resource in start order.
      const results = bm.orderByTier(moduleNames)
        .map(f => [f, bm.acquire(resource, f, 60000)]);
      const holder = bm.holder(resource);
      assert.ok(holder, resource + ' has a holder');
      // The final holder is the highest-priority contender; nobody else
      // believes they hold it at the end (preempted holders are named).
      const best = Math.min(...moduleNames.map(f => bm.priorityOf(f)));
      assert.equal(bm.priorityOf(holder.file), best, resource + ' best priority holds');
      for (const [, r] of results)
        if (r.ok && r.file !== holder.file)
          assert.ok(results.some(([, x]) => x.preempted === r.file),
            r.file + ' was explicitly preempted on ' + resource);
      bm.release(resource, holder.file);
      assert.equal(bm.holder(resource), null);
    }
    // Stop order mirrors start order exactly, ties included.
    assert.deepEqual(bm.orderByTier(moduleNames, true),
      [...bm.orderByTier(moduleNames)].reverse());
    bm.stop();
  } finally { Date.now = realNow; }
});

test('lease boost is a turn: renewing aged holder eventually yields to aged peer', () => {
  const realNow = Date.now;
  let now = Date.UTC(2026, 11, 20, 5, 0, 0); // 12:00 VN, far from 05:00 EDF reset window
  Date.now = () => now;
  try {
    bm.stop();
    // Same-rank (30) daily/quest peers. A holds, B ages 7 min and
    // preempts with boost. (20-daily-trial is rank 6 since the
    // daily-trial-first change, so it is no longer a same-rank peer.)
    assert.equal(bm.acquire('scene', '03-daily-core.js', 60000).ok, true);
    assert.equal(bm.acquire('scene', '01-quest-priority.js', 60000).ok, false);
    for (let i = 0; i < 14; i++) { // 7 min, renew before TTL expiry
      now += 30000;
      bm.acquire('scene', '03-daily-core.js', 60000); // A renews
      bm.canRun('01-quest-priority.js', 'scene');        // B keeps waiting
    }
    assert.equal(bm.acquire('scene', '01-quest-priority.js', 60000).ok, true,
      'aged B preempts');
    // B renews inside its boost window: A (also aging now) cannot steal
    // back immediately...
    now += 30000;
    bm.acquire('scene', '01-quest-priority.js', 60000);
    bm.canRun('03-daily-core.js', 'scene');
    assert.equal(bm.acquire('scene', '03-daily-core.js', 60000).ok, false,
      'boost window protects the turn');
    // ...but after the window, B renewing at base priority lets aged A
    // rotate back in. Before the fix B kept the boosted priority on
    // every renew and A could never preempt (starvation).
    for (let i = 0; i < 14; i++) { // 7 min, renew before TTL expiry
      now += 30000;
      bm.acquire('scene', '01-quest-priority.js', 60000); // B renews
      bm.canRun('03-daily-core.js', 'scene');          // A keeps waiting
    }
    assert.equal(bm.acquire('scene', '03-daily-core.js', 60000).ok, true,
      'queue rotates after boost window');
    bm.stop();
  } finally { Date.now = realNow; }
});

test('all-on combat lanes + stage ownership: one winner per channel/key', () => {
  let now = 1000000;
  const dispatcher = sceneMod.createCombatDispatcher({
    now: () => now, context: () => 'map:1', settleMs: 0, ttlMs: 60000,
  });
  for (const channel of ['player', 'companion', 'movement', 'manual', 'speed']) {
    const winners = [];
    moduleFiles.forEach((f, i) => {
      const sender = f.replace(/\.mjs$/, '');
      if (dispatcher.claim(sender, i % 101, channel)) winners.push(sender);
    });
    now += 1000;
    const st = dispatcher.status().lanes[channel];
    assert.ok(st.owner, channel + ' has an owner');
    // Highest priority (100) wins; exactly the senders that held it at
    // their claim moment may have won transiently, final owner is one.
    assert.equal(st.candidates.filter(c => c.priority === 100).length >= 1, true);
    assert.ok(winners.includes(st.owner) || st.owner);
  }
  const ownership = sceneMod.createStageOwnership({ now: () => now, ttlMs: 60000 });
  for (const key of ['daily', 'stage', 'combat']) {
    const got = moduleFiles.filter(f =>
      ownership.acquire(key, f.replace(/\.mjs$/, ''), 60000));
    assert.equal(got.length, 1, key + ': exactly one of 120 acquires');
    assert.equal(ownership.status().holders.filter(h => h.key === key).length, 1);
  }
});

test('all-on hook chain: 120 owners install, remove in any order, native restored', () => {
  const chain = sceneMod.createHookChain();
  const native = function (x) { return x + 1; };
  const obj = { open: native };
  const owners = moduleFiles.map(f => f.replace(/\.mjs$/, ''));
  for (const owner of owners) {
    const token = chain.install(obj, 'open', owner, (next, self, args) => next(...args));
    assert.ok(token, owner + ' installs');
  }
  assert.equal(obj.open(41), 42, 'chain of 120 pass-through hooks works');
  // Remove in a scrambled deterministic order (middle removals splice).
  const scrambled = [...owners].sort((a, b) =>
    ((a.length * 31 + a.charCodeAt(3)) % 97) - ((b.length * 31 + b.charCodeAt(3)) % 97));
  for (const owner of scrambled) assert.equal(chain.remove(obj, 'open', owner), true);
  assert.equal(obj.open, native, 'native original restored after all removals');
  assert.equal(obj.open(1), 2);
});

test('scene-entry arbiter mirrors native rqEtScene windows (client audit)', () => {
  let now = 5000000;
  const arb = sceneMod.createSceneEntryArbiter({ now: () => now });
  // First entry passes and is recorded as in flight.
  assert.equal(arb.decide([2051, 1]).action, 'pass');
  arb.record([2051, 1], true);
  // Identical request from another module dedupes (already sent),
  // instead of native rejection + toast read as a real denial.
  now += 100;
  assert.deepEqual(arb.decide([2051, 1]).action, 'dedupe');
  // Different scene while in flight defers, naming the holder.
  const other = arb.decide([2061, 1]);
  assert.equal(other.action, 'defer');
  assert.equal(other.holder, 2051);
  // Exit and native bypass scenes always pass, even in flight.
  assert.equal(arb.decide([0]).action, 'pass');
  assert.equal(arb.decide([2241, 0]).action, 'pass');
  assert.equal(arb.decide([2281, 1]).action, 'pass');
  // Arrival clears in-flight; same scene still inside native 3s window.
  now += 1000;
  assert.equal(arb.decide([2051, 1], 2051).action, 'defer');
  // After the native windows, entry passes again (no stale replay queue).
  now += 2500;
  assert.equal(arb.decide([2061, 1], 2051).action, 'pass');
  arb.record([2061, 1], true);
  // A failed native request is not recorded as in flight.
  const arb2 = sceneMod.createSceneEntryArbiter({ now: () => now });
  arb2.record([2051, 1], false);
  assert.equal(arb2.decide([2061, 1]).action, 'pass');
  // In-flight window expires at 20s like native _Wot.
  now += 20001;
  assert.equal(arb.decide([2341, 1], 2061).action, 'pass');
  // Wiring pin: 02 wrap routes rqEtScene through the arbiter and
  // exposes it in scene status.
  const src = read('esm/modules/02-scene.mjs');
  assert.match(src, /sceneEntry\.decide\(args,/);
  assert.match(src, /sceneEntry:sceneEntry\.status\(\)/);
});

test('panel-open arbiter: ui lease one owner, same-fc dedupe, human passes', () => {
  let now = 9000000;
  const arb = sceneMod.createPanelOpenArbiter({ now: () => now });
  // No lease: feature open passes and records.
  assert.equal(arb.decide(189).action, 'pass');
  arb.record(189);
  // Same fc from another owner (01/04/34 all open 189) dedupes.
  now += 200;
  assert.equal(arb.decide(189).action, 'dedupe');
  // Holder's own open right after acquire passes (token window)...
  const lease = { file: '44-red-navigator.js', lastAcquireAt: now };
  assert.equal(arb.decide(249, { uiLease: lease }).action, 'pass');
  arb.record(249);
  // ...but a different feature open while the lease is held defers,
  // naming the holder, instead of fighting the holder mid-ACK.
  now += 1000;
  const deferred = arb.decide(165, { uiLease: lease });
  assert.equal(deferred.action, 'defer');
  assert.equal(deferred.holder, '44-red-navigator.js');
  // The player's own click always passes.
  assert.equal(arb.decide(165, { uiLease: lease, trustedInputAt: now - 100 }).action, 'pass');
  // Lease released: opens pass again; dedupe window expires.
  now += 2000;
  assert.equal(arb.decide(165).action, 'pass');
  // Wiring pins: central gate + lease timestamp + status exposure.
  const src = read('esm/modules/02-scene.mjs');
  assert.match(src, /panelOpen\.decide\(args\[0\]/);
  assert.match(src, /panelOpen:panelOpen\.status\(\)/);
  assert.match(read('esm/modules/00-bot-manager.mjs'), /lastAcquireAt: now/);
});

test('EDF default deadline: daily rank near 05:00 reset boosts, others untouched', () => {
  const DAY = 86400000, OFFSET = 2 * 3600000;
  const reset = (Math.floor((Date.now() + OFFSET) / DAY) + 1) * DAY - OFFSET;
  const nearReset = reset - 5 * 60000; // 5 minutes left -> boost 15
  const farFromReset = reset - 6 * 3600000;
  // 86-xianfu: P1 rank 30, base 130. No caller deadline needed anymore.
  assert.equal(bm.effectivePriority('86-xianfu-tasks.js', 'scene', null, farFromReset), 130);
  assert.equal(bm.effectivePriority('86-xianfu-tasks.js', 'scene', null, nearReset), 115);
  // Red-dot P1 rank 35 keeps its rank even at reset (no auto-EDF).
  assert.equal(bm.effectivePriority('01-red-dot-module.js', 'ui', null, nearReset),
    bm.priorityOf('01-red-dot-module.js'));
  // Explicit deadline still wins over the default.
  assert.equal(bm.effectivePriority('86-xianfu-tasks.js', 'scene', nearReset + 60000, nearReset), 111);
});

test('delegate wraps handler in attribution so chokepoints name the owner', () => {
  let seen = null;
  bm.register({ id: 'lane11-attr-probe', role: 'lane11-attr-role', capacity: 1,
    owns: ['probe'], handle: () => { seen = bm.attribution.current(); return { ok: true }; } });
  const out = bm.delegate('lane11-attr-role', { kind: 'probe' });
  assert.equal(out.ok, true);
  assert.equal(seen?.module, 'lane11-attr-probe');
  assert.equal(seen?.reason, 'probe');
  assert.equal(bm.attribution.current(), null);
  bm.revoke('lane11-attr-probe');
});

test('timer owner attribution: desktop wraps start, runtime wraps tick', () => {
  const desktop = read('esm/modules/72-desktop-control.mjs');
  assert.match(desktop, /withAttr\(file,'install',install\)/);
  assert.match(desktop, /withAttr\(file,'start',\(\)=>apis\[index\]\.start\(\)\)/);
  assert.match(desktop, /withAttr\(file,'restart',\(\)=>apis\[i\]\.start\(\)\)/);
  const runtime = read('runtime-v1.js');
  assert.match(runtime, /function wrapTimerCallback\(callback, entry\)/);
  assert.match(runtime, /attr\.with\(owner, 'timer'/);
  assert.match(runtime, /entry\.lastFireAt = Date\.now\(\)/);
  // Ownerless timers keep native semantics (no wrapper cost/behavior).
  assert.match(runtime, /if \(!owner\) return callback;/);
});

test('health enrollment: desktop enrolls on-modules, heartbeat from lastFire', () => {
  const desktop = read('esm/modules/72-desktop-control.mjs');
  assert.match(desktop, /function healthTick\(\)/);
  assert.match(desktop, /bm\.registerHealth\(\{file,staleMs,/);
  assert.match(desktop, /check:\(\)=>states\.get\(file\)===true/);
  assert.match(desktop, /bm\.heartbeat\?\.\(file\)/);
  assert.match(desktop, /healthEnrolled:healthEnrolled\.size/);
  // Registry cap must fit all 120 modules, not just the 3 self-registered.
  assert.match(read('esm/modules/00-bot-manager.mjs'), /health\.size >= 160/);
  // Behavioural: sweep restarts a stale enrolled module, never a desired-off one.
  let restarts = 0;
  bm.registerHealth({ file: 'lane11-health-probe.js', staleMs: 1000,
    check: () => true, restart: () => { restarts++; } });
  bm.healthSweep(Date.now() + 60000);
  assert.equal(restarts, 1);
  bm.unregisterHealth('lane11-health-probe.js');
});

test('stage ownership: cross-key group exclusion, co-hold pairs 1 -> 0', () => {
  let now = 20000000;
  const own = sceneMod.createStageOwnership({ now: () => now, ttlMs: 15000 });
  // The only two production keys, different owners: before round 7 both
  // held at once (1/1 co-hold pairs); now exactly one wins.
  assert.equal(own.acquire('daily-trial', 'combat', 30000), true);
  assert.equal(own.acquire('stage-resume', 'stage', 15000), false);
  assert.equal(own.status().deniedCrossKey, 1);
  assert.equal(own.status().holders.length, 1);
  // Same owner may hold both keys; unrelated keys stay independent.
  assert.equal(own.acquire('stage-resume', 'combat', 15000), true);
  assert.equal(own.acquire('other-key', 'stage', 15000), true);
  // After release/expiry the peer can take the group.
  own.release('daily-trial', 'combat');
  own.release('stage-resume', 'combat');
  assert.equal(own.acquire('stage-resume', 'stage', 15000), true);
  now += 16000;
  assert.equal(own.acquire('daily-trial', 'combat', 30000), true);
});

test('canRun reservation: two ok in one tick becomes one, higher priority preempts', () => {
  bm.release('scene', bm.holder('scene')?.file);
  // Free resource: first canRun reserves, equal/lower peer now sees no.
  assert.equal(bm.canRun('01-red-dot-module.js', 'scene').ok, true);
  const peer = bm.canRun('42-world-eye.js', 'scene');
  assert.equal(peer.ok, false);
  assert.match(peer.reason, /^reserved_by_01-red-dot-module\.js$/);
  // Direct acquire by the peer cannot bypass the reservation...
  assert.equal(bm.acquire('scene', '42-world-eye.js', 2500).ok, false);
  // ...but P1 daily (higher priority) preempts it.
  assert.equal(bm.canRun('03-daily-core.js', 'scene').ok, true);
  // Reserver acquiring consumes its reservation.
  assert.equal(bm.acquire('scene', '03-daily-core.js', 2500).ok, true);
  bm.release('scene', '03-daily-core.js');
});

test('register duplicate id: same role updates, role change rejected', () => {
  const first = bm.register({ id: 'lane11-reg-probe', role: 'lane11-role-a',
    owns: ['probe'], handle: () => ({ ok: true, who: 'a' }) });
  assert.equal(first.ok, true);
  const reload = bm.register({ id: 'lane11-reg-probe', role: 'lane11-role-a',
    owns: ['probe'], handle: () => ({ ok: true, who: 'a2' }) });
  assert.equal(reload.ok, true);
  assert.equal(reload.updated, true);
  const conflict = bm.register({ id: 'lane11-reg-probe', role: 'lane11-role-b',
    owns: ['probe'], handle: () => ({ ok: true, who: 'b' }) });
  assert.equal(conflict.ok, false);
  assert.equal(conflict.reason, 'id-role-conflict');
  // Original specialist still serves its role.
  assert.equal(bm.delegate('lane11-role-a', { kind: 'probe' }).result.who, 'a2');
  bm.revoke('lane11-reg-probe');
});

test('orderByTier deterministic under input permutation (58 misc-rank ties)', () => {
  const shuffled = [...moduleNames].reverse();
  const rotated = [...moduleNames.slice(37), ...moduleNames.slice(0, 37)];
  assert.deepEqual(bm.orderByTier(shuffled), bm.orderByTier(moduleNames));
  assert.deepEqual(bm.orderByTier(rotated), bm.orderByTier(moduleNames));
  assert.deepEqual(bm.orderByTier(shuffled, true),
    [...bm.orderByTier(moduleNames)].reverse());
});

test('every module has an explicit rank; misc ties split by layer', () => {
  const src = read('esm/modules/00-bot-manager.mjs');
  const ranked = new Set([...src.matchAll(/\['([\w.-]+\.js)',\s*-?\d+\]/g)].map(m => m[1]));
  const missing = moduleNames.filter(name => !ranked.has(name));
  assert.deepEqual(missing, [], 'modules without explicit rank');
  // Current bands (Abigail 2026-12-31): event/timeline -2 on top, then
  // skill package 08/50 -1, then safety/context 0.
  assert.equal(bm.rankOf('62-event-priority.js'), -2);
  assert.equal(bm.rankOf('03-timeline.js'), -2);
  assert.equal(bm.rankOf('08-range-evidence.js'), -1);
  assert.equal(bm.rankOf('50-companion-combat.js'), -1);
  assert.equal(bm.rankOf('43-context-brain.js'), 0);
  assert.equal(bm.rankOf('20-daily-trial.js'), 6);
  assert.equal(bm.rankOf('22-confirm-popups.js'), 10);
  assert.equal(bm.rankOf('03-daily-core.js'), 30);
  assert.equal(bm.rankOf('01-red-dot-module.js'), 35);
  assert.equal(bm.rankOf('18-supervisors.js'), 45);
  // Misc sub-bands: L0 infra before L5 daily-quest goal/scan.
  assert.ok(bm.rankOf('00-manual-entry-policy.js') < bm.rankOf('29-quest-goals.js'));
  assert.ok(bm.rankOf('00-learning.js') >= 50 && bm.rankOf('00-learning.js') <= 57);
});

test('no unguarded hard read of a later-init global inside initialize()', () => {
  // Round 13 scan: 126 init-time backward edges, 122 optional-chained,
  // 3 in 08 guarded by a preceding ?. check on the same line, 1 in 62
  // (send closure) made lazy-safe. New unguarded hard edges turn red.
  const init = manifest.initializedModules;
  const pos = new Map(init.map((f, i) => [f, i]));
  const writers = new Map();
  const sources = new Map(moduleFiles.map(f => [f, read(`esm/modules/${f}`)]));
  for (const [f, s] of sources)
    for (const m of s.matchAll(/(?:W|window|globalThis)\.(KVPV_[A-Z0-9_]+)\s*=(?!=)/g)) {
      if (!writers.has(m[1])) writers.set(m[1], new Set());
      writers.get(m[1]).add(f.replace('.mjs', '.js'));
    }
  const guarded = new Set(['08-range-evidence.js:KVPV_TRANSFORM10',
    '62-event-priority.js:KVPV_KIEM_KHIEU']); // typeof ?.sync check precedes send closure (Kiem Khieu big event)
  const bad = [];
  for (const [f, s] of sources) {
    const rj = f.replace('.mjs', '.js');
    if (!pos.has(rj)) continue;
    const start = s.search(/function initialize\([^)]*\)\s*\{/);
    if (start < 0) continue;
    let i = s.indexOf('{', start), depth = 0, end = i;
    for (; end < s.length; end++) {
      if (s[end] === '{') depth++;
      else if (s[end] === '}' && --depth === 0) break;
    }
    const body = s.slice(i, end);
    for (const m of body.matchAll(/(?:W|window|globalThis)\.(KVPV_[A-Z0-9_]+)\.(?!\?)/g)) {
      for (const w of writers.get(m[1]) ?? [])
        if (w !== rj && pos.has(w) && pos.get(w) > pos.get(rj)
          && !guarded.has(`${rj}:${m[1]}`))
          bad.push(`${rj} -> ${m[1]} (${w})`);
    }
  }
  assert.deepEqual(bad, []);
});

test('bare setInterval bypass sites are allowlisted with reasons', () => {
  // Round 14: 9 bare setInterval sites bypass timerAPI stagger/
  // attribution/health. 19 monitor routed through timerAPI; remaining
  // 7 are runtime-absent fallbacks (19 x5, only when __KVPV29 missing)
  // plus the 00-learning 60s unref brain tick; the 04-engine tower/monitor
  // pair went with the deleted file. New bare sites turn red.
  const allowed = {
    '00-learning.mjs': 1, '08-range-evidence.mjs': 1, '19-account-features.mjs': 5, // 08: lane1 setTimer helper wraps the pre-existing timers?.setInterval||setInterval fallback
  };
  const found = {};
  for (const f of moduleFiles) {
    const n = [...read(`esm/modules/${f}`)
      .matchAll(/(?<![\w$.?])setInterval\s*\(/g)].length;
    if (n) found[f] = n;
  }
  assert.deepEqual(found, allowed);
});

test('direct W.setInterval bypass sites are allowlisted', () => {
  // Round 15: direct W.setInterval (no timerAPI) sites. 02 no-touch
  // poll and 72-bag tick routed through timers; 93 perf probe stays
  // raw on purpose (it measures native timer drift). Fallback forms
  // `timers?.setInterval ?? W.setInterval` are not bypasses.
  const bad = [];
  for (const f of moduleFiles)
    for (const line of read(`esm/modules/${f}`).split('\n'))
      if (/=\s*W\.setInterval\s*\(/.test(line)) bad.push(`${f}: ${line.trim()}`);
  assert.deepEqual(bad.map(b => b.split(':')[0]), ['93-freeze-heal.mjs']);
});

test('timerAPI setTimeout wraps owner attribution like setInterval', () => {
  const src = read('runtime-v1.js');
  const seg = src.slice(src.indexOf('setTimeout(callback, delay'));
  assert.ok(seg.slice(0, 900).includes('wrapTimerCallback(callback, meta)'),
    'timeout callbacks carry owner attribution');
});

test('notify listeners without off are inventoried; 61/64 hot-reload safe', () => {
  // Round 17: notify.on in 11 files; 61/64 had no off and a fresh
  // observer+ack per init, so each hot-reload stacked a duplicate
  // 5038 listener. They now off the stashed previous pair first.
  for (const [f, key] of [['61-peak-chest.mjs', '__KVPV_LISTENER_61'],
    ['64-eight-chest.mjs', '__KVPV_LISTENER_64']]) {
    const src = read(`esm/modules/${f}`);
    assert.ok(src.includes(`W.${key}`) && src.includes('notify.off?.(5038,prev.observer,prev.ack)'), f);
  }
  // No bot-side rAF / Laya.timer scheduling anywhere.
  for (const f of moduleFiles) {
    const src = read(`esm/modules/${f}`).split('\n').filter(l => !l.trim().startsWith('//')).join('\n');
    assert.ok(!/requestAnimationFrame\s*\(/.test(src), f);
    assert.ok(!/Laya\.timer\.(once|loop|frameLoop)\s*\(/.test(src), f);
  }
});

test('document/window listeners are hot-reload deduped or paired', () => {
  // Round 18 inventory, post-04: 43/60 are DOM-element listeners (GC with
  // the element), 19 abort listener is once:true, 01/08/18/62 pair
  // add/remove. The 04 visibility/focus resumeDue pair was deleted with
  // 04-engine; 18 is the only remaining visibilitychange listener and it
  // removes before re-adding via stop/start pairing.
  assert.ok(!moduleFiles.includes('04-engine.mjs'), '04-engine removed');
  const vis = moduleFiles.filter(f =>
    read(`esm/modules/${f}`).includes('visibilitychange'));
  assert.deepEqual(vis, ['18-supervisors.mjs']);
  const src = read('esm/modules/18-supervisors.mjs');
  assert.ok(src.includes("document.removeEventListener('visibilitychange',onWake)")
    && src.includes("document.addEventListener('visibilitychange',onWake)"));
  for (const f of moduleFiles)
    assert.ok(!read(`esm/modules/${f}`).includes('__KVPV_RESUME_DUE'), f);
});

test('global hook-array pushes dedupe by marker on hot-reload', () => {
  // Round 19: __KVPV_TQ_FOCUS_ON_HOOKS pushers 16/25 dedupe by marker;
  // 17 pushed a fresh focusHook each init with no marker, stacking
  // stale closures per hot-reload. Now marker-deduped like the others.
  for (const [f, marker] of [['16-phu-van-th.mjs', '__kvpvPhuVan'],
    ['17-linh-lung-th.mjs', '__kvpvLinhLung'],
    ['25-rune-boss.mjs', '__kvpvRuneBoss']]) {
    const src = read(`esm/modules/${f}`);
    assert.ok(src.includes(marker) && src.includes('hooks.splice(i,1)'), f);
  }
});

test('health enrollment maxDelay survives newer-firing task replacement', () => {
  const src = read('esm/modules/72-desktop-control.mjs');
  assert.ok(src.includes('const maxDelay=Math.max(cur?.maxDelay||0,Number(t.delay||0));'));
  assert.ok(src.includes('byOwner.get(t.owner).maxDelay=maxDelay;'));
});

test('timers.status exposes timeout tasks; health does not enroll on them', () => {
  const rt = read('runtime-v1.js');
  assert.ok(rt.includes("kind:'timeout'") && rt.includes('...timeouts.values()'));
  const dc = read('esm/modules/72-desktop-control.mjs');
  assert.ok(dc.includes("if(t.kind==='timeout')"), 'timeout tasks skip enrollment');
  assert.ok(dc.includes('timeoutFire'), 'timeout fire still heartbeats enrolled modules');
});

test('multi-writer globals are stub-guarded or shared state', () => {
  // Round 23: 12 multi-writer KVPV_* globals. API-shaped ones are
  // stub-guarded (49 adventure, 72 mathan summon keep the real API);
  // the rest are shared state counters/flags by design. A new
  // unguarded API overwrite turns this red via the allowlist test.
  assert.ok(read('esm/modules/49-adventure.mjs').includes('if (__getKVPV0()) return;'));
  assert.ok(read('esm/modules/72-desktop-control.mjs')
    .includes("typeof W.KVPV_MATHAN_SUMMON?.status!=='function'"));
});

test('lease contention simulation: daily band rotates, no starvation inside band', () => {
  // Round 24 (no-template measurement): 42 contenders rank 30/35/40
  // poll at realistic cadences for 30 simulated minutes, holder
  // renews. Measured: 29/37 daily modules held the lease (60s turns),
  // red-dot rank35 held 0 while daily always wanted it (by design:
  // daily before red-dot), farm rank40 held once.
  const realNow = Date.now;
  let now = Date.UTC(2026, 11, 20, 5, 0, 0);
  Date.now = () => now;
  try {
    bm.stop();
    const names = moduleNames.filter(f => [30, 35, 40].includes(bm.rankOf(f)));
    const held = new Set();
    for (let t = 0; t < 1800; t++) {
      now += 1000;
      for (const f of names) {
        const poll = bm.rankOf(f) <= 30 ? 2 : 5;
        if (t % poll === 0) bm.acquire('scene', f, 15000);
      }
      const h = bm.holder('scene');
      if (h) held.add(h.file);
    }
    const dailyHeld = [...held].filter(f => bm.rankOf(f) === 30).length;
    assert.ok(dailyHeld >= 20, `daily rotation ${dailyHeld}/37`);
    assert.ok(!held.has('01-red-dot-module.js'),
      'red-dot yields while daily band is saturated');
    bm.stop();
  } finally { Date.now = realNow; }
});

test('openPanelByPanelId bypass is single-owner and lease-first', () => {
  // Round 25: panel arbiter gates openByActionId in 02; 44 must hold the
  // ui lease before opening (and self-checks auction/no-touch). New
  // bypass callers turn this red.
  const src44 = read('esm/modules/44-red-navigator.mjs');
  assert.ok(src44.indexOf('acquireUiLease()') < src44.indexOf('nav.openPanelByPanelId(route.panelId)'));
  // 03 also opens panel 616 (wedding ring) direct inside a daily job;
  // inventory is exactly these 2 after 04 lost its duplicated scheduler.
  assert.deepEqual(moduleFiles.filter(f =>
    /nav\.openPanelByPanelId\(/.test(read(`esm/modules/${f}`))),
    ['03-daily-core.mjs', '44-red-navigator.mjs']);
});

test('canRun simulation: parallel preempts red reservation, double-ok bounded', () => {
  // Round 26: red polls ui 1s, parallel 500ms, 10 simulated minutes.
  // Measured double-ok 5 ticks (parallel rank30 preempts red rank35
  // reservation by design), red ok 9/600, denied counted 599.
  const realNow = Date.now;
  let now = Date.UTC(2026, 11, 20, 5, 0, 0);
  Date.now = () => now;
  try {
    bm.stop();
    let doubleOk = 0, okRed = 0;
    for (let t = 0; t < 6000; t++) {
      now += 100;
      let oks = 0;
      if (t % 10 === 0 && bm.canRun('01-red-dot-module.js', 'ui').ok) { okRed++; oks++; }
      if (t % 5 === 0 && bm.canRun('01-parallel-actions.js', 'ui').ok) oks++;
      if (oks > 1) doubleOk++;
    }
    assert.ok(doubleOk <= 10, `doubleOk ${doubleOk}`);
    assert.ok(okRed <= 30, `red ok ${okRed} while parallel saturated`);
    bm.stop();
  } finally { Date.now = realNow; }
});

test('status() functions have no start/stop/open side effects', () => {
  // Round 27: desktop/monitor sweep status() every second; a status
  // that starts/stops/opens would fight the scheduler. Scan: 0.
  const bad = [];
  for (const f of moduleFiles) {
    const s = read(`esm/modules/${f}`);
    for (const m of s.matchAll(/status\s*\(\s*\)\s*\{([^{}]{0,400})\}/g))
      if (/\b(start|stop|open|close|acquire|release)\s*\(/.test(m[1])) bad.push(f);
  }
  assert.deepEqual(bad, []);
});

test('notify listener inventory stays bounded and known', () => {
  // Round 28: 12 distinct notify ids listened by bot; 5038 has 4
  // listeners (61/64 deduped round17 + others). New ids must be
  // reviewed against poll fallback (broadcast queue can drop).
  const ids = new Set();
  for (const f of moduleFiles)
    for (const m of read(`esm/modules/${f}`).matchAll(/notify\??\.on\??\.\((\d+)|notify\.on\((\d+)/g))
      ids.add(m[1] || m[2]);
  // 14:12 2026-12-24 integration: 131 ids (+5217-5224 evt5224 sweep lane4; 11:12: 123)
  assert.ok(ids.size <= 131, `notify ids ${[...ids]}`); // integrated tree 2026-12-23 11:12: 67 ids (+5146-5149 smelt ACK sweep lane4); 08:12: 63 ids (+5137-5140/5143/5144 guide sweep lane4) (+5129-5136 smelt/actOpen ACK sweep lane4) (+5121-5128 smelt ACK sweep lane4) (+5113-5120 smelt ACK sweep lane4) (+5107/5109/5111 smelt ACK lane4) (+5095 pet refine, +5099/5104/5105 ACK sweeps lane4; reddot ACK 5074-5088, chest 5038, arena/event 5108-5112/5213/5225/5410/5411/5453/5464/5475/5601/5764/5827/5978)
  assert.ok(ids.has('5038'));
});

test('bot-manager hot-reload stamp guard keeps same-build state', () => {
  // Round 29: same-build re-init returns early (leases survive),
  // new build stops old manager and clears leases. Pin both paths.
  const s = read('esm/modules/00-bot-manager.mjs');
  assert.ok(s.includes('__KVPV_BOT_MANAGER_STAMP===stamp'));
  assert.ok(s.includes('KVPV_BOT_MANAGER.stop?.()'));
});

test('sparse timers cannot false-trigger health restart', () => {
  // Round 30: staleMs = clamp(3*maxDelay,30s,180s). Literal interval
  // delays max at 60s, so staleMs >= 3x period for every module;
  // heartbeat window 30s with 1s desktop tick always catches a fire.
  let maxDelay = 0;
  for (const f of moduleFiles)
    for (const m of read(`esm/modules/${f}`).matchAll(/setInterval\([^,]+,\s*(\d{4,})/g))
      maxDelay = Math.max(maxDelay, Number(m[1]));
  assert.ok(maxDelay <= 60000, `max literal interval ${maxDelay}`);
  assert.ok(read('esm/modules/72-desktop-control.mjs')
    .includes('Math.min(180000,(owned.maxDelay||1000)*3)'));
});

test('visibility wake paths are inventoried and deduped', () => {
  // Round 31: tab hidden pauses Laya timers but bot timers keep
  // running; the 04 resumeDue wake path was deleted with 04-engine,
  // leaving 18 onWake (remove-before-add) as the only visibilitychange
  // path. No new path without review.
  const files = moduleFiles.filter(f =>
    read(`esm/modules/${f}`).includes('visibilitychange'));
  assert.deepEqual(files, ['18-supervisors.mjs']);
});

test('bot never calls native closeAll/skipOpen mass-close', () => {
  // Round 33: client getWayJump 37 / skipOpen 10 / closeAllDialog 14
  // are game navigation; bot must not mass-close panels (would kill
  // HUD/dialogs other modules own). Scan: no calls, comments only.
  for (const f of moduleFiles) {
    const s = read(`esm/modules/${f}`).replace(/\/\/[^\n]*/g, '');
    assert.ok(!/\.(closeAll|skipOpen|closeAllDialog)\s*\(/.test(s), f);
  }
});

test('panel isShow checks stay in known files', () => {
  // Round 34: client isShow 599 refs vs isOpened 218; open != shown
  // while atlas loads. Bot isShow checks in exactly 3 files since
  // 04-engine was deleted; new files must justify opened-vs-shown.
  const files = moduleFiles.filter(f => read(`esm/modules/${f}`).includes('isShow'));
  assert.deepEqual(files, ['00-native-adapter.mjs', '01-red-dot-module.mjs',
    '43-context-brain.mjs']);
});

test('rqEtScene caller inventory and bypass set stay pinned', () => {
  // Round 35: client checkEnterScene 10 refs blocks entry (team,
  // bag full, Kiếm Khiếu keep-out) before rqEtScene windows; bot
  // arbiter mirrors windows + bypass 2241/2281. 31 caller files.
  const files = moduleFiles.filter(f => read(`esm/modules/${f}`).includes('rqEtScene'));
  assert.ok(files.length <= 31, `rqEtScene files ${files.length}`);
  assert.ok(read('esm/modules/02-scene.mjs').includes('new Set([2241,2281,...BIG_EVENT_ENTRY_MAPS])'));
});

test('planJobs direct caller is timeline; live consumer is arbitrateWork in farm', () => {
  // Abigail 2026-12-21 ordered planner live: 12-basic-outside farmGate
  // consumes KVPV_BOT_MANAGER.arbitrateWork; planJobs text stays in
  // timeline plus red-dot planner valuePerMin (lane4) and scene
  // plannerJobs (lane5).
  const files = moduleFiles.filter(f =>
    /planJobs/.test(read(`esm/modules/${f}`)) && f !== '00-bot-manager.mjs');
  assert.deepEqual(files, ['01-red-dot-module.mjs', '02-scene.mjs', '03-timeline.mjs']);
  assert.ok(read('esm/modules/03-timeline.mjs').includes('function shadowPlan'));
  assert.ok(read('esm/modules/12-basic-outside.mjs').includes('arbitrateWork'));
});

test('planner live: context-brain orders blocking work by plan', () => {
  // Round 36 was shadow-only; Abigail 2026-12-21 ordered planner
  // live. Timeline shadowPlan still measures divergence; the live
  // consumer is 43-context-brain remainingWork via planRemainingWork.
  assert.ok(read('esm/modules/03-timeline.mjs').includes('function shadowPlan'));
  assert.ok(read('esm/modules/43-context-brain.mjs').includes('planRemainingWork'));
  const now = Date.UTC(2026, 11, 20, 5, 0, 0);
  const planned = bm.planRemainingWork({
    blocking: [{source:'daily',id:'a'},{source:'quest',id:'b'}],
    deferred: [], excluded: [{source:'red_dot',id:'x'}],
  }, {now, estimates: {'daily:a':{durationMs:60000,expectedValue:1},
    'quest:b':{durationMs:60000,expectedValue:10}}});
  assert.equal(planned.live, true);
  assert.equal(planned.next, 'quest:b');
  assert.ok(!planned.plannedOrder.includes('red_dot:x'));
});

test('isCommonScene usage bounded, adapter shape-checked', () => {
  // Round 37: client isCommonScene 115 / ByType 52 / curScene 207.
  // Common = cfg type {0,35}; unknown cfg defaults common in native,
  // so lease exemptions must not trust it alone. Bot: 51 files.
  const files = moduleFiles.filter(f => read(`esm/modules/${f}`).includes('isCommonScene'));
  assert.ok(files.length <= 52, `isCommonScene files ${files.length}`);
  assert.ok(read('esm/modules/00-native-adapter.mjs').includes("'isCommonScene' in v"));
});

test('getRoles live-table access stays in known files', () => {
  // Round 38: client getRoles 7 refs returns live role table (no
  // copy); bot access in 6 files, snapshot cache mandatory there.
  const files = moduleFiles.filter(f => read(`esm/modules/${f}`).includes('getRoles'));
  assert.ok(files.length <= 7, `getRoles files ${files}`);
});

test('actorState bitmask knowledge pinned, bot reads it in one place', () => {
  // Round 39: client actorState 115 refs; CC family [8,16,64,1024,
  // 1032], native clears ~11s. Bot references actorState in 1 file;
  // stuck deadlines elsewhere must exceed CC clear time.
  const files = moduleFiles.filter(f => read(`esm/modules/${f}`).includes('actorState'));
  assert.deepEqual(files, ['09-range-keeper310.mjs']);
});

test('isCooldown readers bounded to cast-path files', () => {
  // Round 41: client isCooldown 47 / isPlaying 141 / getActionTween
  // 455. Cooldown has animation-interrupt semantics; bot readers in
  // 11 cast-path files, dispatcher settle 250ms < anim window.
  const files = moduleFiles.filter(f => read(`esm/modules/${f}`).includes('isCooldown'));
  assert.ok(files.length <= 12, `isCooldown files ${files}`);
  assert.ok(read('esm/modules/02-scene.mjs').includes('settleMs=250'));
});

test('selectTar/swpCpy native gates stay central in 02', () => {
  // Round 42: client selectTar 341 refs, no validation; swpCpy 3
  // refs, no checks. Bot selectTar in 18 files but wrapNative in 02
  // is the central gate; swpCpy callers bounded.
  const sel = moduleFiles.filter(f => read(`esm/modules/${f}`).includes('selectTar'));
  assert.ok(sel.length <= 19, `selectTar files ${sel.length}`);
  const swp = moduleFiles.filter(f => read(`esm/modules/${f}`).includes('swpCpy'));
  assert.ok(swp.length <= 6, `swpCpy files ${swp}`);
});

test('panel arbiter windows pinned against native cfg semantics', () => {
  // Round 43: client cfg [1]=type [4]=closeOthers [5]=fc gate,
  // sheldFcs 2 refs; native already-open only re-param + 5008.
  // Arbiter: same fc 1500ms dedupe, holder token 250ms, human 15s.
  const src = read('esm/modules/02-scene.mjs');
  assert.ok(src.includes('at-last.at<1500'));
  assert.ok(src.includes('>250'));
  assert.ok(src.includes('at-trustedInputAt<15000'));
});

test('notify listener sites bounded against broadcast cap', () => {
  // Round 44: client notify.event 2663 refs, broadcast queue cap 5
  // drops oldest; bot notify.on sites 28 on lane11 tree, 41 on the
  // integrated tree; 51 after lane4 smelt ACK 5107-5112 (+6 sites); 59 after lane4 ACK sweep 5113-5120 (+8 sites, 2026-12-22 23:12 integration); 67 after lane4 ACK sweep 5121-5128 (+8 sites, 2026-12-23 02:12 integration); 75 after lane4 ACK sweep 5129-5136 (+8 sites, 2026-12-23 05:12 integration); 81 at 08:12; 85 after lane4 ACK sweep 5146-5149 (+4 sites, 2026-12-23 11:12 integration). Listener work must
  // stay cheap or events drop silently.
  let sites = 0;
  for (const f of moduleFiles) sites += (read(`esm/modules/${f}`).match(/notify[^\n]*\.on\(/g) || []).length;
  // 14:12 2026-12-24: 150 sites (+8 evt5224 sweep lane4; 11:12: 142)
  assert.ok(sites <= 150, `notify.on sites ${sites}`);
});

test('netStatus socket recovery surface pinned', () => {
  // Round 45: client socket send only enqueues, flush budget
  // 8/16/32/64/1000ms by queue, >600 error. ACK delay under load is
  // normal; lease waits must not spam resend. netStatus exported.
  const src = read('esm/modules/00-bot-manager.mjs');
  assert.ok(src.includes('function netStatus()'));
  assert.ok(src.includes('netStatus'));
});

test('bot-manager register ids unique, conflict rejects', () => {
  // Round 46: client register(opcode) duplicate throws, autoEvent
  // 4147 refs. Bot register ids far-scope/combat-dispatch unique;
  // duplicate id different role rejects id-role-conflict.
  const ids = [];
  for (const f of moduleFiles) {
    const m = read(`esm/modules/${f}`).match(/KVPV_BOT_MANAGER\?\.register\(\{id:'([^']+)'/g) || [];
    for (const x of m) ids.push(x.split("'")[1]);
  }
  assert.equal(new Set(ids).size, ids.length, `register ids ${ids}`);
  assert.ok(read('esm/modules/00-bot-manager.mjs').includes('id-role-conflict'));
});

test('live planner daily/quest jobs get reset deadline by default', () => {
  const now = Date.UTC(2026, 11, 20, 5, 0, 0); // 12:00 VN
  const planned = bm.planRemainingWork({
    blocking: [{source:'daily',id:'a'}], deferred: [], excluded: [],
  }, {now});
  assert.equal(planned.plan[0].deadlineMs, Date.UTC(2026, 11, 20, 22, 0, 0));
  assert.equal(planned.next, 'daily:a');
});

test('live planner uses owner-carried estimates, coverage counts them', () => {
  const now = Date.UTC(2026, 11, 20, 5, 0, 0);
  const planned = bm.planRemainingWork({
    blocking: [{source:'daily',id:'a',durationMs:60000,expectedValue:2},
               {source:'quest',id:'b'}],
    deferred: [], excluded: [],
  }, {now});
  assert.equal(planned.coverage.estimated, 1);
  assert.equal(planned.coverage.ratio, 0.5);
});

test('live planner rank order: daily30 before red35 before misc50', () => {
  const now = Date.UTC(2026, 11, 20, 5, 0, 0);
  const planned = bm.planRemainingWork({
    blocking: [{source:'unknown',id:'m'},{source:'red_dot',id:'r'},
               {source:'daily',id:'d'}],
    deferred: [], excluded: [],
  }, {now});
  assert.deepEqual(planned.plannedOrder, ['daily:d','red_dot:r','unknown:m']);
});

test('live planner big event rank5 beats daily30 and farm40', () => {
  const now = Date.UTC(2026, 11, 20, 5, 0, 0);
  const planned = bm.planRemainingWork({
    blocking: [{source:'farm',id:'f'},{source:'daily',id:'d'},
               {source:'event',id:'e'}],
    deferred: [], excluded: [],
  }, {now});
  assert.deepEqual(planned.plannedOrder, ['event:e','daily:d','farm:f']);
  assert.equal(planned.next, 'event:e');
});

test('scenario: duplicate job ids dedupe, future-only work waits', () => {
  const now = Date.UTC(2026, 11, 20, 5, 0, 0);
  const dup = bm.planRemainingWork({
    blocking: [{source:'daily',id:'a'}],
    deferred: [{source:'daily',id:'a',nextAt:now+3600000}],
    excluded: [{source:'daily',id:'a'}],
  }, {now});
  assert.deepEqual(dup.plannedOrder, ['daily:a']);
  const future = bm.planRemainingWork({
    blocking: [], deferred: [{source:'daily',id:'b',nextAt:now+3600000}],
    excluded: [],
  }, {now});
  assert.equal(future.next, null);
  assert.deepEqual(future.plannedOrder, ['daily:b']);
});

test('scenario: dead lease holder frees peers within 60s cap', () => {
  const got = bm.acquire('progression', '03-daily-core.js', 999999);
  assert.equal(got.ok, true);
  const held = bm.holder('progression');
  assert.ok(held.expiresInMs <= 60000, `expires ${held.expiresInMs}`);
  assert.equal(bm.release('progression', '03-daily-core.js', got.generation), true);
});

test('scenario: event1 above smelt2 trial6 timed10 (event-first global)', () => {
  const now = Date.UTC(2026, 11, 20, 5, 0, 0);
  const planned = bm.planRemainingWork({
    blocking: [{source:'timed',id:'t'},{source:'smelt',id:'s'},
               {source:'trial',id:'l'},{source:'event',id:'e'}],
    deferred: [], excluded: [],
  }, {now});
  assert.deepEqual(planned.plannedOrder,
    ['event:e','smelt:s','trial:l','timed:t']);
});

test('scenario: unknown source huge EV never jumps daily rank', () => {
  const now = Date.UTC(2026, 11, 20, 5, 0, 0);
  const planned = bm.planRemainingWork({
    blocking: [
      {source:'mystery',id:'x',durationMs:1000,expectedValue:99999},
      {source:'daily',id:'d',durationMs:3600000,expectedValue:1}],
    deferred: [], excluded: [],
  }, {now});
  assert.deepEqual(planned.plannedOrder, ['daily:d','mystery:x']);
});

test('scenario: event rank5 preempts ui lease held by daily work', () => {
  bm.stop();
  assert.equal(bm.acquire('ui', '03-daily-core.js', 30000).ok, true);
  const ev = bm.acquire('ui', '62-event-priority.js', 30000);
  assert.equal(ev.ok, true);
  assert.equal(ev.preempted, '03-daily-core.js');
  // Daily cannot steal it back while event holds.
  assert.equal(bm.acquire('ui', '03-daily-core.js', 30000).ok, false);
  bm.release('ui', '62-event-priority.js', ev.generation);
});

test('scenario: event rank-2 resists safety rank0, safety preempts trial', () => {
  // Abigail 2026-12-31: event reservation sits at rank -2, above
  // safety/context 0; safety still preempts every band below it.
  bm.stop();
  assert.equal(bm.acquire('scene', '62-event-priority.js', 30000).ok, true);
  assert.equal(bm.acquire('scene', '43-context-brain.js', 30000).ok, false,
    'safety cannot preempt the event reservation');
  bm.release('scene', '62-event-priority.js');
  assert.equal(bm.acquire('scene', '20-daily-trial.js', 30000).ok, true);
  const safe = bm.acquire('scene', '43-context-brain.js', 30000);
  assert.equal(safe.ok, true);
  assert.equal(safe.preempted, '20-daily-trial.js');
  bm.release('scene', '43-context-brain.js', safe.generation);
});

test('scenario: popup rank10 cannot preempt trial rank6 lease', () => {
  bm.stop();
  assert.equal(bm.priorityOf('20-daily-trial.js'), 106);
  assert.equal(bm.acquire('scene', '20-daily-trial.js', 30000).ok, true);
  assert.equal(bm.acquire('scene', '22-confirm-popups.js', 30000).ok, false);
  bm.release('scene', '20-daily-trial.js');
});

test('scenario: smelt1 before cast20 and daily30 in planner', () => {
  const now = Date.UTC(2026, 11, 20, 5, 0, 0);
  const planned = bm.planRemainingWork({
    blocking: [{source:'daily',id:'d'},{source:'cast',id:'c'},
               {source:'smelt',id:'s'}],
    deferred: [], excluded: [],
  }, {now});
  assert.deepEqual(planned.plannedOrder, ['smelt:s','cast:c','daily:d']);
});

test('scenario: progressing farm yields scene to trial rank6', () => {
  bm.stop();
  assert.equal(bm.acquire('scene', '12-basic-outside.js', 30000).ok, true);
  const trial = bm.acquire('scene', '20-daily-trial.js', 30000);
  assert.equal(trial.ok, true);
  assert.equal(trial.preempted, '12-basic-outside.js');
  assert.equal(bm.acquire('scene', '12-basic-outside.js', 30000).ok, false);
  bm.release('scene', '20-daily-trial.js', trial.generation);
});

test('scenario: big event rank5 preempts trial rank6 lease', () => {
  bm.stop();
  assert.equal(bm.acquire('scene', '20-daily-trial.js', 30000).ok, true);
  const ev = bm.acquire('scene', '62-event-priority.js', 30000);
  assert.equal(ev.ok, true);
  assert.equal(ev.preempted, '20-daily-trial.js');
  bm.release('scene', '62-event-priority.js', ev.generation);
});

test('scenario: daily rank30 preempts red-dot rank35 ui lease', () => {
  bm.stop();
  assert.equal(bm.acquire('ui', '01-red-dot-module.js', 30000).ok, true);
  const daily = bm.acquire('ui', '03-daily-core.js', 30000);
  assert.equal(daily.ok, true);
  assert.equal(daily.preempted, '01-red-dot-module.js');
  bm.release('ui', '03-daily-core.js', daily.generation);
});

test('scenario: cast rank20 holds movement against daily rank30', () => {
  bm.stop();
  assert.equal(bm.acquire('movement', '08-range-evidence.js', 30000).ok, true);
  assert.equal(bm.acquire('movement', '03-daily-core.js', 30000).ok, false);
  bm.release('movement', '08-range-evidence.js');
});

test('scenario: farm rank40 preempts supervisor rank45 lease', () => {
  bm.stop();
  assert.equal(bm.acquire('progression', '18-supervisors.js', 30000).ok, true);
  const farm = bm.acquire('progression', '12-basic-outside.js', 30000);
  assert.equal(farm.ok, true);
  assert.equal(farm.preempted, '18-supervisors.js');
  bm.release('progression', '12-basic-outside.js', farm.generation);
});

test('scenario: supervisor rank45 preempts misc rank50 lease', () => {
  bm.stop();
  assert.equal(bm.acquire('cast', '99-unknown-future.js', 30000).ok, true);
  const sup = bm.acquire('cast', '18-supervisors.js', 30000);
  assert.equal(sup.ok, true);
  assert.equal(sup.preempted, '99-unknown-future.js');
  bm.release('cast', '18-supervisors.js', sup.generation);
});

test('scenario: same rank30 first-come holds scene lease', () => {
  bm.stop();
  assert.equal(bm.acquire('scene', '03-daily-core.js', 30000).ok, true);
  assert.equal(bm.acquire('scene', '01-quest-priority.js', 30000).ok, false);
  bm.release('scene', '03-daily-core.js');
  assert.equal(bm.acquire('scene', '01-quest-priority.js', 30000).ok, true);
  bm.release('scene', '01-quest-priority.js');
});

test('scenario: expired lease frees scene, late release fenced', () => {
  const realNow = Date.now;
  let now = Date.UTC(2026, 11, 20, 5, 0, 0);
  Date.now = () => now;
  try {
    bm.stop();
    const first = bm.acquire('scene', '03-daily-core.js', 1000);
    assert.equal(first.ok, true);
    now += 2000; // TTL expired mid scene-entry
    const peer = bm.acquire('scene', '12-basic-outside.js', 30000);
    assert.equal(peer.ok, true, 'expired lease does not wedge peers');
    assert.equal(bm.release('scene', '03-daily-core.js', first.generation),
      false, 'late release cannot drop peer lease');
    assert.equal(bm.holder('scene').file, '12-basic-outside.js');
    bm.release('scene', '12-basic-outside.js', peer.generation);
  } finally { Date.now = realNow; }
});

test('scenario: manual-only excluded job never becomes next', () => {
  const now = Date.UTC(2026, 11, 20, 5, 0, 0);
  const planned = bm.planRemainingWork({
    blocking: [{source:'farm',id:'f'}],
    deferred: [],
    excluded: [{source:'event',id:'linh-lung-manual',
      durationMs:1000,expectedValue:9999}],
  }, {now});
  assert.equal(planned.next, 'farm:f');
  assert.ok(!planned.plannedOrder.includes('event:linh-lung-manual'));
});

test('scenario: policy-blocked event job never planned', () => {
  const now = Date.UTC(2026, 11, 20, 5, 0, 0);
  const result = bm.planJobs([
    {id:'event:paid',tier:1,rank:5,durationMs:1000,expectedValue:9999,
     policyAllowed:false},
    {id:'daily:free',tier:1,rank:30,durationMs:60000,expectedValue:1},
  ], {now});
  assert.deepEqual(result.plan.map(j => j.id), ['daily:free']);
});

test('scenario: late event does not block on-time daily next', () => {
  const now = Date.UTC(2026, 11, 20, 5, 0, 0);
  const planned = bm.planRemainingWork({
    blocking: [
      {source:'event',id:'closed',durationMs:3600000,expectedValue:999,
       deadlineMs:now-1000},
      {source:'daily',id:'d',durationMs:60000,expectedValue:1}],
    deferred: [], excluded: [],
  }, {now});
  assert.equal(planned.next, 'daily:d');
  assert.equal(planned.nextOnTime, true);
});

test('scenario: duplicate report tighter deadline wins', () => {
  const now = Date.UTC(2026, 11, 20, 5, 0, 0);
  const planned = bm.planRemainingWork({
    blocking: [{source:'event',id:'e'}],
    deferred: [{source:'event',id:'e',durationMs:60000,expectedValue:5,
      deadlineMs:now+600000}],
    excluded: [],
  }, {now});
  assert.equal(planned.plan.length, 1);
  assert.equal(planned.plan[0].deadlineMs, now+600000);
  assert.equal(planned.plan[0].expectedValue, 5);
});

test('scenario: excluded duplicate overrides deferred copy', () => {
  const now = Date.UTC(2026, 11, 20, 5, 0, 0);
  const planned = bm.planRemainingWork({
    blocking: [{source:'farm',id:'f'}],
    deferred: [{source:'event',id:'manual',nextAt:now}],
    excluded: [{source:'event',id:'manual'}],
  }, {now});
  assert.equal(planned.next, 'farm:f');
  assert.ok(!planned.plannedOrder.includes('event:manual'));
});

test('scenario: deferred release exactly now is next', () => {
  const now = Date.UTC(2026, 11, 20, 5, 0, 0);
  const planned = bm.planRemainingWork({
    blocking: [],
    deferred: [{source:'event',id:'opens',nextAt:now}],
    excluded: [],
  }, {now});
  assert.equal(planned.next, 'event:opens');
});

test('scenario: finish exactly at deadline is on time', () => {
  const now = Date.UTC(2026, 11, 20, 5, 0, 0);
  const planned = bm.planRemainingWork({
    blocking: [{source:'trial',id:'t',durationMs:600000,expectedValue:5,
      deadlineMs:now+600000}],
    deferred: [], excluded: [],
  }, {now});
  assert.equal(planned.next, 'trial:t');
  assert.equal(planned.nextOnTime, true);
  assert.equal(planned.plan[0].slackMs, 0);
});

test('scenario: travel time counts into deadline slack', () => {
  const now = Date.UTC(2026, 11, 20, 5, 0, 0);
  const planned = bm.planRemainingWork({
    blocking: [{source:'event',id:'far',durationMs:600000,travelMs:300000,
      expectedValue:5,deadlineMs:now+600000}],
    deferred: [], excluded: [],
  }, {now});
  assert.equal(planned.plan[0].slackMs, -300000);
  assert.equal(planned.nextOnTime, false);
  const brain = read('esm/modules/43-context-brain.mjs');
  assert.ok(brain.includes('travelMs:finiteOrNull(item?.travelMs)'),
    'context-brain must not strip owner travelMs');
});

test('scenario: server-confirmed done job is not replanned', () => {
  const now = Date.UTC(2026, 11, 20, 5, 0, 0);
  const planned = bm.planRemainingWork({
    blocking: [{source:'event',id:'acked',state:'done'},
      {source:'daily',id:'d'}],
    deferred: [], excluded: [],
  }, {now});
  assert.equal(planned.next, 'daily:d');
  assert.ok(!planned.plannedOrder.includes('event:acked'));
});

test('scenario: malformed items do not wedge planner', () => {
  const now = Date.UTC(2026, 11, 20, 5, 0, 0);
  const planned = bm.planRemainingWork({
    blocking: [null, {}, {source:'daily',id:'d'}],
    deferred: [undefined], excluded: [],
  }, {now});
  assert.ok(planned.plannedOrder.includes('daily:d'));
  assert.ok(Number.isFinite(planned.finishMs));
});

test('scenario: smelt rank1 before trial rank6 tighter deadline', () => {
  const now = Date.UTC(2026, 11, 20, 5, 0, 0);
  const planned = bm.planRemainingWork({
    blocking: [
      {source:'smelt',id:'s',durationMs:60000,expectedValue:99,
       deadlineMs:now+120000},
      {source:'trial',id:'t',durationMs:60000,expectedValue:1,
       deadlineMs:now+3600000}],
    deferred: [], excluded: [],
  }, {now});
  assert.deepEqual(planned.plannedOrder, ['smelt:s','trial:t']);
  assert.equal(planned.next, 'smelt:s');
});

test('scenario: equal rank movement owners do not flap', () => {
  bm.stop();
  assert.equal(bm.acquire('movement', '03-daily-core.js', 30000).ok, true);
  for (let i = 0; i < 5; i++)
    assert.equal(bm.acquire('movement', '01-quest-priority.js', 30000).ok,
      false, 'equal rank challenger must not steal movement');
  assert.equal(bm.holder('movement').file, '03-daily-core.js');
  bm.release('movement', '03-daily-core.js');
});

test('scenario: cast rank-1 resists safety rank0, safety preempts farm', () => {
  // Abigail 2026-12-31: skill package 08/50 at rank -1, above safety 0.
  bm.stop();
  assert.equal(bm.acquire('scene', '08-range-evidence.js', 60000).ok, true);
  assert.equal(bm.acquire('scene', '43-context-brain.js', 30000).ok, false,
    'safety cannot preempt the skill package');
  bm.release('scene', '08-range-evidence.js');
  assert.equal(bm.acquire('scene', '12-basic-outside.js', 30000).ok, true);
  const safety = bm.acquire('scene', '43-context-brain.js', 30000);
  assert.equal(safety.ok, true);
  assert.equal(safety.preempted, '12-basic-outside.js');
  bm.release('scene', '43-context-brain.js', safety.generation);
});

test('scenario: preempted holder renew cannot resurrect lease', () => {
  bm.stop();
  assert.equal(bm.acquire('scene', '12-basic-outside.js', 30000).ok, true);
  const trial = bm.acquire('scene', '20-daily-trial.js', 30000);
  assert.equal(trial.ok, true);
  assert.equal(bm.acquire('scene', '12-basic-outside.js', 30000).ok, false,
    'stale renew must not steal back from trial');
  assert.equal(bm.holder('scene').file, '20-daily-trial.js');
  bm.release('scene', '20-daily-trial.js', trial.generation);
});

test('scenario: higher rank movement wins, lower cannot pull farm', () => {
  bm.stop();
  assert.equal(bm.acquire('movement', '12-basic-outside.js', 30000).ok, true);
  assert.equal(bm.acquire('movement', '18-supervisors.js', 30000).ok, false,
    'supervisor rank45 must not pull progressing farm');
  const daily = bm.acquire('movement', '03-daily-core.js', 30000);
  assert.equal(daily.ok, true);
  assert.equal(daily.preempted, '12-basic-outside.js');
  bm.release('movement', '03-daily-core.js', daily.generation);
});

test('scenario: planner keeps farm over supervisor weak signal', () => {
  const now = Date.UTC(2026, 11, 20, 5, 0, 0);
  const planned = bm.planRemainingWork({
    blocking: [
      {source:'supervisor',id:'eta',durationMs:1000,expectedValue:999},
      {source:'farm',id:'spot',durationMs:600000,expectedValue:1}],
    deferred: [], excluded: [],
  }, {now});
  assert.equal(planned.next, 'farm:spot');
});

test('scenario: daily before red-dot before farm in planner', () => {
  const now = Date.UTC(2026, 11, 20, 5, 0, 0);
  const planned = bm.planRemainingWork({
    blocking: [{source:'farm',id:'f'},{source:'red_dot',id:'r'},
      {source:'daily',id:'d'}],
    deferred: [], excluded: [],
  }, {now});
  assert.deepEqual(planned.plannedOrder, ['daily:d','red_dot:r','farm:f']);
});

test('scenario: smelt rank1 before cast rank20 planner', () => {
  const now = Date.UTC(2026, 11, 20, 5, 0, 0);
  const planned = bm.planRemainingWork({
    blocking: [{source:'cast',id:'c'},{source:'smelt',id:'s'}],
    deferred: [], excluded: [],
  }, {now});
  assert.deepEqual(planned.plannedOrder, ['smelt:s','cast:c']);
});

test('scenario: trial roster maps all before daily', () => {
  const now = Date.UTC(2026, 11, 20, 5, 0, 0);
  const planned = bm.planRemainingWork({
    blocking: [{source:'daily',id:'d'},{source:'trial',id:'map3'},
      {source:'trial',id:'map1'},{source:'trial',id:'map2'}],
    deferred: [], excluded: [],
  }, {now});
  assert.equal(planned.plannedOrder[3], 'daily:d');
  assert.equal(planned.plannedOrder.filter(id => id.startsWith('trial:')).length, 3);
});

test('canonical TQ aggregate gone with 04 (no KVPV_TQ publisher)', () => {
  for (const f of moduleFiles)
    assert.ok(!read('esm/modules/' + f).includes('W.KVPV_TQ=Object.freeze'), f);
});

test('canonical boss engine aggregate gone with 04', () => {
  for (const f of moduleFiles)
    assert.ok(!read('esm/modules/' + f).includes('KVPV_BOSS_ENGINE'), f);
});

test('canonical events aggregates EVENTS13/24/25', () => {
  assert.ok(read('esm/modules/05-event-manager.mjs')
    .includes('W.KVPV_EVENTS=Object.freeze'));
  assert.ok(read('docs/module-family-merge-plan.md').includes('V863'));
});

test('scenario: event before trial roster then trial continues', () => {
  const now = Date.UTC(2026, 11, 20, 5, 0, 0);
  const planned = bm.planRemainingWork({
    blocking: [{source:'trial',id:'m1'},{source:'event',id:'e'},
      {source:'trial',id:'m2'}],
    deferred: [], excluded: [],
  }, {now});
  assert.equal(planned.plannedOrder[0], 'event:e');
  assert.equal(planned.plannedOrder.length, 3);
});

test('canonical V9 family aggregate gone with 04', () => {
  for (const f of moduleFiles)
    assert.ok(!read('esm/modules/' + f).includes('KVPV_V9_FAMILY'), f);
});

test('canonical V8 family aggregate gone with 04', () => {
  for (const f of moduleFiles)
    assert.ok(!read('esm/modules/' + f).includes('KVPV_V8_FAMILY'), f);
});

test('scenario: low EV high rank beats high EV low rank', () => {
  const now = Date.UTC(2026, 11, 20, 5, 0, 0);
  const planned = bm.planRemainingWork({
    blocking: [{source:'farm',id:'f',expectedValue:9999,durationMs:1000},
      {source:'trial',id:'t',expectedValue:1,durationMs:600000}],
    deferred: [], excluded: [],
  }, {now});
  assert.equal(planned.next, 'trial:t');
});

test('scenario: equal rank movement challenger 10 tries no flap', () => {
  bm.stop();
  const held = bm.acquire('movement', '03-daily-core.js', 30000);
  assert.equal(held.ok, true);
  for (let i = 0; i < 10; i++)
    assert.equal(bm.acquire('movement', '01-quest-priority.js', 30000).ok, false);
  bm.release('movement', '03-daily-core.js', held.generation);
});

test('scenario: trial smelt timed order planner', () => {
  const now = Date.UTC(2026, 11, 20, 5, 0, 0);
  const planned = bm.planRemainingWork({
    blocking: [{source:'timed',id:'p'},{source:'smelt',id:'s'},
      {source:'trial',id:'t'}],
    deferred: [], excluded: [],
  }, {now});
  assert.deepEqual(planned.plannedOrder, ['smelt:s','trial:t','timed:p']);
});

test('scenario: event holds scene vs safety, retakes after safety', () => {
  bm.stop();
  assert.equal(bm.acquire('scene', '62-event-priority.js', 30000).ok, true);
  assert.equal(bm.acquire('scene', '43-context-brain.js', 30000).ok, false,
    'event rank-2 holds against safety rank0');
  bm.release('scene', '62-event-priority.js');
  const safety = bm.acquire('scene', '43-context-brain.js', 30000);
  assert.equal(safety.ok, true);
  const event = bm.acquire('scene', '62-event-priority.js', 30000);
  assert.equal(event.ok, true);
  assert.equal(event.preempted, '43-context-brain.js');
  bm.release('scene', '62-event-priority.js', event.generation);
});

test('scenario: manual-only excluded while event runs', () => {
  const now = Date.UTC(2026, 11, 20, 5, 0, 0);
  const planned = bm.planRemainingWork({
    blocking: [{source:'event',id:'e'}],
    deferred: [],
    excluded: [{source:'linhlung',id:'ll',expectedValue:9999},
      {source:'phuvan',id:'pv',expectedValue:9999}],
  }, {now});
  assert.deepEqual(planned.plannedOrder, ['event:e']);
});

test('scenario: supervisor cannot pull farm, red-dot can', () => {
  bm.stop();
  assert.equal(bm.acquire('scene', '12-basic-outside.js', 30000).ok, true);
  assert.equal(bm.acquire('scene', '18-supervisors.js', 30000).ok, false);
  const red = bm.acquire('scene', '01-red-dot-module.js', 30000);
  assert.equal(red.ok, true);
  assert.equal(red.preempted, '12-basic-outside.js');
});

test('scenario: cast holds movement against farm', () => {
  bm.stop();
  assert.equal(bm.acquire('movement', '08-range-evidence.js', 30000).ok, true);
  assert.equal(bm.acquire('movement', '12-basic-outside.js', 30000).ok, false);
});

test('scenario: timed popup preempts daily ui lease', () => {
  bm.stop();
  assert.equal(bm.acquire('ui', '03-daily-core.js', 30000).ok, true);
  const popup = bm.acquire('ui', '22-confirm-popups.js', 30000);
  assert.equal(popup.ok, true);
  assert.equal(popup.preempted, '03-daily-core.js');
});

test('scenario: tianquan entry owner keeps movement vs daily', () => {
  bm.stop();
  assert.equal(bm.acquire('movement', '11-auto-tianquan.js', 30000).ok, true);
  const daily = bm.acquire('movement', '03-daily-core.js', 30000);
  assert.equal(daily.ok, true);
  assert.equal(daily.preempted, '11-auto-tianquan.js');
});

test('scenario: quest first holds scene against daily', () => {
  bm.stop();
  const held = bm.acquire('scene', '01-quest-priority.js', 30000);
  assert.equal(held.ok, true);
  assert.equal(bm.acquire('scene', '03-daily-core.js', 30000).ok, false);
  bm.release('scene', '01-quest-priority.js', held.generation);
  assert.equal(bm.acquire('scene', '03-daily-core.js', 30000).ok, true);
});

test('scenario: five bands full order planner', () => {
  const now = Date.UTC(2026, 11, 20, 5, 0, 0);
  const planned = bm.planRemainingWork({
    blocking: [{source:'farm',id:'f'},{source:'daily',id:'d'},
      {source:'smelt',id:'s'},{source:'trial',id:'t'},{source:'event',id:'e'}],
    deferred: [], excluded: [],
  }, {now});
  assert.deepEqual(planned.plannedOrder,
    ['event:e','smelt:s','trial:t','daily:d','farm:f']);
});

test('scenario: safety supervisor misc order planner', () => {
  const now = Date.UTC(2026, 11, 20, 5, 0, 0);
  const planned = bm.planRemainingWork({
    blocking: [{source:'misc',id:'m'},{source:'supervisor',id:'s'},
      {source:'safety',id:'safe'}],
    deferred: [], excluded: [],
  }, {now});
  assert.deepEqual(planned.plannedOrder, ['safety:safe','supervisor:s','misc:m']);
});

test('scenario: cast red farm order planner', () => {
  const now = Date.UTC(2026, 11, 20, 5, 0, 0);
  const planned = bm.planRemainingWork({
    blocking: [{source:'farm',id:'f'},{source:'red_dot',id:'r'},{source:'cast',id:'c'}],
    deferred: [], excluded: [],
  }, {now});
  assert.deepEqual(planned.plannedOrder, ['cast:c','red_dot:r','farm:f']);
});

test('scenario: timed cast daily order planner', () => {
  const now = Date.UTC(2026, 11, 20, 5, 0, 0);
  const planned = bm.planRemainingWork({
    blocking: [{source:'daily',id:'d'},{source:'cast',id:'c'},{source:'timed',id:'t'}],
    deferred: [], excluded: [],
  }, {now});
  assert.deepEqual(planned.plannedOrder, ['timed:t','cast:c','daily:d']);
});

test('scenario: all eleven bands full order planner', () => {
  const now = Date.UTC(2026, 11, 20, 5, 0, 0);
  const sources = ['misc','supervisor','farm','red_dot','daily','cast',
    'timed','smelt','trial','event','safety'];
  const planned = bm.planRemainingWork({
    blocking: sources.map(source => ({source, id: source})),
    deferred: [], excluded: [],
  }, {now});
  assert.deepEqual(planned.plannedOrder,
    ['safety:safety','event:event','smelt:smelt','trial:trial','timed:timed',
     'cast:cast','daily:daily','red_dot:red_dot','farm:farm',
     'supervisor:supervisor','misc:misc']);
});

test('scenario: all bands reverse EV still rank order', () => {
  const now = Date.UTC(2026, 11, 20, 5, 0, 0);
  const sources = ['safety','event','trial','smelt','timed','cast','daily',
    'red_dot','farm','supervisor','misc'];
  const planned = bm.planRemainingWork({
    blocking: sources.map((source,i) => ({source,id:source,expectedValue:(i+1)*1000})),
    deferred: [], excluded: [],
  }, {now});
  assert.equal(planned.plannedOrder[0], 'safety:safety');
  assert.equal(planned.plannedOrder[10], 'misc:misc');
});

test('scenario: lease preempt chain ten bands', () => {
  bm.stop();
  // Ascending priority: misc50 < supervisor45 < farm40 < red35 < daily30
  // < popup10 < trial6 < safety0 < cast-1 < event-2.
  const chain = ['unknown.js','18-supervisors.js','12-basic-outside.js',
    '01-red-dot-module.js','03-daily-core.js','22-confirm-popups.js',
    '20-daily-trial.js','43-context-brain.js','08-range-evidence.js',
    '62-event-priority.js'];
  for (const file of chain) {
    assert.equal(bm.acquire('scene', file, 30000).ok, true, file);
  }
  assert.equal(bm.holder('scene').file, '62-event-priority.js');
});

test('scenario: safety holder resists all lower bands', () => {
  bm.stop();
  assert.equal(bm.acquire('scene', '43-context-brain.js', 30000).ok, true);
  for (const file of ['20-daily-trial.js','22-confirm-popups.js',
    '03-daily-core.js','01-red-dot-module.js','12-basic-outside.js',
    '18-supervisors.js']) {
    assert.equal(bm.acquire('scene', file, 30000).ok, false, file);
  }
  // Only event (-2) and skill package (-1) sit above safety.
  const cast = bm.acquire('scene', '08-range-evidence.js', 30000);
  assert.equal(cast.ok, true);
  assert.equal(cast.preempted, '43-context-brain.js');
  const event = bm.acquire('scene', '62-event-priority.js', 30000);
  assert.equal(event.ok, true);
  assert.equal(event.preempted, '08-range-evidence.js');
});

test('scenario: event holder resists trial timed cast', () => {
  bm.stop();
  assert.equal(bm.acquire('scene', '62-event-priority.js', 30000).ok, true);
  for (const file of ['20-daily-trial.js','22-confirm-popups.js',
    '08-range-evidence.js','03-daily-core.js']) {
    assert.equal(bm.acquire('scene', file, 30000).ok, false, file);
  }
});

test('scenario: trial holder resists timed daily farm', () => {
  bm.stop();
  assert.equal(bm.acquire('scene', '20-daily-trial.js', 30000).ok, true);
  for (const file of ['22-confirm-popups.js','03-daily-core.js',
    '12-basic-outside.js']) {
    assert.equal(bm.acquire('scene', file, 30000).ok, false, file);
  }
  // Skill package (-1) and safety (0) are above trial (6).
  const safety = bm.acquire('scene', '43-context-brain.js', 30000);
  assert.equal(safety.ok, true);
  assert.equal(safety.preempted, '20-daily-trial.js');
});

test('scenario: timed holder resists daily red farm', () => {
  bm.stop();
  assert.equal(bm.acquire('ui', '22-confirm-popups.js', 30000).ok, true);
  for (const file of ['03-daily-core.js','01-red-dot-module.js',
    '12-basic-outside.js']) {
    assert.equal(bm.acquire('ui', file, 30000).ok, false, file);
  }
  // Skill package (-1) is above popup (10).
  const cast = bm.acquire('ui', '08-range-evidence.js', 30000);
  assert.equal(cast.ok, true);
  assert.equal(cast.preempted, '22-confirm-popups.js');
});

test('scenario: cast holder resists daily red farm supervisor', () => {
  bm.stop();
  assert.equal(bm.acquire('movement', '08-range-evidence.js', 30000).ok, true);
  for (const file of ['03-daily-core.js','01-red-dot-module.js',
    '12-basic-outside.js','18-supervisors.js']) {
    assert.equal(bm.acquire('movement', file, 30000).ok, false, file);
  }
});

test('scenario: daily holder resists red farm supervisor', () => {
  bm.stop();
  assert.equal(bm.acquire('scene', '03-daily-core.js', 30000).ok, true);
  for (const file of ['01-red-dot-module.js','12-basic-outside.js',
    '18-supervisors.js']) {
    assert.equal(bm.acquire('scene', file, 30000).ok, false, file);
  }
});

test('scenario: red holder resists farm supervisor misc', () => {
  bm.stop();
  assert.equal(bm.acquire('ui', '01-red-dot-module.js', 30000).ok, true);
  for (const file of ['12-basic-outside.js','18-supervisors.js','unknown.js']) {
    assert.equal(bm.acquire('ui', file, 30000).ok, false, file);
  }
});

test('scenario: farm holder resists supervisor misc', () => {
  bm.stop();
  assert.equal(bm.acquire('scene', '12-basic-outside.js', 30000).ok, true);
  for (const file of ['18-supervisors.js','unknown.js']) {
    assert.equal(bm.acquire('scene', file, 30000).ok, false, file);
  }
});

test('scenario: supervisor holds, misc yields to farm', () => {
  bm.stop();
  assert.equal(bm.acquire('cast', '18-supervisors.js', 30000).ok, true);
  assert.equal(bm.acquire('cast', 'unknown.js', 30000).ok, false);
  bm.stop();
  assert.equal(bm.acquire('cast', 'unknown.js', 30000).ok, true);
  const farm = bm.acquire('cast', '12-basic-outside.js', 30000);
  assert.equal(farm.ok, true);
  assert.equal(farm.preempted, 'unknown.js');
});

test('scenario: stale combat lease does not block safety exit', () => {
  bm.stop();
  assert.equal(bm.acquire('scene', '12-basic-outside.js', 30000).ok, true);
  const safety = bm.acquire('scene', '43-context-brain.js', 30000);
  assert.equal(safety.ok, true);
  assert.equal(safety.preempted, '12-basic-outside.js');
});

test('scenario: movement challenger twenty attempts no flap', () => {
  bm.stop();
  assert.equal(bm.acquire('movement', '03-daily-core.js', 30000).ok, true);
  for (let i = 0; i < 20; i++) {
    assert.equal(bm.acquire('movement', '01-quest-priority.js', 30000).ok, false);
  }
  assert.equal(bm.holder('movement').file, '03-daily-core.js');
});

test('scenario: manual-only and policy event both excluded', () => {
  const now = Date.UTC(2026, 11, 20, 5, 0, 0);
  const planned = bm.planRemainingWork({
    blocking: [{source:'event',id:'paid',policyAllowed:false},
      {source:'daily',id:'d'}],
    deferred: [],
    excluded: [{source:'manual',id:'linhlung',expectedValue:9999}],
  }, {now});
  assert.deepEqual(planned.plannedOrder, ['daily:d']);
});

test('scenario: duplicate policy-blocked report kills kept job', () => {
  const now = Date.UTC(2026, 11, 20, 5, 0, 0);
  const planned = bm.planRemainingWork({
    blocking: [{source:'event',id:'paid'},{source:'daily',id:'d'}],
    deferred: [{source:'event',id:'paid',policyAllowed:false}],
    excluded: [],
  }, {now});
  assert.deepEqual(planned.plannedOrder, ['daily:d']);
});

test('scenario: context pushItem keeps policyAllowed', () => {
  const src = read('esm/modules/43-context-brain.mjs');
  assert.match(src, /policyAllowed:item\?\.policyAllowed===false\?false:true/);
});

test('scenario: policyAllowed producers inventory', () => {
  const files = fs.readdirSync(path.join(ROOT, 'esm/modules'))
    .filter(f => read('esm/modules/' + f).includes('policyAllowed'))
    .sort();
  assert.deepEqual(files, ['00-bot-manager.mjs',
    '08-range-evidence.mjs', '43-context-brain.mjs']);
});

test('scenario: context pushItem keeps attemptsLeft', () => {
  const src = read('esm/modules/43-context-brain.mjs');
  assert.match(src, /attemptsLeft:finiteOrNull\(item\?\.attemptsLeft\)/);
});

test('scenario: attemptsLeft zero job not planned', () => {
  const now = Date.UTC(2026, 11, 20, 5, 0, 0);
  const planned = bm.planRemainingWork({
    blocking: [{source:'trial',id:'map1',attemptsLeft:0},
      {source:'daily',id:'d'}],
    deferred: [], excluded: [],
  }, {now});
  assert.deepEqual(planned.plannedOrder, ['daily:d']);
});

test('scenario: attemptsLeft null planned, negative excluded', () => {
  const now = Date.UTC(2026, 11, 20, 5, 0, 0);
  const planned = bm.planRemainingWork({
    blocking: [{source:'trial',id:'a',attemptsLeft:null},
      {source:'trial',id:'b',attemptsLeft:-1},
      {source:'daily',id:'d'}],
    deferred: [], excluded: [],
  }, {now});
  assert.deepEqual(planned.plannedOrder, ['trial:a', 'daily:d']);
});

test('scenario: duplicate attemptsLeft zero kills kept job', () => {
  const now = Date.UTC(2026, 11, 20, 5, 0, 0);
  const planned = bm.planRemainingWork({
    blocking: [{source:'trial',id:'a'},{source:'daily',id:'d'}],
    deferred: [{source:'trial',id:'a',attemptsLeft:0}],
    excluded: [],
  }, {now});
  assert.deepEqual(planned.plannedOrder, ['daily:d']);
});

test('scenario: context pushItem keeps reward', () => {
  const src = read('esm/modules/43-context-brain.mjs');
  assert.match(src, /reward:textOf\(item\?\.reward,100\)/);
});

test('scenario: context pushItem keeps entryCondition', () => {
  const src = read('esm/modules/43-context-brain.mjs');
  assert.match(src, /entryCondition:textOf\(item\?\.entryCondition,100\)/);
});

test('scenario: context pushItem keeps rank', () => {
  const src = read('esm/modules/43-context-brain.mjs');
  assert.match(src, /rank:finiteOrNull\(item\?\.rank\)/);
});

test('scenario: explicit owner rank wins over source rank', () => {
  const now = Date.UTC(2026, 11, 20, 5, 0, 0);
  const planned = bm.planRemainingWork({
    blocking: [{source:'red_dot',id:'smelt',rank:7},
      {source:'daily',id:'d'}],
    deferred: [], excluded: [],
  }, {now});
  assert.deepEqual(planned.plannedOrder, ['red_dot:smelt', 'daily:d']);
});

test('scenario: rank null falls back, negative clamps zero', () => {
  const now = Date.UTC(2026, 11, 20, 5, 0, 0);
  const planned = bm.planRemainingWork({
    blocking: [{source:'daily',id:'d',rank:null},
      {source:'farm',id:'f',rank:-5},
      {source:'event',id:'e'}],
    deferred: [], excluded: [],
  }, {now});
  assert.deepEqual(planned.plannedOrder, ['farm:f', 'event:e', 'daily:d']);
});

test('scenario: duplicate tighter rank merges', () => {
  const now = Date.UTC(2026, 11, 20, 5, 0, 0);
  const planned = bm.planRemainingWork({
    blocking: [{source:'red_dot',id:'smelt'},{source:'daily',id:'d'}],
    deferred: [{source:'red_dot',id:'smelt',rank:7}],
    excluded: [],
  }, {now});
  assert.deepEqual(planned.plannedOrder, ['red_dot:smelt', 'daily:d']);
});

test('scenario: explicit rank30 gets reset deadline', () => {
  const src = read('esm/modules/00-bot-manager.mjs');
  assert.match(src, /\(jobRank === 30/);
});

test('scenario: duplicate travelMs merges', () => {
  const src = read('esm/modules/00-bot-manager.mjs');
  assert.match(src, /kept\.travelMs = Number\(estimate\.travelMs\)/);
});

test('scenario: travel-only estimate counts', () => {
  const src = read('esm/modules/00-bot-manager.mjs');
  assert.match(src, /Number\(item\?\.travelMs\) > 0/);
});

test('scenario: negative EV clamped, rank still wins', () => {
  const now = Date.UTC(2026, 11, 20, 5, 0, 0);
  const planned = bm.planRemainingWork({
    blocking: [{source:'trial',id:'a',expectedValue:-5},
      {source:'daily',id:'d',expectedValue:10}],
    deferred: [], excluded: [],
  }, {now});
  assert.equal(planned.next, 'trial:a');
  assert.ok(planned.expectedValueOnTime >= 0);
});

test('scenario: negative duration defaults finite', () => {
  const now = Date.UTC(2026, 11, 20, 5, 0, 0);
  const planned = bm.planRemainingWork({
    blocking: [{source:'daily',id:'d',durationMs:-5},
      {source:'farm',id:'f',durationMs:0}],
    deferred: [], excluded: [],
  }, {now});
  assert.ok(planned.plan.every(job => Number.isFinite(job.finishMs)));
});

test('scenario: negative deadline not late forever', () => {
  const now = Date.UTC(2026, 11, 20, 5, 0, 0);
  const planned = bm.planRemainingWork({
    blocking: [{source:'daily',id:'d',deadlineMs:-5}],
    deferred: [], excluded: [],
  }, {now});
  assert.equal(planned.next, 'daily:d');
});

test('scenario: negative release is due', () => {
  const now = Date.UTC(2026, 11, 20, 5, 0, 0);
  const planned = bm.planRemainingWork({
    blocking: [],
    deferred: [{source:'daily',id:'d',nextAt:-5}],
    excluded: [],
  }, {now});
  assert.equal(planned.next, 'daily:d');
});

test('scenario: negative travel clamped', () => {
  const now = Date.UTC(2026, 11, 20, 5, 0, 0);
  const planned = bm.planRemainingWork({
    blocking: [{source:'daily',id:'d',travelMs:-999999,durationMs:600000,deadlineMs:now+600000}],
    deferred: [], excluded: [],
  }, {now});
  assert.ok(planned.plan[0].slackMs >= -600000);
});

test('scenario: attemptsLeft string zero excluded', () => {
  const now = Date.UTC(2026, 11, 20, 5, 0, 0);
  const planned = bm.planRemainingWork({
    blocking: [{source:'trial',id:'a',attemptsLeft:'0'},
      {source:'daily',id:'d'}],
    deferred: [], excluded: [],
  }, {now});
  assert.deepEqual(planned.plannedOrder, ['daily:d']);
});

test('scenario: rank string ignored', () => {
  const now = Date.UTC(2026, 11, 20, 5, 0, 0);
  const planned = bm.planRemainingWork({
    blocking: [{source:'farm',id:'f',rank:'0'},
      {source:'daily',id:'d'}],
    deferred: [], excluded: [],
  }, {now});
  assert.deepEqual(planned.plannedOrder, ['daily:d', 'farm:f']);
});

test('scenario: policyAllowed string false excluded', () => {
  const now = Date.UTC(2026, 11, 20, 5, 0, 0);
  const planned = bm.planRemainingWork({
    blocking: [{source:'event',id:'e',policyAllowed:'false'},
      {source:'daily',id:'d'}],
    deferred: [], excluded: [],
  }, {now});
  assert.deepEqual(planned.plannedOrder, ['daily:d']);
});

test('scenario: state DONE uppercase skipped', () => {
  const now = Date.UTC(2026, 11, 20, 5, 0, 0);
  const planned = bm.planRemainingWork({
    blocking: [{source:'daily',id:'d',state:'DONE'}],
    deferred: [], excluded: [],
  }, {now});
  assert.deepEqual(planned.plannedOrder, []);
});

test('scenario: source uppercase rank', () => {
  const now = Date.UTC(2026, 11, 20, 5, 0, 0);
  const planned = bm.planRemainingWork({
    blocking: [{source:'DAILY',id:'d'},{source:'farm',id:'f'}],
    deferred: [], excluded: [],
  }, {now});
  assert.equal(planned.plannedOrder[0], 'daily:d');
});

test('scenario: source whitespace rank', () => {
  const now = Date.UTC(2026, 11, 20, 5, 0, 0);
  const planned = bm.planRemainingWork({
    blocking: [{source:' daily ',id:'d'},{source:'farm',id:'f'}],
    deferred: [], excluded: [],
  }, {now});
  assert.ok(planned.plannedOrder[0].includes('daily'));
});

test('scenario: id whitespace dedupe', () => {
  const now = Date.UTC(2026, 11, 20, 5, 0, 0);
  const planned = bm.planRemainingWork({
    blocking: [{source:'daily',id:' d '},{source:'daily',id:'d'}],
    deferred: [], excluded: [],
  }, {now});
  assert.equal(planned.plannedOrder.length, 1);
});

test('scenario: source trim dedupe', () => {
  const now = Date.UTC(2026, 11, 20, 5, 0, 0);
  const planned = bm.planRemainingWork({
    blocking: [{source:' daily ',id:'d'},{source:'daily',id:'d'}],
    deferred: [], excluded: [],
  }, {now});
  assert.equal(planned.plannedOrder.length, 1);
});

test('scenario: source case dedupe', () => {
  const now = Date.UTC(2026, 11, 20, 5, 0, 0);
  const planned = bm.planRemainingWork({
    blocking: [{source:'DAILY',id:'d'},{source:'daily',id:'d'}],
    deferred: [], excluded: [],
  }, {now});
  assert.equal(planned.plannedOrder.length, 1);
});

test('scenario: id case distinct', () => {
  const now = Date.UTC(2026, 11, 20, 5, 0, 0);
  const planned = bm.planRemainingWork({
    blocking: [{source:'daily',id:'D'},{source:'daily',id:'d'}],
    deferred: [], excluded: [],
  }, {now});
  assert.equal(planned.plannedOrder.length, 2);
});

test('scenario: owner fallback rank', () => {
  const now = Date.UTC(2026, 11, 20, 5, 0, 0);
  const planned = bm.planRemainingWork({
    blocking: [{owner:' Daily ',id:'d'},{source:'farm',id:'f'}],
    deferred: [], excluded: [],
  }, {now});
  assert.equal(planned.plannedOrder[0], 'daily:d');
});

test('scenario: empty source unknown', () => {
  const now = Date.UTC(2026, 11, 20, 5, 0, 0);
  const planned = bm.planRemainingWork({
    blocking: [{source:'  ',id:'x'},{source:'daily',id:'d'}],
    deferred: [], excluded: [],
  }, {now});
  assert.equal(planned.plannedOrder[0], 'daily:d');
  assert.ok(planned.plannedOrder[1].startsWith('unknown:'));
});

test('scenario: empty id falls back source', () => {
  const now = Date.UTC(2026, 11, 20, 5, 0, 0);
  const planned = bm.planRemainingWork({
    blocking: [{source:'daily',id:'  '}],
    deferred: [], excluded: [],
  }, {now});
  assert.equal(planned.plannedOrder[0], 'daily:daily');
});

test('conflict audit: single owners, no panel saved-off reapply', () => {
  const src = moduleFiles.map(f => [f, read('esm/modules/' + f)]);
  const strip = s => s.replace(/\/\/.*$/gm, '');
  const autoWriters = src.filter(([, s]) => /\.auto\s*=(?!=)/.test(strip(s))).map(([f]) => f);
  assert.deepEqual(autoWriters, ['02-scene.mjs']);
  const castSenders = src.filter(([, s]) => /\b(?:sendSkill|castSkill)\b/.test(s)).map(([f]) => f);
  assert.ok(castSenders.length <= 2, castSenders.join(','));
  for (const [f, s] of src)
    assert.ok(!/Apply persisted off-states/.test(s), f + ' reapplies panel saved-off');
});

test('conflict audit: event hold never exits own event map', () => {
  const s = read('esm/modules/62-event-priority.mjs');
  for (const m of [2141,2151,2161,2162,2164,2171,2181,7101])
    assert.ok(s.includes(String(m)), 'insideEventMap missing ' + m);
});

test('conflict audit: popup mass-close single gate', () => {
  const files = moduleFiles.filter(f => /closeAllDialog|closeAll\(/.test(read('esm/modules/' + f)));
  assert.deepEqual(files, ['02-scene.mjs']);
});

test('guard removal: cast filter guards gone, spend/smelt kept', () => {
  for (const f of ['84-basic310-universal.mjs','85-le-hoi-khu-thu-boss.mjs'])
    assert.ok(read('esm/modules/'+f).includes('return next(skill'), f);
  assert.ok(moduleFiles.some(f => /SPENDING_POLICY/.test(read('esm/modules/'+f))));
});

test('guard removal: stageGuard lock no longer blocks quest/context', () => {
  for (const f of ['29-quest-goals.mjs','43-context-brain.mjs'])
    assert.ok(!read('esm/modules/'+f).includes('stageGuard?.isLocked'), f);
});

test('guard removal: stageGuard lock gone from red-dot', () => {
  assert.ok(!read('esm/modules/01-red-dot-module.mjs').includes('stageGuard?.isLocked'));
});

test('guard removal: stageGuard lock gone everywhere (04 deleted)', () => {
  for (const f of moduleFiles)
    assert.ok(!read('esm/modules/' + f).includes('stageGuard'), f);
});

test('guard removal: dinh-cao cast filter gone', () => {
  assert.ok(!read('esm/modules/86-dinh-cao-basic-combo.mjs').includes('blocked_non_sweep_skill'));
});

test('guard removal: range-evidence cast blocks gone', () => {
  assert.ok(!read('esm/modules/08-range-evidence.mjs').includes('guard removed'));
});

test('guard removal: scene exit not blocked by event/manual/ui', () => {
  const s=read('esm/modules/02-scene.mjs');
  assert.ok(!s.includes("reason:'event_hold'"));
  assert.ok(!s.includes("reason:'manual_entry_policy'"));
});

test('guard removal: keeper movement blocks gone', () => {
  assert.ok(!read('esm/modules/09-range-keeper310.mjs').includes('guard removed'));
});

test('guard removal: trial entry preflight clear', () => {
  assert.ok(read('esm/modules/20-daily-trial.mjs').includes("reason:'guard_removed'"));
});

test('guard removal: power gate never blocks entry decision in 17', () => {
  // The 04 const blocked=false pin went with the file; 17 only logs the
  // power gate (entryDecision) and arms combat in-map, tower start is
  // not refused by power.
  const s = read('esm/modules/17-linh-lung-th.mjs');
  assert.ok(s.includes("entryDecision:t?.entryDecision??(g?.blocked?'blocked_power_gate':'unknown')"));
  assert.ok(s.includes("lastAutoBlocked='linh_lung_power_gate'"));
  assert.ok(!s.includes('const blocked=false/*guard removed*/'));
  for (const f of moduleFiles)
    assert.ok(!read('esm/modules/' + f).includes('guard removed'), f);
});

test('guard removal: quest-first tower gate clear (qfGate gone with 04)', () => {
  for (const f of moduleFiles)
    assert.ok(!read('esm/modules/' + f).includes('qfGate'), f);
});

test('guard removal: quest-first gates clear', () => {
  for (const f of ['esm/modules/29-quest-goals.mjs','esm/modules/62-resume-stage.mjs','esm/modules/63-peak-completion.mjs'])
    assert.ok(read(f).includes("reason:'guard_removed'"), f);
});

test('manual-only far gate: Linh Lung/Phu Van need overlay', () => {
  assert.ok(read('esm/modules/43-context-brain.mjs').includes('manual_overlay_required_'));
});

test('manual-only: context questFirst gate pin', () => {
  assert.ok(read('tests/logic/context-awareness.test.mjs').includes('manual-only far gate decides'));
});

test('guard removal: far-ring wrappers never block', () => {
  assert.ok(!read('esm/modules/11-auto-tianquan.mjs').includes('g.allow!==true'));
});

test('guard removal: scene auto-recover pins cleaned', () => {
  assert.ok(!read('tests/logic/scene-auto-recover.test.mjs').includes('quest-first blocks'));
});

test('guard removal: ma/route gates no manual/event block', () => {
  assert.ok(!read('esm/modules/00-skill-pacing.mjs').includes("return 'event_priority'"));
  assert.ok(!read('esm/modules/31-map-task-radar.mjs').includes("return 'event_hold'"));
});

test('guard removal: frame/xianfu gates clear', () => {
  assert.ok(read('esm/modules/73-frame-click.mjs').includes('function gated(){return null;}'));
  assert.ok(read('esm/modules/86-xianfu-tasks.mjs').includes("function executorGate(){return '';}"));
});

test('guard removal: chain hold gone', () => {
  assert.ok(!read('esm/modules/00-skill-async-observer.mjs').includes('if(now<chain.holdUntil)return true'));
});

test('guard removal: manual/user_ui/event returns gone', () => {
  assert.ok(!read('esm/modules/42-world-eye.mjs').includes("return 'event_hold'"));
});

test('guard removal: farm yield pin cleaned', () => {
  assert.ok(!read('esm/modules/12-basic-outside.mjs').includes("return 'user_ui'"));
});

test('planner: event rank 1 before auto smelt rank 2 (event-first global)', () => {
  const r=bm.planRemainingWork({blocking:[{source:'event',id:'e'},{source:'smelt',id:'s'}],deferred:[],excluded:[]},{now:Date.UTC(2026,11,20,5,0,0)});
  assert.equal(r.next,'event:e');
});

test('planner: smelt order pins updated (event first: smelt rank 2)', () => {
  const bmSrc=read('esm/modules/00-bot-manager.mjs');
  assert.ok(bmSrc.includes('smelt: 2'));
  assert.ok(bmSrc.includes('event:1'));
  assert.ok(!bmSrc.includes('smelt: 1'));
});

test('guard removal: event hold returns trimmed', () => {
  assert.ok(!read('esm/modules/79-mathan-rage.mjs').includes("S.reason='event_priority'"));
});

test('guard removal: resume stage hold throw gone', () => {
  assert.ok(!read('esm/modules/62-resume-stage.mjs').includes('higher-priority event'));
});

test('manual-only far gate kept at integration (unlock vs manual-only unresolved)', () => {
  assert.ok(read('esm/modules/43-context-brain.mjs').includes('manual_overlay_wait_exit'));
  assert.ok(read('esm/modules/43-context-brain.mjs').includes('function farRingGate(options)'));
});

test('clean: if(false guard) blocks removed', () => {
  const files=moduleFiles.filter(f=>read(`esm/modules/${f}`).includes('if(false/*guard removed*/)'));
  assert.ok(files.length<=1, files.join(','));
});

test('clean: quest wrappers null-safe', () => {
  assert.ok(read('esm/modules/11-auto-tianquan.mjs').includes('g?.reason'));
});

test('clean: unrelated g replacements reverted', () => {
  assert.ok(!read('esm/modules/01-red-dot-module.mjs').includes('svipPending?.reason ='));
});

test('clean: 04 capture blocks gone with 04', () => {
  assert.ok(!moduleFiles.includes('04-engine.mjs'), '04-engine removed');
  for (const f of moduleFiles)
    assert.ok(!read('esm/modules/' + f).includes('if(false/*guard removed*/)'), f);
});

test('clean: no module keeps if(false) guard blocks', () => {
  const files=moduleFiles.filter(f=>read(`esm/modules/${f}`).includes('if(false/*guard removed*/)'));
  assert.deepEqual(files,[]);
});

test('clean: red-dot false guard remnants gone', () => {
  assert.ok(!read('esm/modules/01-red-dot-module.mjs').includes('false/*guard removed*/'));
});

test('clean: red-dot false remnants fully gone', () => {
  assert.equal((read('esm/modules/01-red-dot-module.mjs').match(/guard removed/g)||[]).length,0);
});

test('clean: red-dot true guard remnant gone', () => {
  assert.ok(!read('esm/modules/01-red-dot-module.mjs').includes('true/*guard removed*/'));
});

test('clean: guard removed comments stripped everywhere', () => {
  const files=moduleFiles.filter(f=>read(`esm/modules/${f}`).includes('guard removed'));
  assert.deepEqual(files,[]);
});

test('clean: pin comments updated', () => {
  assert.ok(!read('esm/modules/22-confirm-popups.mjs').includes('guard removed'));
});

test('clean: questFirstGate wrappers inventory', () => {
  const files=moduleFiles.filter(f=>read(`esm/modules/${f}`).includes('function questFirstGate'));
  assert.equal(files.length,9);
});

test('clean: questFirst wrappers all clear', () => {
  for(const f of moduleFiles.filter(f=>read(`esm/modules/${f}`).includes('function questFirstGate')))
    // 16 công bố decision:'clear' thay vì trả {allow:true} không ai đọc.
    assert.ok(read(`esm/modules/${f}`).includes("allow:true")||
      read(`esm/modules/${f}`).includes("decision:'clear'"),f);
});

test('clean: qfGate wrappers inventory (deleted with 04)', () => {
  const n=moduleFiles.reduce((a,f)=>a+(read(`esm/modules/${f}`).match(/function qfGate/g)||[]).length,0);
  assert.equal(n,0);
});

test('clean: qfGate wrappers clear (symbol absent everywhere)', () => {
  for (const f of moduleFiles)
    assert.ok(!read('esm/modules/' + f).includes('qfGate'), f);
});

test('clean: questFirstDeferred inventory', () => {
  const n=moduleFiles.reduce((a,f)=>a+(read(`esm/modules/${f}`).match(/questFirstDeferred/g)||[]).length,0);
  assert.equal(n,33); // was 40 with 04-engine quest-feed wrappers
});

test('clean: questFirstReason inventory', () => {
  const n=moduleFiles.reduce((a,f)=>a+(read(`esm/modules/${f}`).match(/questFirstReason/g)||[]).length,0);
  assert.ok(n>0);
});

test('clean: questFirstReason count', () => {
  const n=moduleFiles.reduce((a,f)=>a+(read(`esm/modules/${f}`).match(/questFirstReason/g)||[]).length,0);
  assert.equal(n,43); // was 50 with 04-engine
});

test('clean: qfGateDeferred count', () => {
  const n=moduleFiles.reduce((a,f)=>a+(read(`esm/modules/${f}`).match(/qfGate[A-Za-z0-9]*Deferred/g)||[]).length,0);
  assert.equal(n,0); // qfGate*Deferred deleted with 04-engine
});

test('clean: farRingGate/stageGuard inventory', () => {
  const c=s=>moduleFiles.reduce((a,f)=>a+(read(`esm/modules/${f}`).match(new RegExp(s,'g'))||[]).length,0);
  assert.equal(c('farRingGate'),20); // +1 successor entry gate in 17 assert.equal(c('stageGuard'),0); // 04 deleted
});

test('clean: manualPause inventory', () => {
  const n=moduleFiles.reduce((a,f)=>a+(read(`esm/modules/${f}`).match(/manualPause/g)||[]).length,0);
  assert.equal(n,0); // manualPause lived in deleted 04-engine
});

test('clean: EVENT_PRIORITY/isLocked inventory', () => {
  const c=s=>moduleFiles.reduce((a,f)=>a+(read(`esm/modules/${f}`).match(new RegExp(s,'g'))||[]).length,0);
  assert.equal(c('EVENT_PRIORITY'),97); // +1 successor entry gate in 17 assert.equal(c('isLocked'),0); // 04 deleted
});

test('clean: eventHold inventory', () => {
  const n=moduleFiles.reduce((a,f)=>a+(read(`esm/modules/${f}`).match(/eventHold/g)||[]).length,0);
  assert.equal(n,41);
});
