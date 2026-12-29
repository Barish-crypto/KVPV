/* HP retreat / Linh Lung power gate / quest EXP cap (Abigail live 2026-12-17).
 * Died farming with no HP escape or death log; Linh Lung entered at power
 * 90660M vs recommended 299045M; quest 967/970 parsed target=967 so no EXP
 * ran and TuVuot retried forever; no ring-305 evidence log.
 *   node --test tests/logic/hp-linhlung-exp.test.mjs
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import path from 'node:path';
import { readFileSync } from 'node:fs';
import { fileURLToPath, pathToFileURL } from 'node:url';

const ROOT = path.resolve(fileURLToPath(new URL('../..', import.meta.url)));
const read = p => readFileSync(path.join(ROOT, p), 'utf8');
const engine = read('esm/modules/04-engine.mjs');
const daily = read('esm/modules/03-daily-core.mjs');
const keeper = read('esm/modules/09-range-keeper310.mjs');
const agents = read('AGENTS.md');

const ACTOR = '12345';
globalThis.window = globalThis;
globalThis.__KVPV_OWN_ACTOR_ID = ACTOR;
globalThis.__KVPV_UNIVERSAL_HALTED = false;
globalThis.setInterval = () => 1;
globalThis.clearInterval = () => {};
globalThis.setTimeout = () => 1;
globalThis.clearTimeout = () => {};

function captureConsole(fn) {
  const lines = [];
  const oldWarn = console.warn, oldLog = console.log;
  console.warn = (...a) => lines.push(a.join(' '));
  console.log = (...a) => lines.push(a.join(' '));
  try { return { result: fn(), lines }; }
  finally { console.warn = oldWarn; console.log = oldLog; }
}
const importModule = name =>
  import(pathToFileURL(path.join(ROOT, 'esm/modules', name)).href);

/* ---------------- source pins: 04 HP retreat + death ---------------- */

