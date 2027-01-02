/*
 * KVPV read-only forensic reproduction harness.
 *
 * Two evidence classes:
 *   REAL-SOURCE - imports the current canonical createCombatDispatcher or
 *                 reads canonical source text/bundles; no game state involved.
 *   MODEL       - a faithful miniature of a documented source path, run with
 *                 mock timers/promises. A PASS proves the mechanism is
 *                 executable, NOT that it happened in a live game session.
 *
 * No production file is written. No native/game RPC is invoked. All "commands"
 * below are local strings in this harness.
 */
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { createRequire } from 'node:module';

const ROOT = path.resolve(fileURLToPath(new URL('../..', import.meta.url)));
const require = createRequire(import.meta.url);
const read = rel => fs.readFileSync(path.join(ROOT, rel), 'utf8');
const src = rel => read(rel).replace(/\r\n/g, '\n');
const results = [];

function record(id, mode, title, ok, detail) {
  results.push({ id, mode, title, ok, detail });
  console.log(`${ok ? 'PASS' : 'FAIL'} | ${id} | ${mode} | ${title} | ${detail}`);
}
function test(id, mode, title, fn) {
  try { fn(); record(id, mode, title, true, 'assertions satisfied'); }
  catch (e) { record(id, mode, title, false, String(e?.message ?? e)); }
}
async function testAsync(id, mode, title, fn) {
  try { await fn(); record(id, mode, title, true, 'assertions satisfied'); }
  catch (e) { record(id, mode, title, false, String(e?.message ?? e)); }
}
function sourceHas(id, title, file, checks) {
  test(id, 'REAL-SOURCE', title, () => {
    const text = src(file);
    for (const [label, re] of checks) assert.match(text, re, `${file}: ${label}`);
  });
}

// The dispatcher itself is imported from current canonical source.
globalThis.window ??= globalThis;
const { createCombatDispatcher } = await import(
  pathToFileURL(path.join(ROOT, 'esm/modules/02-scene.mjs')).href
);
function dispatcher(initial = 0) {
  let clock = initial;
  let ctx = 'ctx-1';
  const api = createCombatDispatcher({
    now: () => clock,
    context: () => ctx,
    settleMs: 250,
    ttlMs: 1200
  });
  return {
    api,
    at: t => { clock = t; },
    context: v => { ctx = v; },
    status: () => api.status()
  };
}

console.log('=== KVPV FORENSIC REPRODUCTION (read-only) ===');

/* ------------------------------------------------------------------ *
 * REAL-SOURCE: dispatcher mechanisms
 * ------------------------------------------------------------------ */

test('D-01', 'REAL-SOURCE', 'equal-priority incumbent starves newcomer until full TTL + settle', () => {
  const d = dispatcher();
  d.at(0); assert.equal(d.api.claim('A', 50), false);
  d.at(250); assert.equal(d.api.claim('A', 50), true);
  d.at(300); assert.equal(d.api.claim('B', 50), false);
  d.at(1451); assert.equal(d.api.claim('B', 50), false);
  d.at(1701); assert.equal(d.api.claim('B', 50), true);
  assert.equal(d.status().lanes.player.owner, 'B');
});

test('D-02', 'REAL-SOURCE', 'expired candidate no longer reuses stale firstSeen (inverted after P2-8)', () => {
  const d = dispatcher();
  d.at(0); assert.equal(d.api.claim('A', 50), false);
  d.at(200); assert.equal(d.api.claim('B', 50), false);
  d.at(1301); assert.equal(d.api.claim('A', 50), false);
  const rows = d.status().lanes.player.candidates;
  assert.equal(rows.find(r => r.sender === 'A').expiresInMs, 1200); // fresh lease from 1301
  assert.equal(rows.find(r => r.sender === 'B'), undefined); // P2-9: losing new candidate removed
  d.at(1551); assert.equal(d.api.claim('A', 50), true); // fresh firstSeen re-settles after 250ms

  const control = dispatcher();
  control.at(0); control.api.claim('A', 50);
  control.at(200); control.api.claim('B', 50);
  control.at(1201); control.status(); // pruning through status still works
  control.at(1301); assert.equal(control.api.claim('A', 50), false);
});

test('D-03', 'REAL-SOURCE', 'two forceClaim calls in one timestamp both succeed', () => {
  const d = dispatcher();
  d.at(0); d.api.claim('A', 50);
  d.at(250); assert.equal(d.api.claim('A', 50), true);
  d.at(260);
  assert.equal(d.api.forceClaim('B', 80), true);
  assert.equal(d.api.forceClaim('C', 90), true);
  assert.equal(d.status().lanes.player.owner, 'C');
  assert.equal(d.status().lanes.player.candidates.length, 3);
});

