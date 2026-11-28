import assert from 'node:assert/strict';
import test from 'node:test';
import { readFileSync } from 'node:fs';
import { initialize } from '../esm/modules/00-skill-pacing.mjs';

function read(relative) {
  return readFileSync(new URL(`../${relative}`, import.meta.url), 'utf8');
}

function installGlobals() {
  const timers = [];
  const w = {
    __KVPV_OWN_ACTOR_ID: '123456',
    setInterval(_fn, ms) { const timer = { ms }; timers.push(timer); return timer; },
    clearInterval() {}, setTimeout, clearTimeout,
    console: { info() {}, warn() {}, error() {} },
    document: { hidden: false },
    KVPV_ENTRY_POLICY: { manual: false },
    KVPV_EVENT_PRIORITY: { hold: () => false }
  };
  Object.defineProperty(globalThis, 'window', { configurable: true, writable: true, value: w });
  return { w, timers };
}

function addBossFixture(w, distance = 310) {
  const moves = [];
  const ownDuringMove = [];
  const mover = {
    moveTo(x, y) {
      moves.push({ x, y });
      ownDuringMove.push(w.KVPV_MOVE_ATTACK?.owning?.() === true);
    }
  };
  const target = {
    property: { get: key => key === 'type' ? 1 : key === 'hp' ? [1000, 1000] : key === 'position' ? { x: distance, y: 0 } : key === 'direction' ? 90 : undefined }
  };
  const role = {
    property: { get: key => key === 'position' ? { x: 0, y: 0 } : undefined },
    getComponent: key => key === 'combat' ? { target } : key === 'mover' ? mover : null
  };
  w._Ba = { _rJ: { _O$: { ins: { actorId: '123456', isDead: false } } } };
  w._C = { _Ba: { instance: { getRole: () => role } } };
  w._d = { _Yct: { _Het: 'combat', _zet: 'mover' } };
  return { moves, mover, target, role, ownDuringMove };
}

test('move-attack is active by default and only allows a safe ring band once leased', () => {
  const { w } = installGlobals();
  initialize();
  const policy = w.KVPV_MOVE_ATTACK;
  const status = policy.status();
  assert.equal(status.enabled, true);
  assert.equal(status.active, true);
  assert.equal(status.goal, 310);
  assert.equal(status.tolerance, 24);
  assert.equal(status.intervalMs, 200);
  assert.equal(status.arcDeg, 12);
  // Without a movement lease the orbit must stay completely passive.
  assert.equal(status.owner, false);
  assert.equal(policy.allow(310), false);
  assert.equal(policy.orbitActive(), false);
  policy.owner(true, 310);
  assert.equal(policy.status().owner, true);
  assert.equal(policy.allow(310), true);
  assert.equal(policy.allow(330), true);
  assert.equal(policy.allow(340), false);
  assert.equal(policy.allow(NaN), false);
  assert.ok(policy.hold().holds >= 1);
  assert.ok(policy.cast().castsWhileMoving >= 1);
});

test('movement lease expires so a stale owner cannot hijack native movement', () => {
  const { w } = installGlobals();
  addBossFixture(w, 310);
  initialize();
  const policy = w.KVPV_MOVE_ATTACK;
  policy.owner(true, 304);
  assert.equal(policy.orbitActive(), true);
  assert.equal(policy.status().goal, 304);
  const realNow = Date.now;
  Date.now = () => realNow() + 5000;
  try {
    assert.equal(policy.status().owner, false);
    assert.equal(policy.orbitActive(), false);
    policy.sync();
    assert.equal(policy.status().reason, 'no_movement_lease');
  } finally { Date.now = realNow; }
  policy.owner(true, 304);
  assert.equal(policy.orbitActive(), true);
  policy.owner(false);
  assert.equal(policy.orbitActive(), false);
  assert.equal(policy.allow(304), false);
});

test('config validates bounds and can fully revert to standing combat', () => {
  const { w } = installGlobals();
  initialize();
  const policy = w.KVPV_MOVE_ATTACK;
  assert.throws(() => policy.configure({ goal: 0 }), /goal/);
  assert.throws(() => policy.configure({ tolerance: 500 }), /tolerance/);
  assert.throws(() => policy.configure({ intervalMs: 10 }), /intervalMs/);
  assert.throws(() => policy.configure({ arcDeg: 90 }), /arcDeg/);
  assert.throws(() => policy.configure({ enabled: 'yes' }), /enabled/);
  const disabled = policy.configure({ enabled: false });
  assert.equal(disabled.enabled, false);
  assert.equal(disabled.active, false);
  assert.equal(policy.allow(310), false);
  const reenabled = policy.configure({ enabled: true, goal: 310, tolerance: 12, intervalMs: 100, arcDeg: 20 });
  assert.equal(reenabled.active, true);
  assert.equal(reenabled.goal, 310);
  assert.equal(reenabled.arcDeg, 20);
});

