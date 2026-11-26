import assert from 'node:assert/strict';
import test from 'node:test';
import { readFileSync } from 'node:fs';
import {
  BOSS_DODGE_DEFAULTS,
  bossDodgeLearnDelays,
  bossDodgeForecast,
  bossDodgeWaypoint,
  bossDodgeDecide
} from '../esm/modules/04-engine.mjs';

const engine = () => readFileSync(new URL('../esm/modules/04-engine.mjs', import.meta.url), 'utf8');
const MELEE = { off: true, goal: 240, min: 220, max: 260 };
const RING = { off: false, goal: 307, min: 300, max: 310 };

test('cast detection learns the cast->impact delay from matched 1012 markers', () => {
  const casts = [{ at: 1000, skillId: 9005 }, { at: 5000, skillId: 9005 }, { at: 9000, skillId: 9005 }];
  const impacts = [
    { at: 1600, marker: 90050000, damage: 120 },
    { at: 5600, marker: 90050000, damage: 120 },
    { at: 9600, marker: 90050000, damage: 120 }
  ];
  const learned = bossDodgeLearnDelays(casts, impacts);
  assert.equal(learned.length, 1);
  assert.equal(learned[0].skillId, 9005);
  assert.equal(learned[0].medianMs, 600);
  assert.equal(learned[0].samples, 3);
  assert.ok(learned[0].confidence >= 0.6);
  // A wrong-skill impact must never create a model (no fake pairing).
  assert.equal(bossDodgeLearnDelays([{ at: 0, skillId: 1 }], [{ at: 600, marker: 30000 }]).length, 0);
  // Duplicate cast packets must not inflate the sample count.
  const dup = bossDodgeLearnDelays(
    [{ at: 1000, skillId: 7 }, { at: 1050, skillId: 7 }, { at: 3000, skillId: 7 }],
    [{ at: 1600, marker: 70000 }, { at: 3600, marker: 70000 }]
  );
  assert.equal(dup[0].samples, 2);
});

test('jittery or unmatched timing is rejected instead of producing a forecast', () => {
  const casts = [{ at: 0, skillId: 1 }, { at: 1000, skillId: 1 }, { at: 2000, skillId: 1 }];
  const impacts = [{ at: 320, marker: 10000 }, { at: 1700, marker: 10000 }, { at: 2900, marker: 10000 }];
  // delays 320/700/900 -> ratio well beyond maxJitterRatio 0.30
  assert.equal(bossDodgeLearnDelays(casts, impacts).length, 0);
  // impacts that never follow a cast are not learned
  assert.equal(bossDodgeLearnDelays([], [{ at: 100, marker: 10000 }]).length, 0);
});

test('forecast only appears inside the lead window and before the learned impact', () => {
  const casts = [{ at: 1000, skillId: 9005 }];
  const learned = [{ skillId: 9005, medianMs: 600, samples: 3, confidence: 0.9 }];
  assert.equal(bossDodgeForecast(casts, learned, 1000), null, 'too early: eta 600 > lead 330');
  const soon = bossDodgeForecast(casts, learned, 1400);
  assert.ok(soon);
  assert.equal(soon.etaMs, 200);
  assert.equal(soon.source, 'boss-dodge-cast');
  assert.equal(soon.marker, 90050000);
  // startTqDodge()/v129RecordDodge()/TQ117.begin() read the legacy `at`/`eta`
  // field names, not `impactAt`/`etaMs`. The alias must be exact and finite.
  assert.equal(soon.at, soon.impactAt);
  assert.equal(soon.eta, soon.etaMs);
  assert.ok(Number.isFinite(soon.at), 'fore.at must be finite for impactAt/returnsAfter');
  assert.ok(Number.isFinite(soon.eta), 'fore.eta must be finite for the dodge log');
  assert.ok(Number.isFinite(soon.at + 400), 'returnsAfter must not become NaN');
  assert.ok(bossDodgeForecast(casts, learned, 1700), 'still inside stale window after impact');
  assert.equal(bossDodgeForecast(casts, learned, 6000), null, 'stale forecast discarded');
});

test('dodge is decided before impact and a cooldown blocks the immediate second one', () => {
  const learned = [{ skillId: 9005, medianMs: 600, samples: 3, confidence: 0.9 }];
  const now = 1400;
  const forecast = bossDodgeForecast([{ at: 1000, skillId: 9005 }], learned, now);
  const ctx = {
    now, forecast, player: { x: 0, y: 0 }, boss: { x: 240, y: 0 },
    farStandoffOff: true, farStandoff: MELEE, lastDodgeAt: -Infinity
  };
  const decision = bossDodgeDecide(ctx);
  assert.equal(decision.action, 'dodge');
  assert.ok(decision.etaMs > 0, 'must act before the impact lands');
  assert.ok(decision.waypoint && Number.isFinite(decision.waypoint.x));
  const blocked = bossDodgeDecide({ ...ctx, lastDodgeAt: now });
  assert.equal(blocked.action, 'wait');
  assert.equal(blocked.reason, 'cooldown');
  assert.equal(blocked.cooldownLeftMs, BOSS_DODGE_DEFAULTS.cooldownMs);
});

