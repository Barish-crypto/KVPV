import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
const src = readFileSync(new URL('../../esm/modules/20-daily-trial.mjs', import.meta.url), 'utf8');
const scene = readFileSync(new URL('../../esm/modules/02-scene.mjs', import.meta.url), 'utf8');
test('Abigail 2026-12-25: paid trial sweep open, normal path, no AI assistant', () => {
  // 2026-12-29: paidSweep is an opt-in toggle (default OFF, persisted); the
  // sweep path itself is unchanged when the user enables it.
  assert.match(src, /paidSweep:readPaidSweep\(\)/);
  assert.match(src, /PAID_SWEEP_KEY='kvpv_daily_trial_paid_sweep_v1'/);
  assert.match(src, /function configure\(opts=\{\}\)\{/);
  assert.match(src, /W\.KVPV_DAILY_TRIAL=Object\.freeze\(\{start,stop,status,hasPriority,sync,cancelNoTouch,configure,/);
  assert.match(src, /native\.swpCpy\(d\.id\)/);
  assert.doesNotMatch(src, /paid_sweep_disabled/);
  assert.match(src, /SWEEP-REQUEST/);
  assert.match(src, /costKNB:cost/);
  assert.match(src, /KHÔNG kích hoạt AI Trợ Lý/);
  // KNB inspire stays off: empty map set, allowKNB gate unchanged
  assert.match(src, /INSPIRE_KNB_MAPS=new Set\(\)/);
});

test('sweep button guard opened: Tbex/TadH out of purchase block, TBhw quick sweep stays', () => {
  assert.doesNotMatch(scene, /'Tbex'/);
  assert.doesNotMatch(scene, /'TadH'/);
  assert.match(scene, /'TBhw'/);
});

const quest = readFileSync(new URL('../../esm/modules/01-quest-priority.mjs', import.meta.url), 'utf8');
const policy = readFileSync(new URL('../../esm/modules/00-spending-policy.mjs', import.meta.url), 'utf8');
test('sweep roster exception in swpCpy wrapper + watchdog exact-cost excuse', () => {
  assert.match(scene, /DAILY_TRIAL_SWEEP_MAPS=new Set\(\[2051,2061,2721,2071,2081,2301,2331,2321,2311,2341\]\)/);
  assert.match(scene, /daily_trial_sweep_authorized/);
  assert.match(scene, /__KVPV_DAILY_TRIAL_SWEEP/);
  assert.match(scene, /drop===Number\(tok\.cost\)/);
  assert.match(src, /__KVPV_DAILY_TRIAL_SWEEP=\{map:d\.id,cost/);
  assert.match(policy, /allowKNB:false,trialSweepKNB:true/);
});
test('quest m1539 no-executor deferred to next reset, not quest-first blocking', () => {
  assert.match(quest, /noExecutorQuest/);
  assert.match(quest, /'1539'/);
  assert.match(quest, /quest_no_verified_executor_wait_next_day/);
  assert.match(quest, /'deferred'/);
  assert.match(quest, /nextDailyResetAt\(at\)/);
  assert.match(quest, /!noExecutorQuest\(q\)/);
});