test('orbit issues native moveTo waypoints while staying near the ring', () => {
  const { w } = installGlobals();
  const f = addBossFixture(w, 310);
  initialize();
  const policy = w.KVPV_MOVE_ATTACK;
  policy.configure({ resetSpots: true });
  policy.owner(true, 310);
  policy.sync();
  assert.equal(policy.status().reason, 'spot_approach_sample', 'smart mode walks to the sampled sector first');
  assert.equal(f.moves.length, 1);
  const point = policy.status().lastPoint;
  assert.equal(Math.round(point.distance), 310);
  assert.ok(Math.abs(Math.hypot(point.x - 310, point.y) - 310) < 0.01, 'waypoint stays on the ring around the boss');
  assert.ok(policy.status().totalMoves >= 1);
  // The range controller's movement guard only lets the path through when the
  // moveTo is flagged as orbit-owned.
  assert.deepEqual(f.ownDuringMove, [true]);
  assert.equal(policy.status().owning, false, 'ownership flag is cleared after the call');

  f.target.property.get = key => key === 'type' ? 1 : key === 'hp' ? [1000, 1000] : key === 'position' ? { x: 500, y: 0 } : undefined;
  const realNow = Date.now;
  Date.now = () => realNow() + 5000;
  try { policy.owner(true, 310); policy.sync(); } finally { Date.now = realNow; }
  assert.equal(policy.status().reason, 'reanchor');
  assert.equal(f.moves.length, 2);
});

test('orbit respects manual, UI, hidden and event-priority gates', () => {
  const { w } = installGlobals();
  addBossFixture(w, 310);
  initialize();
  const policy = w.KVPV_MOVE_ATTACK;
  policy.owner(true, 310);
  w.KVPV_ENTRY_POLICY.manual = true;
  policy.sync();
  assert.equal(policy.status().reason, 'manual');
  w.KVPV_ENTRY_POLICY.manual = false;
  w.document.hidden = true;
  policy.sync();
  assert.equal(policy.status().reason, 'hidden');
  w.document.hidden = false;
  w.KVPV_EVENT_PRIORITY.hold = () => true;
  policy.sync();
  assert.equal(policy.status().reason, 'event_priority');
  // Skip reasons are broken down so a stalled orbit can be diagnosed.
  const skips = policy.status().skips;
  assert.ok(skips.manual >= 1 && skips.hidden >= 1 && skips.event_priority >= 1);
});

test('status exposes live tick and cast-rate diagnostics', () => {
  const { w } = installGlobals();
  const f = addBossFixture(w, 310);
  initialize();
  const policy = w.KVPV_MOVE_ATTACK;
  policy.stop();policy.start();
  policy.owner(true, 310);
  // Refresh the tick right before reading: lastTickAge is wall-clock based and a
  // slow CI pause between start() and the assert made this line flaky.
  policy.sync();
  const before = policy.status();
  assert.ok(before.ticks >= 1, 'tick counter proves the interval is alive');
  assert.ok(before.lastTickAge !== null && before.lastTickAge < 1000);
  assert.equal(before.errors, 0);

  const realNow = Date.now;
  Date.now = () => realNow() + 5000;
  try { policy.owner(true, 310); policy.sync(); } finally { Date.now = realNow; }
  const after = policy.status();
  assert.equal(after.totalMoves - before.totalMoves, 1, 'totalMoves never resets');
  assert.ok(after.spots && typeof after.spots.note === 'string');

  for (let i = 0; i < 5; i++) policy.cast();
  const rate = policy.status();
  assert.ok(rate.castsPerSec > 0, 'cast rate is reported directly');
  assert.ok(rate.castsWhileMoving >= 5);

  // A throwing native mover must be counted, never allowed to kill the timer.
  f.mover.moveTo = () => { throw new Error('mover exploded'); };
  Date.now = () => realNow() + 10000;
  try { policy.owner(true, 310); policy.sync(); } finally { Date.now = realNow; }
  const failed = policy.status();
  assert.equal(failed.errors, 1);
  assert.match(failed.lastError, /mover exploded/);
  assert.equal(failed.reason, 'move_error');
  assert.equal(failed.active, true, 'timer survives a bad moveTo');
  assert.ok(failed.skips.move_error >= 1);
});

test('range controller leases the orbit on every map and keeps casting alive', () => {
  const source = read('esm/modules/08-range-evidence.mjs');
  assert.match(source, /if\(tqStandStill\(\)\)\{gapRetreat\.until=0;return false;\}/);
  assert.match(source, /gapHolding\(\)[\s\S]{0,700}KVPV_MOVE_ATTACK\?\.allow\?\.\(d,goal\)/);
  assert.match(source, /ST\.positioning&&ST\.moveGoal&&W\.KVPV_MOVE_ATTACK\?\.allow\?\.\(d,goal\)!==true/);
  // Lease is granted inside the generic far-ring controller, which runs on all
  // maps, and the radius is clamped into the native cast band.
  assert.match(source, /W\.KVPV_MOVE_ATTACK\?\.owner\?\.\(true,Math\.min\(Math\.max\(goal,CFG\.min\+4\),CFG\.max-3\)\)/);
  // Native movement owners release the lease instead of fighting the orbit.
  assert.match(source, /kind==='TRU_TIEN'\)\{\s*W\.KVPV_MOVE_ATTACK\?\.owner\?\.\(false\)/);
  assert.match(source, /towerFinish\(\)&&canFight\(\)\)\{\s*W\.KVPV_MOVE_ATTACK\?\.owner\?\.\(false\)/);
  // The orbit must not be swallowed by our own steering guard.
  assert.match(source, /!ST\.ownMove&&W\.KVPV_MOVE_ATTACK\?\.owning\?\.\(\)!==true\)\{ST\.blockedSteering\+\+/);
  assert.match(source, /owning\?\.\(\)!==true&&!atPosition\(r\)\)\{ST\.blockedSteering\+\+/);
  // Positioning must not stay sticky-true while the orbit owns movement.
  assert.match(source, /orbitActive\?\.\(\)===true\)\{\s*ST\.positioning=!outside\(d\);ST\.moveGoal=null;/);
  assert.match(source, /r\.m\?\.running\?\.\(\)===true\)W\.KVPV_MOVE_ATTACK\?\.cast/);
  const pacing = read('esm/modules/00-skill-pacing.mjs');
  assert.match(pacing, /window\.KVPV_MOVE_ATTACK=Object\.freeze/);
  assert.match(pacing, /ctx\.mover\.moveTo\(x,y\)/);
  assert.match(pacing, /orbit\.owning=true/);
  assert.match(pacing, /server still confirms hits/);
});