test('dodge waypoint stays in the melee band and never returns to the standing ring', () => {
  const melee = bossDodgeWaypoint({ x: 0, y: 0 }, { x: 240, y: 0 }, {
    farStandoffOff: true, farStandoff: MELEE, radial: 95, side: 120
  });
  const d = Math.hypot(melee.x - 240, melee.y);
  assert.ok(d >= MELEE.min - 1 && d <= MELEE.max + 1, `band distance ${d} must stay 220..260`);
  assert.ok(Math.abs(melee.y) > 50, 'the melee-band step must be side-dominant');
  assert.ok(d < 300, 'must not drift back to the retired 305 ring');
  // With the standoff restored on, the legacy bounded radial+side geometry stays.
  const ring = bossDodgeWaypoint({ x: 0, y: 0 }, { x: 305, y: 0 }, {
    farStandoffOff: false, farStandoff: RING, radial: 95, side: 120, maxBossDistance: 325
  });
  assert.ok(Math.hypot(ring.x - 305, ring.y) <= 326);
});

test('opt-out and missing/low-confidence signals are safe no-ops', () => {
  const base = { now: 1400, player: { x: 0, y: 0 }, boss: { x: 240, y: 0 },
    forecast: { etaMs: 200, confidence: 0.9 } };
  assert.equal(bossDodgeDecide({ ...base, config: { enabled: false } }).reason, 'disabled');
  assert.equal(bossDodgeDecide({ ...base, forecast: null }).reason, 'no_forecast');
  assert.equal(bossDodgeDecide({ ...base, forecast: { etaMs: 200, confidence: 0.2 } }).reason, 'low_confidence');
  assert.equal(bossDodgeDecide({ ...base, forecast: { etaMs: -300, confidence: 0.9 } }).reason, 'outside_window');
  assert.equal(bossDodgeDecide({ ...base, player: null }).reason, 'position_missing');
});

test('runtime wires cast hook, impact stream, band geometry, lease handoff and opt-out', () => {
  const src = engine();
  assert.match(src, /W\.KVPV_BOSS_DODGE=Object\.freeze/);
  assert.match(src, /function bdObserveCast/);
  assert.match(src, /bossDodgeLearnDelays\(BDS\.casts,BDS\.impacts,BDCFG\)/);
  assert.match(src, /KVPV_BOSS_DODGE\?\.observeImpact\?\./, '1012 markers feed the learner');
  assert.match(src, /KVPV_BOSS_DODGE\?\.forecast\?\.\(t\)/, 'forecast enters V12 arbitration');
  assert.match(src, /KVPV_BOSS_DODGE\?\.tick\?\.\(c,t\)/, 'cast hook is refreshed on each combat tick');
  assert.match(src, /KVPV_MOVE_ATTACK\?\.owner\?\.\(false\)/, 'dodge releases the range lease');
  assert.match(src, /KVPV_MOVE_ATTACK\?\.owner\?\.\(true,bdScope\(\)\.goal\)/, 'dodge restores the live goal');
  assert.match(src, /KVPV_FAR_STANDOFF\?\.goalFor\?\.\(kind\)/, 'bdScope resolves the scope-aware goal (TQ 306 / 307 others)');
  assert.match(src, /_begin:bdBegin,_finish:bdFinish/);
  assert.match(src, /stop\(\)\{BDCFG\.enabled=false;BDS\.enabled=false/);
  assert.match(src, /farOk=farScope\?\.inside===true&&\['THIEN_QUAN','LINH_LUNG','PHU_VAN'\]/,
    'far-ring maps are no longer blocked by the Tian Quan-only gate');
  assert.match(src, /if\(bdDodge\)\{/);
  assert.match(src, /const smartWaypoint=\(!bdDodge&&\(!basicCadence\|\|knownHazard\)\)/);
  // The retired standoff must stay opt-in only; dodge never configures it on.
  assert.doesNotMatch(src, /KVPV_FAR_STANDOFF\.configure\(\{enabled:\s*true\}\)/);
  // The mode-stopping latches must survive a dodge stop().
  assert.doesNotMatch(src, /BDS[^\n]*modeStopping/);
  assert.doesNotMatch(src, /BDS[^\n]*thStopping/);
});