test('D-04', 'REAL-SOURCE', 'context change clears lanes but a previously admitted caller keeps its boolean', () => {
  const d = dispatcher();
  d.at(0); d.api.claim('A', 50);
  d.at(250); const admitted = d.api.claim('A', 50);
  assert.equal(admitted, true);
  d.context('ctx-2');
  const after = d.status();
  assert.deepEqual(after.lanes.player?.candidates ?? [], []);
  assert.equal(after.lanes.player?.owner ?? null, null);
  // The caller still holds `admitted === true`; no revoke API exists.
  assert.equal(Object.keys(d.api).includes('revalidate'), false);
  assert.equal(Object.keys(d.api).includes('revoke'), false);
});

test('D-05', 'REAL-SOURCE', 'failed claim leaves no newly created candidate (inverted after P2-9)', () => {
  const d = dispatcher();
  d.at(0); d.api.claim('A', 50);
  d.at(250); assert.equal(d.api.claim('A', 50), true);
  d.at(300); assert.equal(d.api.claim('B', 50), false);
  assert.equal(d.status().lanes.player.candidates.some(r => r.sender === 'B'), false);
  assert.equal(d.status().lanes.player.owner, 'A');
  d.at(600); assert.equal(d.api.claim('B', 50), false); // repeated failure must not accumulate
  assert.equal(d.status().lanes.player.candidates.some(r => r.sender === 'B'), false);

  const force = dispatcher();
  force.at(0); force.api.claim('A', 50);
  force.at(250); assert.equal(force.api.claim('A', 50), true);
  force.at(260); assert.equal(force.api.forceClaim('B', 10), false);
  assert.equal(force.status().lanes.player.candidates.some(r => r.sender === 'B'), false);
});

test('D-06', 'REAL-SOURCE', 'dead withdrawal returns false and creates no lane', () => {
  const d = dispatcher();
  assert.equal(d.api.withdraw('09-range-keeper310', 'player'), false);
  assert.equal(Object.hasOwn(d.status().lanes, 'player'), false);
});

test('DEAD-WITHDRAW-STATIC', 'REAL-SOURCE', '09-range-keeper310 no longer issues a dead dispatch withdrawal (P2-10)', () => {
  const text = src('esm/modules/09-range-keeper310.mjs');
  assert.equal(text.includes('withdrawDispatch'), false);
  assert.equal(text.includes("withdraw?.('09-range-keeper310')"), false);
  assert.match(text, /Không gọi claim\(\)/, 'module still documents no claim ownership');
});

test('D-07', 'REAL-SOURCE', 'movement lane can be reclaimed mid-move, but native moveTo sites serialize on mover.running() (P1-6)', () => {
  const d = dispatcher();
  d.at(0);
  assert.equal(d.api.forceClaim('08-far-ring-recovery', 90, 'movement'), true);
  const claims = ['08 radial lane claimed']; // dispatcher-only, no native command
  d.api.withdraw('08-far-ring-recovery', 'movement'); // source: 08:3812 (P1-6 candidate)
  d.at(250); // first claim after withdrawal must complete the 250 ms settle
  assert.equal(d.api.claim('84-basic310-universal', 50, 'movement'), false);
  d.at(500); // still below the 1800..2200 ms native move (08:3825)
  assert.equal(d.api.claim('84-basic310-universal', 50, 'movement'), true);
  claims.push('84 wins movement lane at 500ms');
  assert.equal(claims.length, 2);
  // Lane ownership alone does not prove a second native moveTo: see the
  // source-level mover.running() / standstill guards asserted below.
});