test('every other movement owner yields the ring to the orbit', () => {
  const keeper = read('esm/modules/09-range-keeper310.mjs');
  // The keeper must not block orbit waypoints that are slightly closer than the
  // hold distance, and it must stop issuing its own waypoints while orbiting.
  assert.match(keeper, /KVPV_MOVE_ATTACK\?\.owning\?\.\(\)===true\)return native\.apply/);
  assert.match(keeper, /KVPV_MOVE_ATTACK\?\.owner\?\.\(true,hold\)/);
  assert.match(keeper, /orbitActive\?\.\(\)===true\)\{releaseHook\(\);stopOwnPath\(\);S\.reason='move_attack_orbit_owner'/);

  const universal = read('esm/modules/84-basic310-universal.mjs');
  assert.match(universal, /KVPV_MOVE_ATTACK\?\.owner\?\.\(true,310\)/);
  assert.match(universal, /KVPV_MOVE_ATTACK\?\.orbitActive\?\.\(\)!==true&&typeof mover\?\.moveTo==='function'/);

  const outside = read('esm/modules/12-basic-outside.mjs');
  assert.match(outside, /KVPV_MOVE_ATTACK\?\.owner\?\.\(true,310\)/);
  assert.match(outside, /orbitActive\?\.\(\)===true\)return false/);
  assert.match(outside, /KVPV_MOVE_ATTACK\?\.orbitActive\?\.\(\)!==true&&m\.running\?\.\(\)===true/);

  // Event maps use the same 310 standoff, so they lease it too.
  for (const file of ['esm/modules/85-le-hoi-khu-thu-boss.mjs', 'esm/modules/23-beast-island.mjs']) {
    const source = read(file);
    assert.match(source, /KVPV_MOVE_ATTACK\?\.status\?\.\(\)\?\.owner!==true\)W\.KVPV_MOVE_ATTACK\?\.owner\?\.\(true,310\)/, file);
    assert.match(source, /KVPV_MOVE_ATTACK\?\.orbitActive\?\.\(\)!==true&&/, file);
    assert.match(source, /move_attack_orbit_owner/, file);
  }
});

test('orbit learns the highest damage-per-second sector and stands there', () => {
  const { w } = installGlobals();
  const f = addBossFixture(w, 310); // player (0,0), boss (310,0)
  initialize();
  const policy = w.KVPV_MOVE_ATTACK;
  policy.stop();
  policy.start();
  policy.configure({ resetSpots: true, smart: { minDwellMs: 500, holdMs: 60000 } });

  const sectorPoint = (sector, goal = 310, bx = 310, by = 0) => {
    const step = (Math.PI * 2) / 8, angle = -Math.PI + (sector + 0.5) * step;
    return { x: bx + Math.cos(angle) * goal, y: by + Math.sin(angle) * goal };
  };
  const put = point => { f.role.property.get = key => key === 'position' ? point : undefined; };

  const realNow = Date.now;
  let offset = 0;
  const tick = ms => {
    offset += ms;
    Date.now = () => realNow() + offset;
    policy.owner(true, 310);
    policy.sync();
  };
  try {
    // Stand in sector 0 and let dwell accrue, then book a big server hit there.
    put(sectorPoint(0));
    tick(310);
    assert.equal(policy.status().reason, 'spot_sampling', 'the orbit stands still inside a sampled sector');
    const movesBefore = f.moves.length;
    assert.equal(f.moves.length, movesBefore, 'holding does not issue new waypoints');
    tick(600);
    policy.recordDamage(900000);

    // Sample sector 4 with a much weaker hit.
    put(sectorPoint(4));
    tick(310);
    tick(600);
    policy.recordDamage(1000);

    const spots = policy.status().spots;
    assert.equal(spots.sectors[0].damage, 900000);
    assert.equal(spots.sectors[4].damage, 1000);
    assert.ok(spots.sectors[0].dps > spots.sectors[4].dps, 'sector 0 must score higher damage per second');
    assert.equal(spots.best, 0, 'the best sector is the one with the highest damage per second of dwell');

    // Back in the winning sector: the orbit must hold and keep attacking.
    put(sectorPoint(0));
    tick(600);
    const held = policy.status();
    assert.equal(held.spots.mode, 'best');
    assert.equal(held.spots.holding, true);
    assert.equal(held.reason, 'holding_best_spot');
    assert.ok(held.spots.holds >= 1);
  } finally { Date.now = realNow; }

  // Disabling smart mode falls back to the plain ring orbit.
  policy.configure({ smart: false });
  assert.equal(policy.status().spots.enabled, false);
  let threw = false;
  try { policy.configure({ smart: { minDwellMs: 10 } }); } catch { threw = true; }
  assert.equal(threw, true, 'out-of-range smart.minDwellMs must be rejected');
});

