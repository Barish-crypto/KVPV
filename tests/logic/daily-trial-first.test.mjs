/* Daily trial first (Abigail 2026-12-21): rank 6, only timed big events
 * (rank 5) above; above popup/cast/daily/red-dot/farm. Farm yields even
 * with a progressing target; trial exits auto far-ring train but never
 * yanks a big-event hold/manual overlay, and in a common scene entry is
 * unblocked (de5ea1a74: no yield_big_timed_event/busy/preflight gate);
 * red tick syncs trial before its
 * dispatch hold; scene conflict no longer masked by a daily job. */
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
const ROOT = path.resolve(fileURLToPath(new URL('../..', import.meta.url)));
globalThis.window = globalThis;
delete globalThis.KVPV_BOT_MANAGER;
const mod = await import(pathToFileURL(path.join(ROOT, 'esm/modules/00-bot-manager.mjs')).href + '?trialfirst=1');
mod.initialize();
const bm = globalThis.KVPV_BOT_MANAGER;
const read = f => fs.readFileSync(path.join(ROOT, 'esm/modules', f), 'utf8');

test('trial rank 6: below big timed event, above everything else', () => {
  assert.equal(bm.rankOf('20-daily-trial.js'), 6);
  assert.ok(bm.priorityOf('62-event-priority.js') < bm.priorityOf('20-daily-trial.js'));
  // 2026-12-31: skill package 08/50 moved to rank -1 (start first, stop
  // last, top lease priority), so cast now sits above trial rank 6.
  assert.equal(bm.rankOf('08-range-evidence.js'), -1);
  assert.ok(bm.priorityOf('08-range-evidence.js') < bm.priorityOf('20-daily-trial.js'));
  for (const f of ['22-confirm-popups.js', '03-daily-core.js',
    '01-quest-priority.js', '01-red-dot-module.js', '12-basic-outside.js', '11-auto-tianquan.js'])
    assert.ok(bm.priorityOf('20-daily-trial.js') < bm.priorityOf(f), f);
  bm.stop();
  assert.equal(bm.acquire('scene', '03-daily-core.js', 60000).ok, true);
  assert.equal(bm.acquire('scene', '20-daily-trial.js', 60000).ok, true, 'trial preempts daily lease');
  assert.equal(bm.acquire('scene', '62-event-priority.js', 60000).ok, true, 'big event preempts trial');
  bm.stop();
});

test('planner: daily_trial signal yields progressing farm, plan order first', () => {
  const d = bm.arbitrateWork({signal: 'daily_trial', hasTarget: true, progressAgeMs: 1000});
  assert.equal(d.action, 'yield');
  assert.equal(d.rank, 6);
  const r = bm.livePlanRemainingWork({blocking: [
    {source: 'daily', id: 'x'}, {source: 'daily_trial', id: '2051'},
    {source: 'red_dot', id: '34'}], deferred: [], excluded: []}, {now: 0});
  assert.equal(r.plannedOrder[0], 'daily_trial:2051');
});

test('farm signal, trial exit/yield, red sync order, scene conflict pins', () => {
  const farm = read('12-basic-outside.mjs');
  assert.match(farm, /KVPV_DAILY_TRIAL[\s\S]{0,120}return 'daily_trial'/);
  assert.ok(farm.indexOf("return 'daily_trial'") < farm.indexOf("return 'quest'"));
  const trial = read('20-daily-trial.mjs');
  assert.match(trial, /first_below_big_timed_events/);
  assert.match(trial, /DAILY-TRIAL-FIRST-EXIT-TRAIN/);
  assert.doesNotMatch(trial, /yield_big_timed_event/);
  assert.match(trial, /const preflight=\{state:'clear'\};/);
  assert.match(trial, /inside\?\.\(\)===true&&!manualKind&&!eventHold/);
  assert.match(trial, /manualFarStatus/);
  const red = read('01-red-dot-module.mjs');
  assert.ok(red.indexOf('daily_trial_priority_') < red.indexOf('const holdReason = dispatchHoldReason();'),
    'trial syncs before red dispatch hold');
  const scene = read('02-scene.mjs');
  assert.match(scene, /tag!=='daily-trial'&&!s\.inside&&\s*\(!l\|\|l\.who!=='combat'\|\|l\.tag==='daily-trial'\)&&trialPriority\(\)/); // HitRun removed; combat lease is the remaining guard
  assert.match(scene, /tag!=='daily-trial'\)return 'daily job '/);
});
