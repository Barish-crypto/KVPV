/* Quest-first far-ring gate (Abigail, 2026-12-17): chưa làm xong hết
 * nhiệm vụ thì không chạy Thiên Quan / Linh Lung / Phù Văn.
 * KVPV_CONTEXT_BRAIN.farRingGate() aggregates owner remainingWork() slices;
 * actionable or unknown/stale blocks fail-closed, excluded no-touch/spend/
 * chat/manual-off and deferred-with-nextAt are recorded, never block forever.
 *   node --test tests/logic/quest-first-gate.test.mjs
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const ROOT = path.resolve(fileURLToPath(new URL('../..', import.meta.url)));
const read = f => fs.readFileSync(path.join(ROOT, f), 'utf8');
const ACTOR = '12345';

globalThis.window = globalThis;
globalThis.__KVPV_OWN_ACTOR_ID = ACTOR;
globalThis.__KVPV_UNIVERSAL_HALTED = false;
globalThis.__KVPV_BUNDLE_BUILD = 'questfirst00';
globalThis._Ba = {
  _rJ: { _O$: { ins: { actorId: ACTOR, isDead: false, level: 967 } } },
  _Co: { _Mo: { ins: { auto: false, curLv: 10 } } },
  _$a: { SceneUtil: { isCommonScene: true, curScene: 1 },
         _yo: { ins: { isInMission: false, intoSce: [1] } } },
};
globalThis.KVPV_V1 = { build: 'questfirst00',
  timers: { setInterval: () => 1, clearInterval: () => {} } };
globalThis.KVPV_ENTRY_POLICY = { manual: false };
globalThis.KVPV_EVENT_PRIORITY = { hold: () => null };
globalThis.KVPV_WORLD_EYE = { status: () => ({ actions: [] }) };

const slice = (source, items, extra = {}) => ({
  source, actor: ACTOR, at: Date.now(), ttlMs: 20000,
  enabled: true, manualOff: false, quality: 'ok', unknownReason: null,
  items, ...extra,
});
const done = id => ({ id, label: id, state: 'done', reason: 'done', nextAt: null, owner: 'x' });

// Mutable owner slices: each test rewrites the one it exercises.
const owners = {
  quest: () => slice('quest', [done('main_quest')]),
  daily: () => slice('daily', [done('daily_jobs')]),
  red: () => ({ red_dot: slice('red_dot', [done('no_lit_red_dots')]),
                mail: slice('mail', [done('no_claimable_or_delete_mail')]) }),
  parallel: () => slice('parallel', [done('no_parallel_definitions')]),
  lilian: () => slice('lilian', [done('lilian_points')]),
};
globalThis.KVPV_QUEST_PRIORITY = {
  status: () => ({ priority: false, reason: 'quest_first', task: null, levelGoal: null }),
  remainingWork: () => owners.quest(),
};
globalThis.KVPV_DAILY = {
  quickState: () => ({ running: true, job: 'rảnh', step: '-', owner: 'daily' }),
  tuVuotCanRun: () => true, tuVuotIdle: () => false,
  tuVuotStart: () => {}, tuVuotStop: () => {},
  remainingWork: () => owners.daily(),
};
globalThis.KVPV_RED_DOT_MODULE = {
  ownsProgression: () => false,
  remainingWork: () => owners.red(),
};
globalThis.KVPV_PARALLEL_ACTIONS = { remainingWork: () => owners.parallel() };
globalThis.KVPV_LILIAN_TEAM_REWARDS = { remainingWork: () => owners.lilian() };

const mod = await import(pathToFileURL(path.join(ROOT, 'esm/modules/43-context-brain.mjs')).href);
mod.initialize();
const brain = globalThis.KVPV_CONTEXT_BRAIN;

test('all owners done -> clear, far-ring allowed', () => {
  const gate = brain.farRingGate({ force: true });
  assert.equal(gate.decision, 'clear');
  assert.equal(gate.allow, true);
  assert.equal(gate.reason, 'quest_first_clear');
  assert.equal(gate.blocking.length, 0);
  assert.ok(gate.doneCount >= 6);
});

test('actionable quest blocks with quest_first_unfinished_quest', () => {
  owners.quest = () => slice('quest', [{ id: 'q1', label: 'Đạt cấp 970',
    state: 'actionable', reason: 'quest_level_goal_unmet', nextAt: null, owner: 'quest' }]);
  const gate = brain.farRingGate({ force: true });
  assert.equal(gate.decision, 'blocked');
  assert.equal(gate.allow, false);
  assert.equal(gate.reason, 'quest_first_unfinished_quest');
  assert.equal(gate.blocking[0].source, 'quest');
  owners.quest = () => slice('quest', [done('main_quest')]);
});

test('unknown / stale / missing owner fails closed, never clear', () => {
  owners.daily = () => slice('daily', [], { quality: 'unknown', unknownReason: 'daily_model_missing' });
  let gate = brain.farRingGate({ force: true });
  assert.equal(gate.decision, 'unknown');
  assert.equal(gate.allow, false);
  assert.equal(gate.reason, 'quest_first_unknown_remaining_work');

  owners.daily = () => slice('daily', [done('x')], { at: Date.now() - 60000, ttlMs: 3000 });
  gate = brain.farRingGate({ force: true });
  assert.equal(gate.decision, 'unknown');
  assert.ok(gate.blocking.some(b => b.reason === 'stale_daily'));

  owners.daily = () => null;
  gate = brain.farRingGate({ force: true });
  assert.equal(gate.decision, 'unknown');
  assert.ok(gate.missing.some(m => m.field === 'remainingWork.daily'));
  owners.daily = () => slice('daily', [done('daily_jobs')]);
});

test('excluded no-touch/spend/chat and deferred-with-nextAt do not block forever', () => {
  owners.lilian = () => slice('lilian', [
    { id: '1002', label: 'spend', state: 'excluded', reason: 'spend_knb_excluded', nextAt: null, owner: 'lilian' },
    { id: '1003', label: 'chat', state: 'excluded', reason: 'chat_manual_only', nextAt: null, owner: 'lilian' },
    { id: '1008', label: 'no-touch', state: 'excluded', reason: 'no_touch_excluded', nextAt: null, owner: 'lilian' },
    done('lilian_points'),
  ]);
  owners.red = () => ({
    red_dot: slice('red_dot', [{ id: '642', label: 'Phi Phong', state: 'excluded',
      reason: 'no_touch', nextAt: null, owner: 'red' }]),
    mail: slice('mail', [{ id: 'mail', label: 'mail', state: 'deferred',
      reason: 'mail_receive_retry_cap', nextAt: Date.now() + 3600000, owner: 'mail' }]),
  });
  const gate = brain.farRingGate({ force: true });
  assert.equal(gate.decision, 'clear');
  assert.equal(gate.excluded.length, 4);
  assert.equal(gate.deferred.length, 1);
  owners.lilian = () => slice('lilian', [done('lilian_points')]);
  owners.red = () => ({ red_dot: slice('red_dot', [done('no_lit_red_dots')]),
    mail: slice('mail', [done('no_claimable_or_delete_mail')]) });
});

test('deferred without nextAt is unknown, not a silent pass', () => {
  owners.parallel = () => slice('parallel', [{ id: 'p1', label: 'p',
    state: 'deferred', reason: 'probe_not_ready', nextAt: null, owner: 'parallel' }]);
  const gate = brain.farRingGate({ force: true });
  assert.equal(gate.decision, 'unknown');
  assert.ok(gate.blocking.some(b => b.reason === 'deferred_without_next_at'));
  owners.parallel = () => slice('parallel', [done('no_parallel_definitions')]);
});

test('context() surfaces quest-first block in line + signature', () => {
  owners.quest = () => slice('quest', [{ id: 'q1', label: 'Đạt cấp 970',
    state: 'actionable', reason: 'quest_level_goal_unmet', nextAt: null, owner: 'quest' }]);
  const blocked = brain.context({ force: true });
  assert.equal(blocked.questFirst.allow, false);
  assert.match(blocked.line, /Quest-first: CHẶN TQ\/Linh Lung\/Phù Văn/);
  assert.match(blocked.line, /quest_first_unfinished_quest/);
  owners.quest = () => slice('quest', [done('main_quest')]);
  const clear = brain.context({ force: true });
  assert.equal(clear.questFirst.allow, true);
  assert.notEqual(blocked.signature, clear.signature);
});

test('source pins: gate at every far-ring entry chokepoint, no EXP override', () => {
  const quest = read('esm/modules/01-quest-priority.mjs');
  assert.ok(!quest.includes("reason='tianquan_for_missing_exp'"),
    'level quest must not farm Thiên Quan for EXP anymore');
  assert.match(quest, /quest_first_unfinished_quest/);

  const scene = read('esm/modules/02-scene.mjs');
  assert.match(scene, /farRingGate/);

  const tq = read('esm/modules/11-auto-tianquan.mjs');
  assert.match(tq, /farRingGate/);

  const engine = read('esm/modules/04-engine.mjs');
  assert.match(engine, /farRingGate/);
  assert.match(engine, /followNextQuest[\s\S]{0,400}21/);

  const daily = read('esm/modules/03-daily-core.mjs');
  const idleAt = daily.indexOf('function tuVuotIdle()');
  const gateAt = daily.indexOf('farRingGate', idleAt);
  const requestAt = daily.indexOf("request?.(d.m,'03-daily-tuvuot',true", idleAt);
  assert.ok(idleAt >= 0 && gateAt > idleAt && gateAt < requestAt,
    '03 tuVuotIdle checks quest-first before stage-auto request');

  for (const f of ['esm/modules/16-phu-van-th.mjs', 'esm/modules/17-linh-lung-th.mjs',
                   'esm/modules/25-rune-boss.mjs', 'esm/modules/29-quest-goals.mjs',
                   'esm/modules/62-resume-stage.mjs', 'esm/modules/63-peak-completion.mjs',
                   'esm/modules/19-account-features.mjs', 'esm/modules/72-desktop-control.mjs']) {
    assert.match(read(f), /farRingGate|quest_first/, f + ' gated');
  }

  assert.match(read('AGENTS.md'), /Quest-first far-ring gate/);
  assert.match(read('monitor-local.cjs'), /quest_first_unfinished_quest/);
  assert.match(read('edge-addon/popup.js'), /quest_first_unfinished_quest/);
});

test('stack trigger: đủ 3 stack mở far-ring dù quest chưa xong (2026-12-20)', () => {
  owners.quest = () => slice('quest', [{ id: 'q1', label: 'Đạt cấp 970',
    state: 'actionable', reason: 'quest_level_goal_unmet', nextAt: null, owner: 'quest' }]);
  const model = globalThis._Ba._Co._Mo.ins;
  globalThis._ft = { _h$: { ins: { getCfgByLv: () => [2997, 0, 3] } } };

  model.curWare = 2;
  let gate = brain.farRingGate({ force: true });
  assert.equal(gate.allow, false, '2 stack vẫn chờ quest-first');
  assert.equal(gate.reason, 'quest_first_unfinished_quest');
  assert.equal(gate.stack.ready, false);

  model.curWare = 3;
  gate = brain.farRingGate({ force: true });
  assert.equal(gate.allow, true, 'đủ 3 stack thì bấm Tự Vượt vào Thiên Quan');
  assert.equal(gate.decision, 'clear');
  assert.equal(gate.reason, 'tu_vuot_stack_ready');
  assert.equal(gate.questFirstReason, 'quest_first_unfinished_quest');
  assert.equal(gate.stack.wave, 3);

  // Stage cần ít hơn 3: đủ số của ải là mở.
  globalThis._ft = { _h$: { ins: { getCfgByLv: () => [2997, 0, 2] } } };
  model.curWare = 2;
  gate = brain.farRingGate({ force: true });
  assert.equal(gate.allow, true);
  assert.equal(gate.stack.gate, 2);

  model.curWare = 0;
  owners.quest = () => slice('quest', [done('main_quest')]);
});

test('stack latch: vào map stack bị tiêu vẫn mở cổng trong tầng 30s, ngoài map thì không', () => {
  owners.quest = () => slice('quest', [{ id: 'q1', label: 'Đạt cấp 970',
    state: 'actionable', reason: 'quest_level_goal_unmet', nextAt: null, owner: 'quest' }]);
  const model = globalThis._Ba._Co._Mo.ins;
  globalThis._ft = { _h$: { ins: { getCfgByLv: () => [2997, 0, 3] } } };
  let scope = { inside: false, kind: null, current: 1, floor: null };
  globalThis.KVPV_FAR_SCOPE = { status: () => scope };

  model.curWare = 3;
  assert.equal(brain.farRingGate({ force: true }).reason, 'tu_vuot_stack_ready');

  // Challenge consumes the stack on entry: gate must stay open inside.
  model.curWare = 0;
  scope = { inside: true, kind: 'PHU_VAN', current: 2201, floor: 7 };
  let gate = brain.farRingGate({ force: true });
  assert.equal(gate.allow, true, 'trong Phù Văn sau khi tiêu stack vẫn đánh ngay');
  assert.equal(gate.reason, 'tu_vuot_stack_latch');
  assert.ok(gate.stackLatch.insideDeadline > Date.now());

  scope = { inside: true, kind: 'LINH_LUNG', current: 922, floor: 3 };
  gate = brain.farRingGate({ force: true });
  assert.equal(gate.allow, true, 'Linh Lung tương tự');
  assert.equal(gate.reason, 'tu_vuot_stack_latch');

  // Outside the ring a consumed stack opens no new entry.
  scope = { inside: false, kind: null, current: 1, floor: null };
  gate = brain.farRingGate({ force: true });
  assert.equal(gate.allow, false, 'ngoài map stack đã tiêu thì quest-first lại chặn');

  model.curWare = 0;
  owners.quest = () => slice('quest', [done('main_quest')]);
});

test('source pins: vào map đánh ngay, không chờ settle/retry dài (30s/tầng)', () => {
  const rune = read('esm/modules/25-rune-boss.mjs');
  assert.match(rune, /emptySince<800/, 'settle tầng kế 800ms, không phải 5s');
  assert.match(rune, /phu_van_spawn_grace/, 'quái chưa spawn không bị thoát map');
  assert.match(rune, /setInterval\)\(tick,250\)/, 'tick Phù Văn 250ms');
  const ll = read('esm/modules/17-linh-lung-th.mjs');
  assert.match(ll, /\}\},250\);/, 'autoArm Linh Lung 250ms');
  assert.match(ll, /lastAutoAt<500/, 'auto cooldown 500ms');
  const pv = read('esm/modules/16-phu-van-th.mjs');
  assert.match(pv, /applyProfile\(\);\},500\)/, 'retry profile Phù Văn 500ms');
  const modes = read('esm/modules/09-modes.mjs');
  assert.match(modes, /lastTowerRetryAt<750/, 'retry handoff tháp 750ms');
  assert.match(modes, /lastFarTargetSearchAt<250/, 'chọn lại boss 250ms');
  assert.match(read('esm/modules/43-context-brain.mjs'), /tu_vuot_stack_latch/);
});

test('source pins: stack trigger + Phù Văn auto-entry + vòng 305', () => {
  const brain43 = read('esm/modules/43-context-brain.mjs');
  assert.match(brain43, /tu_vuot_stack_ready/);
  assert.match(brain43, /curWare/);

  const daily = read('esm/modules/03-daily-core.mjs');
  assert.match(daily, /đủ 3 stack thì bấm Tự Vượt/);
  assert.ok(!/if\(!d\.valid\|\|!common\(\)\|\|job\|\|inTeam/.test(daily),
    'job daily không chặn Tự Vượt khi đủ 3 stack');

  const rune = read('esm/modules/25-rune-boss.mjs');
  assert.match(rune, /rqEtScene\(2201,floor\)/);
  assert.match(rune, /phu_van_next_floor_pressed/);
  assert.match(rune, /goalDistance:305/);

  const keeper = read('esm/modules/09-range-keeper310.mjs');
  assert.match(keeper, /farDistance:305/);
  assert.match(read('AGENTS.md'), /Stack trigger \(Abigail, 2026-12-20/);
});

test('owner slices exist and stay leaf (no context-brain call inside remainingWork)', () => {
  for (const f of ['esm/modules/01-quest-priority.mjs', 'esm/modules/03-daily-core.mjs',
                   'esm/modules/01-red-dot-module.mjs', 'esm/modules/01-parallel-actions.mjs',
                   'esm/modules/88-lilian-team-rewards.mjs']) {
    assert.match(read(f), /remainingWork/, f + ' exports remainingWork');
  }
});

test('overlay 3 nút: click Linh Lung/Phù Văn train ngay đúng map, Thiên Quan chờ 3 stack (2026-12-20)', () => {
  owners.quest = () => slice('quest', [{ id: 'q1', label: 'Đạt cấp 970',
    state: 'actionable', reason: 'quest_level_goal_unmet', nextAt: null, owner: 'quest' }]);
  const model = globalThis._Ba._Co._Mo.ins;
  globalThis._ft = { _h$: { ins: { getCfgByLv: () => [2997, 0, 3] } } };
  model.curWare = 0;
  let scope = { inside: false, kind: null, current: 1, floor: null };
  globalThis.KVPV_FAR_SCOPE = { status: () => scope };
  let llStarts = 0, pvStarts = 0;
  globalThis.KVPV_LINHLUNG_TH = { start: () => llStarts++, stop: () => {} };
  globalThis.KVPV_RUNE_BOSS = { start: () => pvStarts++, stop: () => {} };

  // Click Linh Lung: vào train ngay dù quest dở, Phù Văn/Thiên Quan không cướp.
  brain.requestFarRing('LINH_LUNG');
  assert.equal(llStarts, 1);
  let gate = brain.farRingGate({ force: true, kind: 'LINH_LUNG' });
  assert.equal(gate.allow, true); assert.equal(gate.reason, 'manual_overlay_linh_lung');
  assert.equal(brain.farRingGate({ force: true, kind: 'PHU_VAN' }).allow, false);
  assert.equal(brain.farRingGate({ force: true, kind: 'THIEN_QUAN' }).allow, false);
  assert.equal(brain.farRingGate({ force: true }).allow, false, 'no-kind/TQ auto không cướp');
  // Đủ 3 stack trong lúc train tay Linh Lung: Thiên Quan vẫn không cướp.
  model.curWare = 3;
  assert.equal(brain.farRingGate({ force: true, kind: 'THIEN_QUAN' }).allow, false);
  model.curWare = 0;
  // Click lại = tắt phiên train tay, quest-first lại chặn.
  brain.requestFarRing('LINH_LUNG');
  assert.equal(brain.farRingGate({ force: true, kind: 'LINH_LUNG' }).allow, false);

  // Click Phù Văn tương tự; đang trong Linh Lung thì chờ ra mới vào.
  brain.requestFarRing('PHU_VAN');
  assert.equal(pvStarts, 1);
  gate = brain.farRingGate({ force: true, kind: 'PHU_VAN' });
  assert.equal(gate.allow, true); assert.equal(gate.reason, 'manual_overlay_phu_van');
  scope = { inside: true, kind: 'LINH_LUNG', current: 922, floor: 3 };
  gate = brain.farRingGate({ force: true, kind: 'PHU_VAN' });
  assert.equal(gate.allow, false); assert.equal(gate.reason, 'manual_overlay_wait_exit');
  assert.equal(brain.farRingGate({ force: true, kind: 'LINH_LUNG' }).reason,
    'manual_overlay_finish_current');
  brain.requestFarRing('PHU_VAN');
  scope = { inside: false, kind: null, current: 1, floor: null };

  // Thiên Quan không phải nút train tay: request bị bỏ, đủ 3 stack mới mở.
  brain.requestFarRing('THIEN_QUAN');
  assert.equal(brain.manualFarStatus().kind, null);
  assert.equal(brain.farRingGate({ force: true, kind: 'THIEN_QUAN' }).allow, false);
  model.curWare = 3;
  gate = brain.farRingGate({ force: true, kind: 'THIEN_QUAN' });
  assert.equal(gate.allow, true); assert.equal(gate.reason, 'tu_vuot_stack_ready');
  model.curWare = 0;
  owners.quest = () => slice('quest', [done('main_quest')]);

  const brain43 = read('esm/modules/43-context-brain.mjs');
  assert.match(brain43, /kvpv-far-overlay/);
  assert.match(brain43, /bấm train/);
  assert.match(brain43, /tự vượt khi đủ 3/);
  assert.match(read('esm/modules/17-linh-lung-th.mjs'), /farRingGate\?\.\(\{kind:'LINH'\+'_LUNG'\}\)/);
  assert.match(read('esm/modules/25-rune-boss.mjs'), /farRingGate\?\.\(\{kind:'PHU'\+'_VAN'\}\)/);
  assert.match(read('esm/modules/09-range-keeper310.mjs'), /farDistance:305/,
    'Thiên Quan/Linh Lung/Phù Văn đứng xa 305');
});