test('far-ring bosses are never approached closer than the standoff', () => {
  const { w } = installGlobals();
  const f = addBossFixture(w, 200); // already too close
  // All three far-ring Bosses stand still by default, so the back-off path is
  // exercised through the documented opt-out that brings the orbit back.
  w.KVPV_FAR_SCOPE = { status: () => ({ kind: 'LINH_LUNG' }) };
  initialize();
  const policy = w.KVPV_MOVE_ATTACK;
  policy.stop();
  policy.start();
  policy.configure({ stillScopes: [], resetSpots: true });

  // A controller tries to lease a close distance: the far ring must win.
  policy.owner(true, 100);
  assert.equal(policy.status().goal, 307, 'far ring overrides a smaller lease radius');
  assert.equal(policy.status().farScope, 'LINH_LUNG');

  policy.sync();
  assert.equal(policy.status().reason, 'far_scope_backoff');
  const point = policy.status().lastPoint;
  assert.ok(Math.abs(Math.hypot(point.x - 200, point.y) - 307) < 0.01, 'back-off waypoint sits on the far ring');
  assert.equal(policy.allow(295), false, 'positions below the 300 band are never allowed');
  assert.equal(policy.allow(300), true);
  assert.equal(policy.allow(305), true);
  assert.equal(policy.allow(307), true);

  // Leaving the scope restores normal behaviour.
  w.KVPV_FAR_SCOPE = { status: () => ({ kind: 'OUTSIDE' }) };
  policy.owner(true, 310);
  assert.equal(policy.status().farScope, '');

  // The cast distance itself carries the same floor, so atPosition() and the
  // orbit cannot disagree.
  const source = read('esm/modules/08-range-evidence.mjs');
  assert.match(source, /FAR_RING_SCOPES=Object\.freeze\(\['THIEN'\+'_QUAN','LINH'\+'_LUNG','PHU'\+'_VAN'\]\)/);
  assert.match(read('esm/modules/00-skill-pacing.mjs'), /let stillScopes=\[\.\.\.FAR_RING_SCOPES\]/);
  assert.match(source, /if\(farRingBoss\(\)\)return farRingGoal\(\)/);
  assert.match(source, /Math\.min\(Math\.max\(farGoalForCurrent\(\),lo\),hi\)/);
  assert.match(source, /const FAR_RING_GOAL=307,FAR_RING_MIN=300,FAR_RING_MAX=310/);
  assert.match(read('esm/modules/00-skill-pacing.mjs'), /const FAR_RING_GOAL=307;\s*const FAR_RING_MIN=300;\s*const FAR_RING_MAX=310/);
  assert.match(read('esm/modules/09-range-keeper310.mjs'), /'THIEN'\+'_QUAN','LINH'\+'_LUNG','PHU'\+'_VAN'\]\.includes\(scope\?\.kind\)\)return Number\(W\.KVPV_FAR_STANDOFF\?\.goalFor/);
});

test('Thiên Quan back off is 306 while Linh Lung / Phù Văn use 307', () => {
  for (const [kind, goal] of [['THIEN_QUAN', 306], ['LINH_LUNG', 307], ['PHU_VAN', 307]]) {
    const { w } = installGlobals();
    addBossFixture(w, 200); // dragged inside the cast band
    w.KVPV_FAR_SCOPE = { status: () => ({ kind }) };
    initialize();
    const policy = w.KVPV_MOVE_ATTACK;
    policy.stop();
    policy.start();
    policy.configure({ stillScopes: [], resetSpots: true });
    policy.owner(true, 100);
    assert.equal(policy.status().goal, goal, kind + ' leases its own far-ring goal');
    policy.sync();
    assert.equal(policy.status().reason, 'far_scope_backoff');
    const point = policy.status().lastPoint;
    assert.ok(Math.abs(Math.hypot(point.x - 200, point.y) - goal) < 0.01,
      kind + ' back-off waypoint sits on the ' + goal + ' ring');
    assert.equal(policy.allow(295), false, 'never steps inside the 300 band');
    assert.equal(policy.allow(300), true);
    assert.equal(policy.allow(goal), true);
    assert.equal(policy.allow(306), true, '306 stays inside the cast band when still scopes are opted out');
  }
});

test('the orbit leases itself on maps where no controller ever leases movement', () => {
  const { w } = installGlobals();
  const f = addBossFixture(w, 310);
  initialize();
  const policy = w.KVPV_MOVE_ATTACK;
  assert.equal(policy.status().selfLease, true, 'the zero-setup fallback is on by default');
  // initialize() already took the first stationary sample; a few more are enough.
  for (let i = 0; i < 4; i++) policy.sync();
  const leased = policy.status();
  assert.equal(leased.owner, true, 'the orbit leases itself instead of staying passive');
  assert.equal(leased.ownerReason, 'self_leased_idle');
  assert.ok(leased.selfLeases >= 1);
  assert.ok(f.moves.length >= 1, 'a self-leased orbit actually moves');
  assert.notEqual(leased.reason, 'no_movement_lease');
});