test('MOVE-RUNNING-GUARD-STATIC', 'REAL-SOURCE', 'movement senders block a second native moveTo while one is running (P1-6)', () => {
  const radial = src('esm/modules/08-range-evidence.mjs');
  assert.match(radial, /r\.m\.stop\?\.\(\);r\.m\.moveTo\(/, '08 stops its own waypoint before a new moveTo');
  assert.match(radial, /ST\.ownMove=true;try\{r\.m\.stop\?\.\(\);try\{W\.KVPV_ATTRIBUTION\?\.record\?\.\(\{kind:'move\.request',module:'08-range-evidence',reason:'[^']+',result:'moveTo'\}\);\}catch\(_\)\{\}r\.m\.moveTo\(/,
    '08 radial/centre waypoints are serialized');

  const basic = src('esm/modules/84-basic310-universal.mjs');
  // Ordinary path still serializes on orbit + 3000ms throttle + running();
  // the bounded stallEscape (>=1200ms still off-ring, sampled outside the
  // orbit gate the controller itself leases) stops a wedged path first.
  assert.match(basic, /stallEscape\|\|\(W\.KVPV_MOVE_ATTACK\?\.orbitActive\?\.\(\)!==true&&Date\.now\(\)-S\.lastMoveAt>=\d+&&mover\.running\?\.\(\)!==true\)/,
    '84 ordinary move gate: orbit + throttle + running()');
  assert.match(basic, /stallNow-S\.moveStall\.at>=1200[\s\S]*?if\(stallEscape&&mover\.running\?\.\(\)===true\)\{try\{mover\.stop\?\.\(\);[\s\S]*?mover\.moveTo\(x,y\)/,
    '84 stall escape stops wedged path before moveTo');

  const beast = src('esm/modules/23-beast-island.mjs');
  // Ordinary path still serializes on orbit + 800ms throttle; the >=1200ms
  // stall sample runs outside the orbit gate (23 leases the orbit itself,
  // so the old gate made watchdog + moveTo dead code) and the escape stops
  // a wedged path before re-issuing. A running path with a moving actor
  // is never interrupted.
  assert.match(beast, /stallEscape\|\|\(ma\?\.orbitActive\?\.\(\)!==true&&Date\.now\(\)-B\.lastMove>=800\)/,
    '23 move gate: escape or orbit + 800ms throttle');
  assert.match(beast, /stallNow-B\.stall\.at>=1200[\s\S]*?if\(mover\.running\?\.\(\)===true&&!stallEscape\)\{[\s\S]*?\}else\{[\s\S]*?mover\.stop\?\.\(\);[\s\S]*?mover\.moveTo\(b\.x\+mx\*310,/,
    '23 escape stops wedged path before moveTo, live path untouched');

  const speedOnly71 = src('esm/modules/71-kiem-khieu-basic.mjs');
  const speedOnlyCombat = src('esm/modules/09-combat-engine.mjs');
  assert.equal(/\.moveTo\(/.test(speedOnly71), false, '71 only applies a speed boost');
  assert.equal(/\.moveTo\(/.test(speedOnlyCombat), false, '09-combat only applies a speed boost');

  const modes = src('esm/modules/09-modes.mjs');
  assert.match(modes, /farStandStill&&!ringRec&&eligibleTarget/, 'standstill blocks native inward waypoints');
  assert.match(modes, /blocked native movement/, 'standstill block is observable');
});

test('D-08', 'REAL-SOURCE', 'frozen dispatcher surface has no token/revoke/generation', () => {
  const keys = Object.keys(dispatcher().api).sort();
  assert.deepEqual(keys, ['claim', 'forceClaim', 'reset', 'status', 'withdraw']);
  sourceHas('D-08b', 'frozen surface at 02-scene.mjs:161', 'esm/modules/02-scene.mjs', [
    ['Object.freeze', /return Object\.freeze\(\{claim,forceClaim,withdraw,status,reset\}\)/]
  ]);
});

test('DISPATCH-PRUNE-STATIC', 'REAL-SOURCE', 'dispatcher prunes expired candidates before reading previous (P2-8)', () => {
  const text = src('esm/modules/02-scene.mjs');
  // claim/forceClaim deduped into claimLane (cleanup 02-scene); the shared
  // body must still prune expired candidates before reading previous.
  const body = text.slice(text.indexOf('function claimLane('), text.indexOf('function withdraw('));
  assert.match(body, /const at=now\(\),lane=laneFor\(channel\);select\(lane,at\);const previous=/, 'claimLane prunes before previous');
});

test('HOOK-DEDUPE-STATIC', 'REAL-SOURCE', 'TQ focus hooks deduped by identity before push (P3-13)', () => {
  assert.match(src('esm/modules/16-phu-van-th.mjs'), /__kvpvPhuVan/);
  assert.match(src('esm/modules/17-linh-lung-th.mjs'), /if\(hooks\.indexOf\(focusHook\)<0\)hooks\.push\(focusHook\);/);
  const rune = src('esm/modules/25-rune-boss.mjs');
  assert.match(rune, /const focusHook=\(\)=>\{if\(!focusOff\(\)&&S\.focusPaused\)\{S\.focusPaused=false;start\(\);\}\};/);
  assert.match(rune, /__kvpvRuneBoss/);
});

test('REARM-STATIC', 'REAL-SOURCE', '84/71 scheduleTick re-arms when timer is null at same pollMs (P2-12)', () => {
  for (const file of ['esm/modules/84-basic310-universal.mjs', 'esm/modules/71-kiem-khieu-basic.mjs']) {
    const text = src(file);
    const start = text.indexOf('function scheduleTick(ms){');
    const body = text.slice(start, text.indexOf('function tick', start));
    assert.ok(start >= 0, `${file}: scheduleTick located`);
    assert.match(body, /if\(S\.timer===null\)\{S\.pollMs=ms;S\.timer=\(/, `${file}: null timer re-arms`);
    assert.match(body, /if\(S\.pollMs===ms\)return;/, `${file}: unchanged live poll is a no-op`);
    assert.equal(body.includes('S.timer===null||S.pollMs===ms'), false, `${file}: combined early return removed`);
  }
});

test('P1-6-RUNTIME-GUARD-STATIC', 'REAL-SOURCE', '08 defers centre waypoint while native move is running; radial recovery stays live (P1-6 runtime)', () => {
  const text = src('esm/modules/08-range-evidence.mjs');
  const radialStart = text.indexOf('function recoverFarRing(');
  const radial = text.slice(radialStart, text.indexOf('function centreBossKey', radialStart));
  assert.match(text, /near\(d,goal,CFG\.tolerance\)&&distXY\(ST\.moveGoal\.x,ST\.moveGoal\.y,x,y\)<15/,
    'positioning in-progress guard only applies inside the ring band');
  assert.match(text, /const TQ_CAST_BAND=7;/, 'cast acceptance is separate from 305 settle (304.5..312 while correcting; 310 cap froze cast at 310.5..312)');
  assert.match(text, /const recoverAngle=farRecover\s*\?degRad\(\(recoverRetries%2\?1:-1\)\*minNum\(45,15\+recoverRetries\*15\)\)/, 'far-ring recovery uses an angled waypoint from the first attempt');
  assert.doesNotMatch(text, /const tower=.*\?5:0/, 'no second tower offset: all far rings stand 305');

  const tapStart = text.indexOf('function centreTapTick(');
  const tap = text.slice(tapStart, text.indexOf('function stop(', tapStart));
  assert.match(tap, /if\(r\.m\?\.running\?\.\(\)===true&&!forceExit&&!tapTimedOut\)\{/, 'centre tap defers while a native move is in flight, timeout excepted');
  assert.match(tap, /setReason\('centre_tap_native_move_in_flight'\);return true;/);
  assert.ok(tap.indexOf('centre_tap_native_move_in_flight') < tap.indexOf('forceClaim?.(\'08-centre-tap\''), 'tap guard runs before claim');

});

test('TOWER-GOAL-STATIC', 'REAL-SOURCE', 'all far rings stand exactly 310 and 09-modes uses scoped goal', () => {
  const scope = src('esm/modules/00-far-scope.mjs');
  assert.match(scope, /function goalFor\(kind\)\{/, 'goalFor accepts scope kind');
  assert.match(scope, /const FAR_STANDOFF_GOAL=310,FAR_STANDOFF_MIN=310,FAR_STANDOFF_MAX=310;/, 'single 310 point'); assert.doesNotMatch(scope, /FAR_STANDOFF_GOAL-5/, 'no per-map offset');
  const modes = src('esm/modules/09-modes.mjs');
  assert.match(modes, /farGoal\(kind,310\)/, 'standstill guard uses scoped 310 goal');
});

test('ACK-SCOPE-STATIC', 'REAL-SOURCE', 'waitAck uses owner-scoped listener and single-shot finish (BUG-11)', () => {
  // 04-engine.mjs was deleted; its sendAndWait helper lives on as waitAck in
  // 79-mathan-rage.mjs, the only remaining ACK waiter on event 6365.
  const engine = src('esm/modules/79-mathan-rage.mjs');
  const start = engine.indexOf('function waitAck(event,timeout,send){');
  assert.ok(start >= 0, 'waitAck located');
  const body = engine.slice(start, start + 1800);
  assert.match(body, /const token=\{\};\s*let done=false,timer;/, 'unique listener owner and done guard');
  assert.match(body, /if\(done\)return;done=true;cleanup\(\);resolve\(result\);/, 'single-shot resolution');
  assert.match(body, /notify\.on\(event,token,onEvent\)/, 'listener registered before send');
  assert.match(body, /notify\.off\(event,token,onEvent\)/, 'listener removed in cleanup');
  assert.match(body, /send\(\);\s*\}catch\(e\)\{finish\(\{acked:false/, 'send failure resolves the promise');
  assert.ok(body.indexOf('notify.on(event,token,onEvent)') < body.indexOf('send();', body.indexOf('notify.on(event,token,onEvent)')), 'listener registered before send call');
  const events = [...new Set([...engine.matchAll(/waitAck\((\d+)/g)].map(m => m[1]))].sort();
  assert.deepEqual(events, ['6365'], 'only one ACK event code uses this helper');
  // Payload correlation is still absent: onEvent ignores its argument. Keep
  // BUG-11 POSSIBLE until a native trace shows an unrelated ACK on these codes.
});

test('SCHEDULER-SYNC-STATIC', 'REAL-SOURCE', 'scheduler callbacks remain synchronous (BUG-12)', () => {
  // The 04-engine unified scheduler is gone; __KVPV29.every in 03-daily-core
  // is now a thin wrapper over the shared timer API. The invariant is the
  // same: interval callbacks are synchronous, never awaited by the scheduler.
  const engine = src('esm/modules/03-daily-core.mjs');
  assert.match(engine, /every\(fn,ms\)\{[\s\S]{0,200}return timers\.setInterval\(fn,Math\.max\(1000,Number\(ms\)\|\|1000\)\);}/,
    'every() forwards the callback synchronously to setInterval');
  for (const match of engine.matchAll(/__KVPV29\.every\(/g)) {
    const window = engine.slice(match.index, match.index + 200);
    assert.equal(/\basync\b/.test(window), false, `async callback near offset ${match.index}`);
  }
  assert.equal(/slot\.callback/.test(engine), false, 'unified scheduler slot dispatch stays deleted');
  // No awaitable callback is registered today; the non-awaited call is inert.
});

test('P2-11-STATIC', 'REAL-SOURCE', '81 PvP module removed with the PvP cast stack (P2-11 superseded)', () => {
  // 81-tranh-ba-tu-phuong-pvp.mjs was deleted when all PvP cast modules were
  // removed; pin the removal so the dispatch-withdrawal surface stays gone.
  assert.equal(fs.existsSync(path.join(ROOT, 'esm/modules/81-tranh-ba-tu-phuong-pvp.mjs')), false,
    '81 PvP module file is absent');
  assert.equal(src('esm/manifest.json').includes('81-tranh-ba-tu-phuong-pvp'), false,
    '81 PvP module is not registered in the manifest');
});

test('DISPATCH-CLAIM-CLEANUP-STATIC', 'REAL-SOURCE', 'dispatcher drops only losing newly created candidates (P2-9)', () => {
  const text = src('esm/modules/02-scene.mjs');
  const body = text.slice(text.indexOf('function claimLane('), text.indexOf('function withdraw('));
  assert.match(body, /const won=select\(lane,at\)===sender;/, 'verdict captured');
  assert.match(body, /if\(!won&&!previous\)lane\.candidates\.delete\(sender\);/, 'new loser removed');
  assert.match(body, /if\(!won\)return false;/, 'losing verdict preserved');
  assert.match(body, /return at-lane\.ownerSince>=settleMs;/, 'claim settle gate preserved');
  assert.match(body, /if\(force\)\{lane\.ownerSince=at-settleMs;/, 'forceClaim bypass preserved');
});

/* ------------------------------------------------------------------ *
 * REAL-SOURCE: structural conditions cited by the older reports
 * ------------------------------------------------------------------ */

test('RC-08-STATIC', 'REAL-SOURCE', '04-engine quest-feed executor removed; busy flag still reset in finally (RC-08)', () => {
  // The 04-engine execute(op) quest-feed executor was deleted with the whole
  // module; pin the removal so the unguarded executor surface stays gone,
  // and pin the surviving invariant in its successor: 21-quick-use sets
  // S.busy before the native call and resets it in finally.
  assert.equal(fs.existsSync(path.join(ROOT, 'esm/modules/04-engine.mjs')), false,
    '04-engine module file is absent');
  assert.equal(src('esm/manifest.json').includes('04-engine'), false,
    '04-engine is not registered in the manifest');
  const text = src('esm/modules/21-quick-use.mjs');
  const busy = text.indexOf('S.busy=true');
  const tryAt = text.indexOf('try{popup._M_0();}', busy);
  const fin = text.indexOf('finally{S.busy=false;}', tryAt);
  assert.ok(busy >= 0 && tryAt > busy && fin > tryAt,
    'busy=true -> try native call -> finally busy=false ordering');
});

test('Skill Package-STATIC', 'REAL-SOURCE', 'Skill Package start validates goal before publishing running flag (P0-2)', () => {
  const text = src('esm/modules/08-range-evidence.mjs');
  const start = text.indexOf("function start(mode='STRICT')");
  assert.ok(start >= 0, 'Skill Package start located');
  const body = text.slice(start, start + 420);
  const guard = body.indexOf('if(CFG.goal>600)throw');
  const flag = body.indexOf('W.KVPV_SKILL_PACKAGE_PLAYER_RUNNING=true');
  assert.ok(guard >= 0 && flag > guard, 'goal validation must precede running flag');
});

sourceHas('RC-01-STATIC', 'interrupted captured before await at 31-four-async-scans.mjs:152-164',
  'esm/modules/31-four-async-scans.mjs', [
    ['capture', /const interrupted=__getKVPV2\(\)\?\.manual===true/],
    ['await', /const observed=await adapter\.inspect\(\);/],
    ['late read', /if\(interrupted\)\{/]
  ]);

test('RC-02-STATIC', 'REAL-SOURCE', 'four-scans stop() does not clear busy or pending', () => {
  const text = src('esm/modules/31-four-async-scans.mjs');
  const start = text.indexOf('function stop(){enabled=false;generation++');
  const body = text.slice(start, start + 260);
  assert.ok(body.includes('generation++') && body.includes('clearInterval'));
  assert.equal(/lane\.busy\s*=/.test(body), false);
  assert.equal(/lane\.pending\s*=/.test(body), false);
});

test('RC-04-STATIC', 'REAL-SOURCE', 'radar latches R.key only after a real executor result (inverted after P1-4)', () => {
  const text = src('esm/modules/31-map-task-radar.mjs');
  const start = text.indexOf('function dispatch(options={})');
  const body = text.slice(start, start + 3800);
  assert.match(text, /return \{action:'none',reason:'no_verified_executor'\}/); // runGeneric :278
  assert.match(body, /if\(result\?\.action!=='none'&&result\?\.action!=='error'\)R\.key=key;/); // gated latch
  assert.match(body, /R\.lastAt=now;R\.route=/); // diagnostics preserved
  assert.match(body, /if\(options\.force!==true&&key===R\.key\)/); // :299
});

test('LIFE-STATIC-1', 'REAL-SOURCE', '43-context-brain stops old autoPve before re-arming at init (inverted after P0-3)', () => {
  const text = src('esm/modules/43-context-brain.mjs');
  const start = text.indexOf('export function initialize()');
  const head = text.slice(start, start + 900);
  assert.match(head, /KVPV_CONTEXT_BRAIN/, 'old global is inspected');
  assert.match(head, /stopAutoPve\?\.\(\)/, 'old autoPve is stopped before new closure');
  assert.match(text, /autoPve\.timer=schedule\(autoPveTick,1000\)/);
  assert.match(text, /initializeAutoPve\(\);/);
});

test('LIFE-STATIC-2', 'REAL-SOURCE', '31-map-task-radar and 00-skill-async-observer DO stop previous instance (old claim rejected)', () => {
  assert.match(src('esm/modules/31-map-task-radar.mjs'), /old=\_\_getKVPV5\(\),carry=old\?\._handoff\?\.\(\);old\?\.stop\?\.\(\);/);
  assert.match(src('esm/modules/00-skill-async-observer.mjs'), /const W=window,old=__getKVPV0\(\);old\?\.stop\?\.\(\);/);
});

test('LIFE-STATIC-3', 'REAL-SOURCE', 'build.cjs prepareUpdate stop-list omits the five audited controllers', () => {
  const text = src('build.cjs');
  const start = text.indexOf('const prepareUpdateFor=');
  const body = text.slice(start, text.indexOf('function makeBundle', start));
  assert.match(body, /W\.KVPV_SKILL_PACKAGE_PLAYER\?\.stop\?\.\('user'\)/);
  for (const name of ['KVPV_TQ_AUTO_CONTROL', 'KVPV_LINHLUNG_TH', 'KVPV_MAP_TASK_RADAR', 'KVPV_SKILL_ASYNC_OBSERVER', 'KVPV_CONTEXT_BRAIN'])
    assert.equal(body.includes(name), false, `stop-list omits ${name}`);
});

test('LIFE-STATIC-4', 'REAL-SOURCE', '43-context-brain is bootstrap; 11/17/31/00 are dashboard-selectable', () => {
  const catalog = require(path.join(ROOT, 'live/runtime-bundles.cjs')).moduleCatalog(ROOT);
  assert.ok(catalog.bootstrap.includes('43-context-brain.js'), '43 is bootstrap');
  for (const name of ['11-auto-tianquan.js', '17-linh-lung-th.js', '31-map-task-radar.js', '00-skill-async-observer.js'])
    assert.equal(catalog.bootstrap.includes(name), false, `${name} is not bootstrap`);
});

test('LIFE-STATIC-5', 'REAL-SOURCE', '72-desktop-control only installs a module when its API is missing', () => {
  const text = src('esm/modules/72-desktop-control.mjs');
  const start = text.indexOf('function receive(rows)');
  const body = text.slice(start);
  assert.match(body, /const missing=\(\)=>apis\.some\(api=>!api\);/, 'only a missing global counts as not installed (stop-less read-only APIs are valid)');
  assert.match(body, /operation='install '\+file;\s*try\{withAttr\(file,'install',install\);}/, 'install is wrapped so one module throw cannot kill boot');
});

test('LIFE-STATIC-6', 'REAL-SOURCE', '11/17 stop previous instance before re-init (P1-5)', () => {
  for (const [file, globalName] of [
    ['esm/modules/11-auto-tianquan.mjs', 'KVPV_TQ_AUTO_CONTROL'],
    ['esm/modules/17-linh-lung-th.mjs', 'KVPV_LINHLUNG_TH']
  ]) {
    const text = src(file);
    const start = text.indexOf('export function initialize()');
    assert.ok(start >= 0, `${file}: initialize() located`);
    const head = text.slice(start, start + 700);
    assert.ok(head.includes(globalName), `${file}: old global inspected`);
    assert.match(head, /old\?\.stop\?\.\([^)]*\)/, `${file}: old instance stopped`);
  }
});

test('SCAN-STATIC', 'REAL-SOURCE', 'no requestAnimationFrame in canonical modules', () => {
  const dir = path.join(ROOT, 'esm/modules');
  const hits = fs.readdirSync(dir).filter(f => f.endsWith('.mjs'))
    .filter(f => /requestAnimationFrame/.test(fs.readFileSync(path.join(dir, f), 'utf8')));
  assert.deepEqual(hits, []);
});

/* ------------------------------------------------------------------ *
 * MODEL: mechanisms with mock timers/promises (never game commands)
 * ------------------------------------------------------------------ */

await testAsync('T-01', 'MODEL', 'exception before try/finally leaves ST.busy stuck', async () => {
  const ST = { busy: false, pending: null };
  const execute = async () => {
    if (!valid() || ST.busy) return;
    ST.busy = true;
    const b = bag(); // throws, exactly as the pre-try native read at 04-engine:32994
    if (b) b.getItemCountById?.();
    ST.pending = { phase: 'waiting' };
    try { await Promise.resolve(); }
    catch (_) { /* halt */ }
    finally { ST.pending = null; ST.busy = false; }
  };
  function valid() { return true; }
  function bag() { throw new Error('mock native getter throw'); }
  await execute().catch(() => {}); // harness catch keeps the runner alive; production caller uses void execute(op)
  assert.equal(ST.busy, true, 'finally was skipped');
  assert.equal(ST.pending, null, 'pending was never created');
});

await testAsync('T-10', 'MODEL', 'try around native pre-read releases ST.busy after getter throw (P0-1)', async () => {
  const ST = { busy: false, pending: null, halted: false };
  const execute = async () => {
    if (!valid() || ST.busy) return;
    ST.busy = true;
    try {
      const b = bag();
      if (b) b.getItemCountById?.();
      ST.pending = { phase: 'waiting' };
      await Promise.resolve();
    } catch (_) { ST.halted = true; }
    finally { ST.pending = null; ST.busy = false; }
  };
  function valid() { return true; }
  function bag() { throw new Error('mock native getter throw'); }
  await execute();
  assert.equal(ST.halted, true, 'catch ran');
  assert.equal(ST.busy, false, 'finally released busy');
  assert.equal(ST.pending, null, 'finally cleared pending');
});

await testAsync('T-12', 'MODEL', 'stopAutoPve before re-init leaves one live timer (P0-3)', async () => {
  let liveTimers = 0;
  let oldApi = null;
  function init() {
    const old = oldApi;
    if (old) old.stopAutoPve(); // source: 43-context-brain.mjs initialize()
    const api = {
      stopAutoPve() { liveTimers--; oldApi = null; },
      arm() { liveTimers++; oldApi = api; }
    };
    api.arm();
    return api;
  }
  init();
  assert.equal(liveTimers, 1);
  init(); // live patch bootstrap re-init
  assert.equal(liveTimers, 1, 'old timer was stopped before new one armed');
});

await testAsync('T-13', 'MODEL', 'no_verified_executor no longer latches radar key (P1-4)', async () => {
  const R = { key: '', busy: false, reason: '' };
  const dispatch = result => {
    R.busy = true;
    try {
      if (result?.action !== 'none' && result?.action !== 'error') R.key = 'map:42';
      R.reason = result.reason;
    } finally { R.busy = false; }
  };
  dispatch({ action: 'none', reason: 'no_verified_executor' });
  assert.equal(R.key, '', 'key not latched without executor');
  const next = () => R.key === 'map:42' ? 'blocked' : 'dispatched';
  assert.equal(next(), 'dispatched');
});

await testAsync('T-14', 'MODEL', 'old.stop before re-init prevents duplicate timer/hook (P1-5)', async () => {
  let live = 0;
  let hooks = 0;
  let oldApi = null;
  function init() {
    const old = oldApi;
    if (old) old.stop();
    const api = {
      stop() { live--; hooks--; oldApi = null; },
      arm() { live++; hooks++; oldApi = api; }
    };
    api.arm();
    return api;
  }
  init();
  assert.equal(live, 1);
  assert.equal(hooks, 1);
  init();
  assert.equal(live, 1, 'no duplicate timer');
  assert.equal(hooks, 1, 'no duplicate hook');
});

await testAsync('T-02', 'MODEL', 'stop during await then restart loses one scan because busy survives', async () => {
  let enabled = true, generation = 0;
  const lanes = { tui: { busy: false } };
  const token = generation;
  const scan = async () => {
    if (!enabled || lanes.tui.busy) return 'skipped:busy';
    lanes.tui.busy = true;
    try {
      await Promise.resolve(); // mock adapter.inspect()
      if (!enabled || token !== generation) return 'aborted:generation';
      return 'executed';
    } finally { lanes.tui.busy = false; } // source :193
  };
  const stop = () => { enabled = false; generation++; /* timers cleared, busy not cleared */ };
  const start = () => { enabled = true; };
  const first = scan();
  stop(); start();
  const second = await scan();
  assert.equal(second, 'skipped:busy');
  assert.equal(await first, 'aborted:generation');
  assert.equal(lanes.tui.busy, false); // finally in the old continuation
});

await testAsync('T-03', 'MODEL', 'execute failure leaves pending latch visible through _handoff', async () => {
  let enabled = true, generation = 0;
  const lane = { busy: false, pending: null, reason: '' };
  const adapter = {
    inspect: async () => ({ tasks: [{ key: 'mock-task' }] }),
    confirm: async () => false,
    execute: async () => { throw new Error('mock executor failure'); }
  };
  const scan = async () => {
    lane.busy = true;
    const token = generation;
    try {
      await adapter.inspect();
      if (!enabled || token !== generation) return;
      lane.pending = { key: 'mock-task', action: 'local-mock', at: 0 };
      try { await adapter.execute('mock-task', {}); }
      catch (e) { lane.reason = 'action_error_pending_no_retry'; }
    } finally { lane.busy = false; }
  };
  await scan();
  assert.deepEqual(lane.pending, { key: 'mock-task', action: 'local-mock', at: 0 });
  assert.equal(lane.reason, 'action_error_pending_no_retry');
});

await testAsync('T-04', 'MODEL', 'interrupted snapshot captured before await is reused after gate closes', async () => {
  let gateOpen = false;
  const interrupted = gateOpen; // source: 31-four-async-scans.mjs:152-154
  await Promise.resolve();
  gateOpen = true; // T1: user UI / EVENT_PRIORITY.hold()
  let issued = false;
  if (interrupted) { /* would yield */ } else { issued = true; } // source :179
  assert.equal(issued, true, 'stale snapshot allowed the mock action');
});

test('T-05', 'MODEL', 'radar no_executor result still latches key and blocks the next tick', () => {
  const R = { key: '', busy: false, reason: '' };
  const needsSameKeyRecovery = key => key.startsWith('scope:'); // map:* keys are never recoverable
  const dispatch = result => {
    if (R.busy) return;
    R.busy = true;
    try {
      // result.action === 'none' / reason 'no_verified_executor' (source :278)
      R.key = 'map:42'; // source :316, unconditional
      R.reason = result.reason;
    } finally { R.busy = false; }
  };
  dispatch({ action: 'none', reason: 'no_verified_executor' });
  const next = () => {
    if (R.key === 'map:42') {
      if (!needsSameKeyRecovery(R.key)) { R.reason = 'already_entered'; return 'blocked'; }
    }
    return 'dispatched';
  };
  assert.equal(next(), 'blocked');
  assert.equal(R.reason, 'already_entered');
});

test('T-06', 'MODEL', 'second initialize leaves first timer and hook alive; old callback overwrites new state', () => {
  const intervals = [];
  const hooks = [];
  const shared = { owner: null }; // one window-level state, as in W.KVPV_*
  function makeInstance(label) {
    let timer = null, hook = null, localEnabled = true;
    const arm = () => {
      timer = { label, callback: () => { shared.owner = label; } };
      intervals.push(timer);
      hook = () => { shared.owner = label; };
      hooks.push(hook);
    };
    arm(); // source: 17:158 / 43:323
    shared.owner = label;
    return { timer, hook, localEnabled };
  }
  const first = makeInstance('old');
  const second = makeInstance('new'); // no old.stop() in 17:158 / 43:323
  assert.equal(intervals.length, 2);
  assert.equal(hooks.length, 2);
  shared.owner = 'new';
  first.timer.callback(); // stale callback from previous generation
  assert.equal(shared.owner, 'old', 'stale callback overwrote newer state');
});

await testAsync('T-07', 'MODEL', 'stop during pending async write, restart, then old promise writes stale value', async () => {
  const shared = { KVPV_PLAYER_ASK_OPEN: false };
  let resolveWrite;
  async function writeOld() {
    await new Promise(r => { resolveWrite = r; });
    shared.KVPV_PLAYER_ASK_OPEN = true; // old continuation writes after context changed
  }
  writeOld();
  shared.KVPV_PLAYER_ASK_OPEN = false; // stop()/watchdog reset at 09-modes:676
  shared.KVPV_PLAYER_ASK_OPEN = false; // new instance start
  resolveWrite();
  await Promise.resolve();
  assert.equal(shared.KVPV_PLAYER_ASK_OPEN, true, 'stale writer won');
});

test('T-08', 'MODEL', 'two writers race on shared Skill Package flag; single writer with no map reset can stay true', () => {
  const W = { KVPV_SKILL_PACKAGE_PLAYER_RUNNING: false };
  // start(): sets true at 08:3703 before the CFG.goal>600 throw at 08:3705
  const start = goal => { W.KVPV_SKILL_PACKAGE_PLAYER_RUNNING = true; if (goal > 600) throw new Error('danger range'); };
  assert.throws(() => start(700));
  assert.equal(W.KVPV_SKILL_PACKAGE_PLAYER_RUNNING, true, 'failed start left flag set');
  // 71:231 and 84:80 both yield while this stale flag is true.
  const yields71 = W.KVPV_SKILL_PACKAGE_PLAYER_RUNNING === true;
  const yields84 = W.KVPV_SKILL_PACKAGE_PLAYER_RUNNING === true;
  assert.equal(yields71 && yields84, true);
});

test('T-09', 'MODEL', 'guard without generation check can admit two senders in one turn', () => {
  const admitted = [];
  let owner = null;
  const forceClaim = (sender, priority) => {
    if (priority > (owner?.priority ?? -1)) owner = { sender, priority };
    admitted.push(sender);
    return true; // 02-scene.mjs:127-129: each call verifies only itself
  };
  forceClaim('B', 80);
  forceClaim('C', 90);
  assert.deepEqual(admitted, ['B', 'C']);
  assert.equal(owner.sender, 'C');
});

/* ------------------------------------------------------------------ */

const failed = results.filter(r => !r.ok);
console.log('=== SUMMARY ===');
console.log(`TOTAL=${results.length} PASS=${results.length - failed.length} FAIL=${failed.length}`);
if (failed.length) {
  console.log('FAILED: ' + failed.map(r => r.id).join(', '));
  process.exitCode = 1;
}