test('bossSurvival.fight never retreats to heal at low HP (Abigail 2026-12-26)', () => {
  assert.match(engine, /hpRetreatPct:0,hpResumePct:0/);
  assert.match(engine, /function fight\(\{at,hpPct\}\)/);
  assert.match(engine, /return \{retreat:false,predicted,/);
  assert.match(engine, /fight_low_hp_no_wait/);
  assert.doesNotMatch(engine, /const lowHp=Number\.isFinite\(hp\)&&hp<=retreatPct;/);
  assert.doesNotMatch(engine, /retreat:lowHp\|\|predicted/);
});

test('legacy RETREAT leaves immediately, no HP>=80 heal-wait', () => {
  assert.match(engine, /low_hp_wait_removed/);
  assert.match(engine, /leaveRetreat\('low_hp_wait_removed'\)/);
  assert.doesNotMatch(engine, /h\.pct>=resumePct\|\|lapsDone/);
  assert.doesNotMatch(engine, /hp_resume/);
  // Far-ring FIGHT ring goal untouched: keeper goal still 305
  // (correction tolerance 25 since c747e5026 TQ move once).
  assert.match(keeper, /farDistance:310,farTolerance:25/);
});

test('04 death transition logs once, status exposes lastDeath, no revive', () => {
  assert.match(engine, /\[KVPV DEATH\] map=/);
  assert.match(engine, /lastDeath:S\.lastDeath\|\|null/);
});

/* ---------------- source pins: Linh Lung power gate ---------------- */

test('Linh Lung floor/safeToEnter/sendFloor/revisit all power-gated', () => {
  assert.match(engine, /power=_Ba\._qo\._Ro\.ins\.fight|_Ba\?\._qo\?\._Ro\?\.\ins\?\.\fight/);
  assert.match(engine, /recommendedFor\(f\)\{const v=Number\(configFloor\(f\)\?\.\[6\]\)/);
  // floor() reuses the config rows it already loaded instead of re-running
  // configFloor via recommendedFor; same cfg[6] finite/>0 guard.
  assert.match(engine, /power:powerNow\(\),recommended:recommendedOf\(config\)/);
  assert.match(engine, /replayRecommended:replay>=1\?recommendedOf\(replayConfig\):recommendedFor\(replay\)/);
  // safeToEnter: isDead + power gate; low HP never waits to heal
  assert.match(engine, /function safeToEnter\(p\)\{[\s\S]{0,900}isDead===true[\s\S]{0,900}powerGateFor\(p\.replay,'replay'\)/);
  assert.doesNotMatch(engine, /hpPct!==null&&hpPct<=35\)return false/);
  // sendFloor blocks before rqEtScene with logged reason
  assert.match(engine, /S\.phase='power-gate';S\.reason='linh_lung_power_gate';/);
  assert.match(engine, /linh_lung_power_gate power='\+gate\.power/);
  assert.match(engine, /mode='\+gate\.mode/);
  // revisit + challenge family gated too
  assert.match(engine, /const gate=powerGateFor\(f,'replay'\);S\.powerGate=gate;/);
  assert.match(engine, /powerBlocked=power!==null&&recommended!==null&&power<recommended/);
  assert.match(engine, /mode=challenge/);
  // status exposes the decision
  assert.match(engine, /entryDecision:[^\n]*blocked_power_gate[^\n]*allowed/, 'entryDecision still surfaces power gate');
  assert.match(engine, /farRingGate/, 'quest-first gate precedes tower entry');
});

test('AGENTS records the Linh Lung entry policy in one line', () => {
  assert.match(agents, /Linh Lung entry policy \(Abigail, 2026-12-17\): module 17 ON only arms combat while already inside Linh Lung; auto-entry \(replay\/challenge\/revisit\) must pass the power gate/);
});

/* ---------------- source pins: TuVuot cap + mail + ring log ---------------- */

test('TuVuot consecutive-failure cap is 3 everywhere, never Infinity', () => {
  assert.doesNotMatch(engine, /tuVuotMaxConsecutiveFailures\s*[:=]\s*Infinity/);
  assert.doesNotMatch(daily, /tuVuotMaxConsecutiveFailures\s*[:=]\s*Infinity/);
  assert.match(daily, /tuVuotMaxConsecutiveFailures\s*[:=]\s*3/);
  assert.match(daily, /stage_too_hard_no_exp: Thất bại liên tiếp/);
  assert.match(daily, /failStreak:tuVuot\.failures/);
  assert.match(daily, /expPerMin:'unknown',expPerMinReason:'exp_field_unverified_no_guess'/);
});

test('04 duplicate mail loop disabled, status API kept, no createLoop mail', () => {
  assert.match(engine, /const mailCfg=\{enabled:false/);
  assert.match(engine, /disabled_duplicate_mail_owner_01_red_dot/);
  assert.doesNotMatch(engine, /createLoop\('mail'/);
  assert.match(engine, /W\.KVPV_MAIL_AUTO=mailAPI;/);
  assert.match(engine, /status:mailStatus/);
});

test('keeper throttled [KVPV RING] enter/settle log + distanceAt status', () => {
  assert.match(keeper, /\[KVPV RING\] scope='\+kind\+' d='\+S\.lastRingLog\.d\+' goal='\+goal/);
  assert.match(keeper, /ring_settled_310/);
  assert.match(keeper, /far_scope_enter/);
  assert.match(keeper, /S\.distanceAt=nowMs\(\);/);
  assert.match(keeper, /distanceAt:S\.distanceAt\|\|null,distanceAgeMs:/);
});

/* ---------------- functional: 84 HP gate + death log ---------------- */

test('84: HP<=35 keeps fighting (no stop-cast); death logs once', async () => {
  const hp = [30, 100];
  const role = {
    property: { get: k => (k === 'hp' ? hp : null) },
    getComponent: () => null,
  };
  globalThis._d = { _Yct: { _Eet: 'sel', _Het: 'combat', _zet: 'move' } };
  globalThis._C = { _Ba: { instance: { getRole: () => role } }, _Mn: { _Cn: { currentID: 1234 } } };
  globalThis._Ba = { _rJ: { _O$: { ins: { actorId: ACTOR, isDead: false } } } };
  delete globalThis.KVPV_BASIC310_UNIVERSAL;
  const mod = await importModule('84-basic310-universal.mjs');
  const { lines } = captureConsole(() => mod.initialize());
  const api = globalThis.KVPV_BASIC310_UNIVERSAL;
  assert.notEqual(api.status().reason, 'hp_low_stop_cast');
  assert.equal(api.status().hpGate.active, false);
  assert.equal(api.status().hpGate.reason, 'low_hp_wait_removed');
  assert.equal(api.status().hpPct, 30);
  assert.ok(!lines.some(l => l.includes('hp_low_stop_cast')), lines.join('\n'));

  // Death: log once across repeated ticks, lastDeath in status.
  hp[0] = 0;
  globalThis._Ba._rJ._O$.ins.isDead = true;
  const death = captureConsole(() => { api.tick(); api.tick(); });
  assert.equal(death.lines.filter(l => l.includes('[KVPV DEATH]')).length, 1);
  assert.match(death.lines[0], /\[KVPV DEATH\] map=1234 hpPct=0 target=null/);
  assert.equal(api.status().lastDeath.map, 1234);
  assert.equal(api.status().reason, 'dead');
  api.stop();
});

/* ---------------- functional: 17 entry decision status ---------------- */

test('17: status exposes power/recommended/ratio/entryDecision/reason', async () => {
  // Manual-only (2026-12-21): phiên overlay Linh Lung đang active.
  globalThis.KVPV_CONTEXT_BRAIN = { farRingGate: () => ({ allow: true, decision: 'clear', reason: 'manual_overlay_linh_lung', blocking: [] }),
    manualFarStatus: () => ({ kind: 'LINH_LUNG', kinds: ['LINH_LUNG'] }) };
  let towerStarts = 0;
  globalThis.KVPV_LINHLUNG922 = {
    start: () => { towerStarts++; return { active: true }; },
    stop: () => {},
    status: () => ({
      power: 90660000000, replayRecommended: 299045000000,
      ratio: 90660000000 / 299045000000,
      entryDecision: 'blocked_power_gate', entryReason: 'linh_lung_power_gate',
      powerGate: { blocked: true, power: 90660000000, recommended: 299045000000,
        ratio: 90660000000 / 299045000000, floor: 10, mode: 'replay', reason: 'linh_lung_power_gate' },
    }),
  };
  globalThis.KVPV_MODE = { armTianQuan: () => {}, syncMap: () => {}, status: () => ({ mode: 'OFF' }) };
  delete globalThis.KVPV_LINHLUNG_TH;
  delete globalThis.KVPV_FAR_SCOPE;
  delete globalThis.KVPV_SKILL_PACKAGE_PLAYER;
  const mod = await importModule('17-linh-lung-th.mjs');
  captureConsole(() => mod.initialize());
  const { lines } = captureConsole(() => globalThis.KVPV_LINHLUNG_TH.start());
  assert.equal(towerStarts, 1, 'tower starts for claim/monitor; entry itself is gated in 04');
  assert.ok(lines.some(l => l.includes('linh_lung_power_gate')), lines.join('\n'));
  const st = globalThis.KVPV_LINHLUNG_TH.status();
  assert.equal(st.power, 90660000000);
  assert.equal(st.recommended, 299045000000);
  assert.ok(st.ratio < 0.31);
  assert.equal(st.entryDecision, 'blocked_power_gate');
  assert.equal(st.reason, 'linh_lung_power_gate');
  globalThis.KVPV_LINHLUNG_TH.stop(true);
});

/* ---------------- functional: 01 quest 967/970 + stage cap ---------------- */

test('01: 967/970 target is 970; quest-first blocks Thiên Quan, farm owns EXP', async () => {
  globalThis._Ba = {
    _rJ: { _O$: { ins: { actorId: ACTOR, level: 967, isDead: false } } },
    _zIt: { _FIt: { ins: { taskInfo: [555, 1] } } },
    _$a: { SceneUtil: { isCommonScene: true }, _yo: { ins: { isInMission: false } } },
  };
  const cfg = []; cfg[1] = 'Đạt cấp 967/970'; cfg[6] = 0;
  globalThis._ft = { __Z: { ins: { getTaskCfgById: () => cfg } } };
  let tuVuotStarts = 0;
  globalThis.KVPV_DAILY = {
    config: { enableTuVuot: true },
    quickState: () => ({ running: true, job: 'rảnh' }),
    tuVuotStatus: () => ({ failStreak: 3, failures: 3, locked: true,
      reason: 'stage_too_hard_no_exp: Thất bại liên tiếp 3 lần' }),
    tuVuotStart: () => { tuVuotStarts++; },
  };
  globalThis.KVPV_V1 = { timers: { setInterval: () => 1, clearInterval: () => {} } };
  delete globalThis.KVPV_QUEST_PRIORITY;
  delete globalThis.KVPV_REBORN_GOALS;
  delete globalThis.KVPV_TIENVI_GOALS;
  delete globalThis.KVPV_RED_DOT_MODULE;
  delete globalThis.KVPV_EVENT_PRIORITY;
  delete globalThis.KVPV_ENTRY_POLICY;
  delete globalThis.KVPV_BOSS_TEAM;
  const mod = await importModule('01-quest-priority.mjs');
  captureConsole(() => mod.initialize());
  const st = globalThis.KVPV_QUEST_PRIORITY.status();
  assert.equal(st.level, 967);
  assert.equal(st.target, 970, 'last number of 967/970 is the target');
  assert.equal(st.failStreak, 3);
  assert.equal(st.reason, 'quest_first_unfinished_quest');
  assert.equal(st.expPerMin, null);
  assert.match(st.expPerMinReason, /exp_sample_warming|exp_levelup_total_unknown|exp_field_unavailable/);
  assert.equal(tuVuotStarts, 0, 'unfinished quest must not start Thiên Quan');
  globalThis.KVPV_QUEST_PRIORITY.stop('reload');
});