test('self-lease never fights a PvP arena that owns its own footwork', () => {
  const { w } = installGlobals();
  const f = addBossFixture(w, 310);
  w.KVPV_TULA_PVP = { status: () => ({ enabled: true, inside: true }) };
  initialize();
  const policy = w.KVPV_MOVE_ATTACK;
  for (let i = 0; i < 6; i++) policy.sync();
  const status = policy.status();
  assert.equal(status.owner, false, 'PvP keeps the movement lease');
  assert.equal(status.pvpGuard, 'KVPV_TULA_PVP');
  assert.equal(status.selfLeases, 0);
  assert.equal(f.moves.length, 0);
  assert.equal(status.reason, 'no_movement_lease');
  assert.match(status.diagnosis, /chưa giữ lượt/);
});

test('a controller lease always wins over the self-lease', () => {
  const { w } = installGlobals();
  addBossFixture(w, 310);
  initialize();
  const policy = w.KVPV_MOVE_ATTACK;
  policy.owner(true, 304);
  for (let i = 0; i < 4; i++) policy.sync();
  const status = policy.status();
  assert.equal(status.selfLeases, 0);
  assert.equal(status.ownerReason, 'leased_to_range_controller');
  assert.equal(status.selfLease, true);
});

test('diagnosis always reads as a Vietnamese sentence and survives a broken PvP module', () => {
  const { w } = installGlobals();
  addBossFixture(w, 310);
  initialize();
  const policy = w.KVPV_MOVE_ATTACK;
  policy.owner(true, 310);
  assert.match(policy.status().diagnosis, /[àáảãạăâđêôơư]/i, 'diagnosis is human readable, not a raw key');
  // A PvP module that throws from status() must not poison the orbit tick.
  w.KVPV_TULA_PVP = { status: () => { throw new Error('pvp not ready'); } };
  policy.owner(false);
  policy.sync();
  const status = policy.status();
  assert.equal(status.errors, 0, 'a broken PvP status() is swallowed');
  assert.notEqual(status.reason, 'tick_error');
  assert.equal(status.pvpGuard, '');
});

test('jump stays opt-in on tower maps so a leap cannot break the fixed standoff', () => {
  const source = read('esm/modules/08-range-evidence.mjs');
  // 8006 is a leap toward the target. It is opt-in everywhere now; the radial
  // retreat path remains for the manual configureTowerJump({enabled:true}) trial.
  assert.match(source, /const towerJump=\{enabled:false,retreatMs:1200\}/);
  assert.match(source, /jumpInBasic:towerJumpScope\(\)/);
  assert.match(source, /farRingJump:towerJumpScope\(\)/);
  assert.match(source, /const TOWER_JUMP_SCOPES=Object\.freeze\(\['LINH'\+'_LUNG','PHU'\+'_VAN'\]\)/);
  assert.match(source, /ids\.includes\(id\)&&\(\(towerJumpScope\(\)&&id===8006\)/);
  assert.match(source, /if\(tower\)\{gapRetreat\.lastMove=0;moveTo310\(\);\}/);
  assert.match(source, /gapRetreat\.until=now\+\(tower\?towerJump\.retreatMs:2500\)/);
  assert.match(source, /let orderedBasic=typeof options\?\.rankBasic/);
  assert.match(source, /if\(comboPolicy\.jumpInBasic!==true&&!farRingBoss\(\)&&orderedBasic\.includes\(8006\)\)\{/);
  assert.match(source, /if\(farRingBoss\(\)&&\(comboPolicy\.farRingJump!==true\|\|tqStandStill\(\)\)&&orderedBasic\.includes\(8006\)\)\{/);
  assert.match(source, /orderedBasic=orderedBasic\.filter\(id=>Number\(id\)!==8006\)/);
  assert.match(source, /Combo jumpInBasic must be a boolean/);
  assert.match(source, /Combo farRingJump must be a boolean/);
  // The filter has to run before the ask loop reads the pool, otherwise the
  // jump is still offered on the very tick that matters.
  const filterAt = source.indexOf('orderedBasic=orderedBasic.filter(id=>Number(id)!==8006)');
  const askAt = source.indexOf('}else if(orderedBasic.length){');
  assert.ok(filterAt > 0, 'the far-ring jump filter exists');
  assert.ok(askAt > filterAt, 'the pool is filtered before the ask loop consumes it');
});

test('far ring sweeps behind the boss only after repeated server dodges (Thiên Quan only)', () => {
  const { w } = installGlobals();
  const f = addBossFixture(w, 305);
  // Linh Lung / Phù Văn disable smart scanning in the 30s tower; only Thiên
  // Quan keeps the server-dodge-driven back arc.
  w.KVPV_FAR_SCOPE = { status: () => ({ kind: 'THIEN_QUAN' }) };
  initialize();
  const policy = w.KVPV_MOVE_ATTACK;
  policy.configure({ resetSpots: true, farArcOnEntry: false, tqStandStill: false });
  policy.owner(true, 305);
  assert.equal(policy.status().goal, 306, 'Thiên Quan leases the 306 goal');
  assert.equal(policy.allow(306), true);
  policy.sync();
  assert.equal(f.moves.length, 0, 'no movement while dodge pressure is low');
  assert.equal(policy.status().dodge.active, false);

  for (let i = 0; i < 10; i++) {
    policy.recordCast();
    if (i < 3) policy.recordDodge();
  }
  assert.equal(policy.status().dodge.casts, 10);
  assert.equal(policy.status().dodge.dodges, 3);
  assert.equal(policy.status().dodge.active, true);
  policy.sync();
  assert.ok(f.moves.length >= 1, 'high dodge rate activates the back arc');
  for (const move of f.moves) {
    assert.ok(Math.hypot(move.x - 305, move.y) > 299 && Math.hypot(move.x - 305, move.y) < 311);
    assert.ok(move.x <= 306, 'back arc never crosses the boss front');
  }
});

test('far-ring entry drives to the boss rear before dodge pressure exists', () => {
  const { w } = installGlobals();
  const f = addBossFixture(w, 305);
  // Start in front of the boss so the rear position is not already occupied.
  f.role.property.get = key => key === 'position' ? { x: 610, y: 0 } : undefined;
  w.KVPV_FAR_SCOPE = { status: () => ({ kind: 'THIEN_QUAN' }) };
  initialize();
  const policy = w.KVPV_MOVE_ATTACK;
  policy.configure({ resetSpots: true, farArcOnEntry: { enabled: true, ms: 6000 }, tqStandStill: false });
  // No manual owner(): entry arc must claim the lease on the first sync.
  policy.sync();
  assert.equal(policy.status().owner, true, '30s tower windows must deploy on the first scan');
  assert.ok((policy.status().skips?.no_movement_lease ?? 0) === 0, 'entry arc must not wait for the passive lease proof');
  assert.ok(f.moves.length >= 1, 'entering a far-ring map must reposition behind the boss');
  assert.equal(policy.status().dodge.active, false, 'this must not depend on server-confirmed dodges');
  assert.equal(policy.status().farArcOnEntry.active, true);
  assert.equal(policy.status().goal, 306, 'Thiên Quan entry arc uses the 306 goal');
  for (const move of f.moves) {
    assert.ok(Math.hypot(move.x - 305, move.y) > 299 && Math.hypot(move.x - 305, move.y) < 311);
    assert.ok(move.x <= 306, 'entry arc never crosses the boss front');
  }
});

test('Linh Lung and Phù Văn skip the rear walk and deploy on the first scan', () => {
  for (const kind of ['LINH_LUNG', 'PHU_VAN']) {
    const { w } = installGlobals();
    const f = addBossFixture(w, 307);
    w.KVPV_FAR_SCOPE = { status: () => ({ kind }) };
    initialize();
    const policy = w.KVPV_MOVE_ATTACK;
    policy.configure({ resetSpots: true, farArcOnEntry: { enabled: true, ms: 6000, yieldOnReach: true } });
    policy.owner(true, 307);
    policy.sync();
    assert.equal(f.moves.length, 0, kind + ' must not spend the 30s window walking');
    assert.equal(policy.status().farArcOnEntry.enabledForScope, false);
    assert.equal(policy.status().smartForScope, false, kind + ' must not run smart spot scanning');
    assert.equal(policy.status().spots.enabledForScope, false);
    assert.equal(policy.status().farArcOnEntry.active, false);
    assert.equal(policy.status().owner, true, kind + ' follows the range keeper lease at 307');
    assert.equal(policy.status().reason, 'standing_still');
  }
});

test('Thiên Quan only radial-recovers to the 310 ring, never orbits', () => {
  const { w } = installGlobals();
  const f = addBossFixture(w, 200);
  w.KVPV_FAR_SCOPE = { status: () => ({ kind: 'THIEN_QUAN' }) };
  initialize();
  const policy = w.KVPV_MOVE_ATTACK;
  policy.stop();
  policy.start();
  policy.configure({ resetSpots: true, farArcOnEntry: false });
  policy.owner(true, 100);
  for (let i = 0; i < 10; i++) {
    policy.recordCast();
    if (i < 3) policy.recordDodge();
  }
  policy.sync();
  let status = policy.status();
  assert.equal(status.goal, 306, 'Thiên Quan stands at 306 during ring recovery');
  assert.equal(status.standStillScope, true);
  assert.equal(status.tqStandStill, true);
  assert.equal(status.tqGoalExact, true, 'Thiên Quan uses one exact 306 goal');
  assert.equal(status.tqGoalEpsilon, 0.001, 'epsilon only absorbs float noise');
  assert.equal(status.dodge.active, true, 'dodge pressure itself still reports honestly');
  assert.equal(status.ringRecovery, false);
  assert.equal(status.reason, 'waiting_ring_recovery');
  assert.equal(f.moves.length, 0, 'the orbit timer never becomes a second sender');

  policy.beginRingRecovery();
  policy.sync();
  status = policy.status();
  assert.equal(status.ringRecovery, true);
  assert.equal(status.reason, 'ring_recovery');
  assert.equal(f.moves.length, 0, 'ring recovery still does not orbit or back-arc');

  const range = read('esm/modules/08-range-evidence.mjs');
  assert.match(range, /FAR_RING_SCOPES\.includes\(__getKVPV4\(\)\?\.status\?\.\(\)\?\.kind\)&&W\.KVPV_MOVE_ATTACK\?\.standStill\?\.\(\)===true/);
  assert.match(range, /if\(tqStandStill\(\)\)\{[\s\S]{0,310}const castBand=/);
  assert.match(range, /if\(tqStandStill\(\)\)\{[\s\S]{0,200}return goal!==null&&tqCastBand\(d,goal\)/);
  assert.match(range, /const CFG=\{min:300,max:310/);
  assert.match(range, /const TQ_GOAL_EPSILON=0\.001/);
  assert.match(range, /tqThPaceMs:1/, 'Tuyệt Học pace must default to 1ms below the old hardcoded 100ms');
  assert.match(range, /tqFive\?\.active\(\)\?CFG\.tqThPaceMs/, 'TH300 must use the configurable Tuyệt Học pace');
  assert.match(range, /function setTuyetHocPriority\(enabled=true,paceMs=CFG\.tqThPaceMs\)/, 'TH priority must be exposed');
  assert.match(range, /if\(mixed\.enabled&&!mixed\.suspended&&mixed\.wantBasic\)\{/, 'basic skills must still interleave when TH priority is active');
  assert.match(range, /mixed\.hitQuota=null;mixed\.wantBasic=true;/, 'TH priority must keep basic skills armed on every map');
  assert.match(read('esm/modules/00-skill-pacing.mjs'), /const TQ_GOAL_EPSILON=0\.001/);
  const pacingSource = read('esm/modules/00-skill-pacing.mjs');
  assert.ok(pacingSource.includes('maFarArc(ctx,now,entryArc)'), 'entry arc must drive straight to the boss rear');
  assert.ok(pacingSource.includes('if(entry&&Number.isFinite(front)){targetRel=0;}'), 'entry arc must hold the exact back-arc center');
  assert.ok(pacingSource.includes('yieldOnReach:true'), 'far-ring towers must yield movement once the rear is reached');
  assert.ok(pacingSource.includes("orbit.reason='back_arc_yield_to_skills'"), 'yield state must be visible in movement reason');
  assert.ok(pacingSource.includes('if(entryArc&&!maOwned())maOwner(true,ma.goal);'), 'entry arc must claim the lease immediately');
  assert.ok(pacingSource.includes("const NO_ENTRY_ARC_SCOPES=Object.freeze(['LINH'+'_LUNG','PHU'+'_VAN'])"), '30s tower maps must skip the rear walk');
  assert.ok(pacingSource.includes('enabledForScope:arc'), 'scope-effective entry arc state must be visible');
  assert.ok(pacingSource.includes('function smartScanEnabled(kind=maFarScope())'), 'smart scanning must be scope-aware');
  assert.ok(pacingSource.includes('const fine=!!far&&smartScanEnabled(far)'), 'tower maps must not fine-scan positions');
  assert.ok(!/if\(tqStandStill\(\)\)\{[\s\S]{0,400}isValidRange\(\)/.test(range), 'main player must cast from the 310 band, not the native class range');
  assert.match(range, /if\(tqStandStill\(\)\)\{[\s\S]{0,800}ST\.lastReason='standing_still';[\s\S]{0,300}fastCast\(r\);return;/);
  assert.match(range, /W\.KVPV_MOVE_ATTACK\?\.beginRingRecovery\?\.\(\)/);
  assert.match(range, /ST\.lastReason='ring_recovery_to_goal'/);
  assert.match(range, /ST\.ringRecoveryAt>=1200&&Math\.abs\(d-ST\.ringRecoveryDistance\)<0\.5/);
  assert.match(range, /ST\.lastReason='ring_recovery_reissue'/);
  assert.match(range, /function castReady\(\)\{\s*const r=role\(\);/);
  assert.match(range, /ST\.castBlock='cannot_fight'/);
  assert.match(range, /ST\.castBlock='positioning'/);
  assert.match(range, /ST\.castBlock=goal===null\?'no_ring_goal':'distance_'/);
  assert.match(range, /positioning:ST\.positioning,castBlock:ST\.castBlock,ringRecovery:/);
  assert.match(range, /if\(tqStandStill\(\)\)return false;/);
  const keeper = read('esm/modules/09-range-keeper310.mjs');
  assert.match(keeper, /function farStandStill\(scope\)\{\s*return \['THIEN'\+'_QUAN','LINH'\+'_LUNG','PHU'\+'_VAN'\]\.includes\(scope\?\.kind\)&&\s*W\.KVPV_MOVE_ATTACK\?\.standStill\?\.\(\)===true;\s*\}/);
  assert.match(keeper, /W\.KVPV_MOVE_ATTACK\?\.ringRecovery\?\.\(\)!==true/);
  assert.match(keeper, /if\(safe&&farStandStill\(scope\)&&W\.KVPV_MOVE_ATTACK\?\.ringRecovery\?\.\(\)===true\)\{[\s\S]{0,500}Math\.abs\(dWay-recGoal\)<=0\.001[\s\S]{0,200}ringRecoveryPasses\+\+;return native\.apply\(this,\[x,y,\.\.\.rest\]\);[\s\S]{0,120}\}/);
  assert.match(keeper, /S\.reason='ring_recovery_owner';return;/);
  assert.match(keeper, /scopeSampleAgeMs:S\.lastScopeAt\?Date\.now\(\)-S\.lastScopeAt:null,blockedApproaches,ringRecoveryPasses,ringRecoveryHolds,moveGuard:!!hook\}/);
  assert.match(read('esm/modules/84-basic310-universal.mjs'), /W\.KVPV_MOVE_ATTACK\?\.standStill\?\.\(\)===true&&W\.KVPV_MOVE_ATTACK\?\.ringRecovery\?\.\(\)!==true\)\{S\.reason='stand_still_scope';return;\}/);
  const modes = read('esm/modules/09-modes.mjs');
  assert.match(modes, /farStandStill&&W\.KVPV_MOVE_ATTACK\?\.ringRecovery\?\.\(\)!==true/);
  assert.match(modes, /if\(W\.KVPV_MOVE_ATTACK\?\.ringRecovery\?\.\(\)===true&&\s*Number\.isFinite\(goal\)&&Math\.abs\(dWay-goal\)<=0\.001\)\{\s*farRingRecoveryPasses\+\+;log\('TQ-STAND','radial recovery waypoint'\);\s*return native\.apply\(this,\[x,y,\.\.\.args\]\);\s*\}/);
  assert.match(modes, /farTargetSearches,farForcedKey:lastFarForcedKey,farRingRecoveryPasses,/);
});

test('all three far-ring bosses stand still on their exact fixed goal and never orbit', () => {
  for (const kind of ['THIEN_QUAN', 'LINH_LUNG', 'PHU_VAN']) {
    const expectedGoal = kind === 'THIEN_QUAN' ? 306 : 307;
    const { w } = installGlobals();
    const f = addBossFixture(w, expectedGoal);
    w.KVPV_FAR_SCOPE = { status: () => ({ kind }) };
    initialize();
    const policy = w.KVPV_MOVE_ATTACK;
    policy.configure({ resetSpots: true });
    policy.owner(true, expectedGoal);
    policy.sync();
    const status = policy.status();
    assert.equal(status.stillScope, kind);
    assert.deepEqual(status.stillScopes, ['THIEN_QUAN', 'LINH_LUNG', 'PHU_VAN']);
    assert.equal(status.spots.fineFarRing, true);
    assert.equal(status.spots.farRingArc, true);
    assert.equal(status.goal, expectedGoal);
    assert.equal(policy.allow(295), false, 'must never step inside the 300 band');
    assert.equal(policy.allow(300), false, 'only the fixed goal is accepted');
    assert.equal(policy.allow(305), false, 'standing still rejects the old ring');
    assert.equal(policy.allow(306), expectedGoal === 306, '306 belongs to Thiên Quan only');
    assert.equal(policy.allow(expectedGoal), true);
    assert.equal(f.moves.length, 0, 'a fixed standoff never issues its own waypoint');
    policy.configure({ smart: { fineFarRing: false }, resetSpots: true });
    const frozen = policy.status();
    assert.equal(frozen.spots.fineFarRing, false);
    assert.equal(frozen.reason, 'standing_still');
    assert.ok(frozen.skips.still_scope >= 1);
  }

  // A too-close still scope leaves the one radial recovery waypoint to the
  // range controller; the orbit must not add a second movement sender.
  {
    const { w } = installGlobals();
    const f = addBossFixture(w, 200);
    w.KVPV_FAR_SCOPE = { status: () => ({ kind: 'LINH_LUNG' }) };
    initialize();
    const policy = w.KVPV_MOVE_ATTACK;
    policy.configure({ resetSpots: true });
    policy.owner(true, 100);
    policy.sync();
    const status = policy.status();
    assert.equal(status.goal, 307);
    assert.equal(status.reason, 'waiting_ring_recovery');
    assert.equal(f.moves.length, 0, 'range-owned recovery must not be duplicated by the orbit');
  }

  // Re-enabling the orbit keeps the far ring but never walks a 45-degree
  // sector chord: that chord dips inside the band and ping-pongs with the
  // back-off, which is what looked like chaotic movement.
  const { w } = installGlobals();
  const f = addBossFixture(w, 305);
  w.KVPV_FAR_SCOPE = { status: () => ({ kind: 'LINH_LUNG' }) };
  initialize();
  const policy = w.KVPV_MOVE_ATTACK;
  policy.configure({ stillScopes: [], smart: { fineFarRing: false }, resetSpots: true });
  policy.owner(true, 305);
  policy.sync();
  const orbiting = policy.status();
  assert.equal(orbiting.stillScope, '');
  assert.ok(f.moves.length >= 1, 'the orbit walks again once it is re-enabled');
  assert.equal(orbiting.spots.farRingArc, false, 'fine arc is off; this is the legacy orbit path');
  assert.equal(orbiting.spots.target, -1, 'no sector target is chosen on a far-ring map');
  assert.equal(orbiting.spots.holding, false);
  assert.ok(['orbit_waypoint', 'reanchor'].includes(orbiting.reason), `unexpected reason ${orbiting.reason}`);

  // The list is configurable and validated.
  policy.configure({ stillScopes: ['LINH_LUNG'] });
  assert.deepEqual(policy.status().stillScopes, ['LINH_LUNG']);
  assert.throws(() => policy.configure({ stillScopes: ['OUTSIDE'] }), /stillScopes/);
  assert.throws(() => policy.configure({ stillScopes: 'THIEN_QUAN' }), /stillScopes/);
});
