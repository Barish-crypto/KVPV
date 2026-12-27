/* Context awareness (Abigail, mandatory): KVPV_CONTEXT_BRAIN.context() is a
 * continuous readable snapshot (map/scene, activity/quest, target/self/ring,
 * basic/Tuyet Hoc/Phi Phong, five companion lanes, leases, open panels,
 * red-dot/daily pending, build) with unknown+reason instead of guesses, plus
 * a heartbeat ring/log sampled in autoPveTick. Monitor/popup show it; the
 * blockedBy-object and red-dot-pending-array display bugs stay fixed and no
 * guessed 305/OUTSIDE remains.
 *   node --test tests/logic/context-awareness.test.mjs
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';
import { fileURLToPath, pathToFileURL } from 'node:url';

const ROOT = path.resolve(fileURLToPath(new URL('../..', import.meta.url)));
const read = f => fs.readFileSync(path.join(ROOT, f), 'utf8');
const require = createRequire(import.meta.url);
const ACTOR = '12345';

globalThis.window = globalThis;
globalThis.__KVPV_OWN_ACTOR_ID = ACTOR;
globalThis.__KVPV_UNIVERSAL_HALTED = false;
globalThis.__KVPV_BUNDLE_BUILD = 'abc123build00';

const intervals = new Map();
let nextTimer = 1;
const fakeSetInterval = (fn, ms) => { const id = nextTimer++; intervals.set(id, { fn, ms }); return id; };
const fakeClearInterval = id => { intervals.delete(id); };
globalThis.setInterval = fakeSetInterval;
globalThis.clearInterval = fakeClearInterval;
const fireTimers = () => { for (const { fn } of [...intervals.values()]) fn(); };

const infoLines = [];
const realInfo = console.info;
console.info = (...args) => { infoLines.push(args.join(' ')); };

class Het {}
const targetProps = { hp: [620, 1000], position: { x: 305, y: 0 }, id: 'boss1', type: 1, name: 'Boss X' };
const target = { isValid: true, id: 'boss1', property: { get: k => targetProps[k] } };
const roleProps = { hp: [800, 1000], position: { x: 0, y: 0 } };
const role = {
  property: { get: k => roleProps[k] },
  getComponent: type => (type === Het ? { target } : null),
};
globalThis._d = { _Yct: { _Het: Het } };
globalThis._C = { _Mn: { _Cn: { currentID: 2201 } },
  _Ba: { instance: { getRole: () => role } } };
globalThis._Ba = {
  _rJ: { _O$: { ins: { actorId: ACTOR, isDead: false, level: 100 } } },
  _Co: { _Mo: { ins: { auto: false, curLv: 10 } } },
  _$a: { SceneUtil: { isCommonScene: false, curScene: 74 },
         _yo: { ins: { isInMission: true, intoSce: [2201] } } },
};
globalThis._ft = { _Y4n: { ins: { openTable: { 297: {}, 413: {} },
  isOpened: id => id === 297, getPanelById: () => null } } };

let tuVuotRuns = false;
globalThis.KVPV_V1 = { build: 'abc123build00',
  timers: { setInterval: fakeSetInterval, clearInterval: fakeClearInterval } };
globalThis.KVPV_DAILY = {
  quickState: () => ({ running: true, job: 'tq', step: 'fighting', owner: 'daily' }),
  tuVuotCanRun: () => tuVuotRuns, tuVuotIdle: () => false,
  tuVuotStart: () => { tuVuotRuns = true; }, tuVuotStop: () => { tuVuotRuns = false; },
};
globalThis.KVPV_ENTRY_POLICY = { manual: false };
globalThis.KVPV_EVENT_PRIORITY = { hold: () => null };
globalThis.KVPV_RED_DOT_MODULE = { ownsProgression: () => false };
globalThis.KVPV_WORLD_EYE = { status: () => ({ actions: [] }) };
globalThis.KVPV_FAR_SCOPE = { status: () => ({ inside: true, kind: 'THIEN_QUAN',
  effectiveKind: 'THIEN_QUAN', current: 2201, floor: null, stageBossMatches: true }) };
globalThis.KVPV_QUEST_PRIORITY = { status: () => ({ priority: true, reason: 'level_up',
  task: { id: '9', state: 1, name: 'Đạt cấp 101', action: 2 },
  levelGoal: { target: 101, current: 100, name: 'Đạt cấp 101' } }) };
globalThis.KVPV_BOT_MANAGER = { holder: res => (res === 'scene'
  ? { file: '62-event-priority.js', tier: 1, expiresInMs: 9000 } : null) };
globalThis.KVPV = { core: { scene: {
  status: () => ({ owner: 'event', tag: 't', ttlMs: 5000,
    combatDispatch: { lanes: { player: { owner: '08-range-evidence' },
      companion: { owner: '50-companion-combat' } } } }),
  can: () => true, acquire: () => true, reason: () => null,
} } };

let diagCalls = 0;
const skillDiag = () => { diagCalls++; return {
  running: true, mode: 'SCAN', lastReason: 'boss_fight', castBlock: null,
  blockedBy: { positioning: 3 }, positioning: false, lastTickAt: Date.now(),
  ring: { farRing: true, goal: 305, distance: 305, goalReason: null },
  basic: { lastId: 8001, lastCastAt: Date.now() - 300, commits: 10, gapSkips: 0 },
  tuyetHoc: { lastId: 1004, lastCastAt: Date.now() - 2000, readyCount: 3,
    nextReadyInMs: 0, animWait: false, animSkillId: null, cooldownSkips: 1, animationSkips: 0 },
  phiPhong: { enabled: true, ids: [6101], idsSource: 'maintained',
    lastId: 6101, lastCastAt: Date.now() - 5000 },
}; };
const lane = (lastSkill, reason) => ({ type: 2, present: true, enabled: true, casts: 5,
  rejected: 0, lastSkill, lastCastAt: Date.now() - 100, reason,
  inRange: true, cooldownWaitMs: 0, approachDistance: 240, approachReason: 'cast_distance_reached' });
const compDiag = () => ({ enabled: true, reason: 'pet_native_cast', lastError: '',
  continuous: true, lanes: {
    pet: lane(8012, 'pet_native_cast'), fuwa: lane(5614, 'fuwa_native_cast'),
    ride: lane(5402, 'ride_native_cast'), than_thu: lane(7701, 'than_thu_native_cast'),
    mansion: { ...lane(9001, 'mansion_native_cast'), approachDistance: null, approachReason: null },
  } });
globalThis.KVPV_SKILL_PACKAGE_PLAYER = { contextDiag: skillDiag };
globalThis.KVPV_COMPANION_COMBAT = { contextDiag: compDiag };

const mod = await import(pathToFileURL(path.join(ROOT, 'esm/modules/43-context-brain.mjs')).href);
mod.initialize();
const brain = globalThis.KVPV_CONTEXT_BRAIN;

test('context() schema: map/activity/quest/target/self/ring/skills/companions/leases/panels/pending/build', () => {
  const ctx = brain.context({ force: true });
  assert.equal(ctx.map.id, 2201);
  assert.equal(ctx.map.label, 'Thiên Quan');
  assert.equal(ctx.map.name, null, 'native map name is unknown, never invented');
  assert.equal(ctx.map.nameReason, 'scene_transitioning_scene_cfg_missing');
  assert.equal(ctx.map.sceneType, 'mission');
  assert.equal(ctx.activity.kind, 'DAILY_FIGHT');
  assert.equal(ctx.quest.task.name, 'Đạt cấp 101');
  assert.equal(ctx.quest.levelGoal.target, 101);
  assert.equal(ctx.daily.job, 'tq');
  assert.equal(ctx.target.present, true);
  assert.equal(ctx.target.hpPct, 62);
  assert.equal(ctx.target.distance, 305);
  assert.equal(ctx.self.hpPct, 80);
  assert.equal(ctx.self.dead, false);
  assert.equal(ctx.ring.goal, 305);
  assert.equal(ctx.ring.farRing, true);
  assert.equal(ctx.skills.basic.lastId, 8001);
  assert.equal(ctx.skills.tuyetHoc.lastId, 1004);
  assert.equal(ctx.skills.tuyetHoc.readyCount, 3);
  assert.equal(ctx.skills.phiPhong.lastId, 6101);
  for (const key of ['pet', 'fuwa', 'ride', 'than_thu', 'mansion']) {
    assert.ok(ctx.companions[key].label, key + ' label');
    assert.ok(ctx.companions[key].lastSkill > 0, key + ' lastSkill');
    assert.ok(ctx.companions[key].lastCastAt > 0, key + ' lastCastAt');
    assert.equal(ctx.companions[key].inRange, true, key + ' inRange');
  }
  assert.equal(ctx.companions.pet.label, 'Linh Thú');
  assert.equal(ctx.companions.mansion.label, 'Dinh Thự');
  assert.equal(ctx.leases.botManager.scene.file, '62-event-priority.js');
  assert.equal(ctx.leases.scene.owner, 'event');
  assert.equal(ctx.leases.combatLanes.player.owner, '08-range-evidence');
  assert.deepEqual(ctx.panels.open, [297]);
  assert.equal(typeof ctx.pending.redDot.items, 'number',
    'red-dot pending count comes from the cheap remainingWork slice, not heavy status');
  assert.ok(ctx.questFirst, 'quest-first gate state is in context');
  assert.equal(typeof ctx.questFirst.allow, 'boolean', 'manual-only far gate decides');
  assert.equal(ctx.pending.daily.job, 'tq');
  assert.equal(ctx.build.id, 'abc123build00');
  assert.ok(ctx.missing.some(m => m.field === 'map.name'));
  assert.match(ctx.line, /Map: Thiên Quan #2201/);
  assert.match(ctx.line, /Vòng: 305/);
  assert.match(ctx.line, /Tuyệt Học #1004/);
  assert.match(ctx.line, /Phi Phong #6101/);
  assert.match(ctx.line, /Linh Thú #8012/);
  assert.match(ctx.line, /Panel: 297/);
  assert.match(ctx.line, /Build: abc123build00/);
  assert.ok(!ctx.line.includes('\n'), 'readable line is one line');
  assert.ok(ctx.signature.length > 10);
});

test('context() cache 250ms: repeat call does not re-read diag', () => {
  brain.context({ force: true });
  const calls = diagCalls;
  const cached = brain.context();
  assert.equal(diagCalls, calls, 'cached within 250ms');
  assert.ok(cached.ageMs >= 0);
});

test('map mặc định không bị context nhận nhầm Thiên Quan (Abigail live 2026-12-20)', () => {
  const keepScope = globalThis.KVPV_FAR_SCOPE;
  const keepMap = globalThis._C._Mn._Cn.currentID;
  const keepInto = globalThis._Ba._$a._yo.ins.intoSce;
  try {
    // Đang ở map mặc định 1234; far-scope chỉ còn physical/effectiveKind
    // Thiên Quan (type-35 + isInMission latch) nhưng inside=false.
    globalThis._C._Mn._Cn.currentID = 1234;
    globalThis._Ba._$a._yo.ins.intoSce = [1234];
    globalThis.KVPV_FAR_SCOPE = { status: () => ({ inside: false, kind: 'OUTSIDE',
      effectiveKind: 'THIEN_QUAN', physical: 'THIEN_QUAN', current: 1234, floor: null }) };
    brain.snapshot({ force: true });
    let ctx = brain.context({ force: true });
    assert.equal(ctx.map.id, 1234);
    assert.notEqual(ctx.map.label, 'Thiên Quan',
      'physical/effectiveKind khi inside=false không phải bằng chứng đang ở Thiên Quan');
    assert.ok(!ctx.line.includes('Map: Thiên Quan'), ctx.line);
    // Scope Thiên Quan cũ (current 2997) còn sót trong khi map thật đã là 1234.
    globalThis.KVPV_FAR_SCOPE = { status: () => ({ inside: true, kind: 'THIEN_QUAN',
      effectiveKind: 'THIEN_QUAN', current: 2997, floor: null }) };
    brain.snapshot({ force: true });
    ctx = brain.context({ force: true });
    assert.notEqual(ctx.map.label, 'Thiên Quan',
      'scope.current lệch map.id thật thì không dán nhãn Thiên Quan lên map mặc định');
    assert.ok(!ctx.line.includes('Map: Thiên Quan'), ctx.line);
    // Inside thật + current khớp map.id vẫn là Thiên Quan.
    globalThis.KVPV_FAR_SCOPE = { status: () => ({ inside: true, kind: 'THIEN_QUAN',
      effectiveKind: 'THIEN_QUAN', current: 1234, floor: null }) };
    brain.snapshot({ force: true });
    ctx = brain.context({ force: true });
    assert.equal(ctx.map.label, 'Thiên Quan');
  } finally {
    globalThis.KVPV_FAR_SCOPE = keepScope;
    globalThis._C._Mn._Cn.currentID = keepMap;
    globalThis._Ba._$a._yo.ins.intoSce = keepInto;
    brain.context({ force: true });
  }
});

test('Đào Nguyên Dao Trì 2141 type22 không còn unknown_scene (Abigail live 2026-12-20)', () => {
  const keepScope = globalThis.KVPV_FAR_SCOPE;
  const keepMap = globalThis._C._Mn._Cn.currentID;
  const keepInto = globalThis._Ba._$a._yo.ins.intoSce;
  const keepPo = globalThis._ft._po;
  try {
    globalThis._C._Mn._Cn.currentID = 2141;
    globalThis._Ba._$a._yo.ins.intoSce = [2141];
    globalThis._ft._po = { ins: { getCfgById: id => id === 2141
      ? [2141, '', 0, 0, 0, 0, 0, 22] : null } };
    globalThis.KVPV_FAR_SCOPE = { status: () => ({ inside: false, kind: 'OUTSIDE',
      effectiveKind: null, physical: null, current: 2141, floor: null }) };
    brain.snapshot({ force: true });
    const ctx = brain.context({ force: true });
    assert.equal(ctx.map.id, 2141);
    assert.equal(ctx.map.label, 'Đào Nguyên Dao Trì #2141 type22');
    assert.ok(!ctx.line.includes('unknown_scene_2141'), ctx.line);
    assert.match(ctx.line, /Map: Đào Nguyên Dao Trì #2141 type22/);
    // Tiên Tôn Đấu Kỹ 2171 type16 cũng không unknown (live 2026-12-20 19:36).
    globalThis._C._Mn._Cn.currentID = 2171;
    globalThis._Ba._$a._yo.ins.intoSce = [2171];
    globalThis._ft._po = { ins: { getCfgById: id => id === 2171
      ? [2171, '', 0, 0, 0, 0, 0, 16] : null } };
    globalThis.KVPV_FAR_SCOPE = { status: () => ({ inside: false, kind: 'OUTSIDE',
      effectiveKind: null, physical: null, current: 2171, floor: null }) };
    brain.snapshot({ force: true });
    const ctx2 = brain.context({ force: true });
    assert.equal(ctx2.map.label, 'Tiên Tôn Đấu Kỹ #2171 type16');
    assert.ok(!ctx2.line.includes('unknown_scene_2171'), ctx2.line);
  } finally {
    globalThis.KVPV_FAR_SCOPE = keepScope;
    globalThis._C._Mn._Cn.currentID = keepMap;
    globalThis._Ba._$a._yo.ins.intoSce = keepInto;
    globalThis._ft._po = keepPo;
    brain.context({ force: true });
  }
});

test('missing diag sources become unknown+reason, never guessed 305', () => {
  const keepSkill = globalThis.KVPV_SKILL_PACKAGE_PLAYER;
  const keepComp = globalThis.KVPV_COMPANION_COMBAT;
  globalThis.KVPV_SKILL_PACKAGE_PLAYER = {};
  globalThis.KVPV_COMPANION_COMBAT = {};
  try {
    const ctx = brain.context({ force: true });
    assert.equal(ctx.ring.goal, null, 'no guessed ring goal without diag');
    assert.equal(ctx.skills.basic.unknownReason, 'skill_package_context_diag_unavailable');
    assert.equal(ctx.skills.phiPhong.unknownReason, 'skill_package_context_diag_unavailable');
    assert.equal(ctx.companions.pet.unknownReason, 'companion_context_diag_unavailable');
    assert.match(ctx.line, /\? \(skill_package_context_diag_unavailable\)/);
    assert.ok(ctx.missing.some(m => m.field === 'ring.goal'));
    assert.equal(ctx.quality, 'partial');
  } finally {
    globalThis.KVPV_SKILL_PACKAGE_PLAYER = keepSkill;
    globalThis.KVPV_COMPANION_COMBAT = keepComp;
    brain.context({ force: true });
  }
});

test('heartbeat sampled in autoPveTick, throttled, logged, kill-switch + autoPve-off reason', () => {
  const st = brain.heartbeat.status();
  assert.equal(st.running, true, 'autoPve timer owns sampling');
  assert.ok(st.totalSamples >= 1, 'sampled on start tick');
  assert.ok(infoLines.some(l => l.startsWith('[KVPV CONTEXT] Map: Thiên Quan')),
    'console.info readable line on first sample');
  const samples = st.totalSamples;
  fireTimers();
  assert.equal(brain.heartbeat.status().totalSamples, samples, '5s throttle holds');
  assert.ok(brain.heartbeat.log(5).length >= 1);
  assert.equal(brain.heartbeat.setEnabled(false).reason, 'heartbeat_disabled');
  brain.heartbeat.setEnabled(true);
  brain.heartbeat.config.enabled = false;
  const off = brain.context();
  assert.equal(off.quality, 'unavailable');
  assert.equal(off.reason, 'context_disabled');
  brain.heartbeat.config.enabled = true;
  brain.stopAutoPve();
  const ctx = brain.context({ force: true });
  assert.match(ctx.heartbeat.reason, /^auto_pve_off:/, 'unknown reason when autoPve off');
  assert.equal(ctx.heartbeat.running, false);
});

test('monitor EVAL: ctx passthrough, blockedBy object + red-dot array + no guessed goal/map', () => {
  const monitor = require(path.join(ROOT, 'monitor-local.cjs'));
  globalThis.KVPV_SKILL_PACKAGE_PLAYER = { status: () => ({ running: true, fastCasts: 42,
    castBlock: null, lastReason: '', blockedBy: { positioning: 979, cooldown: 3 },
    thGate: { readyCount: 2, minDurMs: 7000, thRejectHeld: 0, animWait: false } }) };
  globalThis.KVPV_RED_DOT_MODULE = { status: () => ({ enabled: true, reason: 'x',
    pending: [{ id: 'svipRewards325' }, { id: 'mail' }] }),
    ownsProgression: () => false };
  globalThis.KVPV_RANGE_KEEP310 = { status: () => ({ enabled: true, distance: 305,
    goal: null, reason: 'r' }) };
  globalThis.KVPV_FAR_SCOPE = { status: () => ({}) };
  globalThis.KVPV_CONTEXT_BRAIN = { context: () => ({ line: 'CTXLINE', signature: 'sig1' }) };
  globalThis.KVPV_BOT_MANAGER = {};
  const row = eval(monitor.EVAL_EXPR);
  assert.equal(row.ctx.line, 'CTXLINE');
  assert.equal(row.skillPackage.reason, 'positioning×979');
  assert.ok(!JSON.stringify(row).includes('[object Object]'));
  assert.equal(row.redDotPending, 'svipRewards325, mail');
  assert.equal(row.range310.goal, null, 'goal unknown, not guessed 305');
  assert.equal(row.map, '? (scope_unknown)', 'map unknown, not guessed OUTSIDE');
});

test('08/50 contextDiag + last-cast stamps, no cast/gate change markers', () => {
  const s08 = read('esm/modules/08-range-evidence.mjs');
  assert.match(s08, /function contextDiag\(\)/);
  assert.match(s08, /ST\.lastThId=numOf\(id\)/);
  assert.match(s08, /ST\.lastBasicId=numOf\(id\)/);
  assert.match(s08, /cloakIllusionId\(numOf\(id\)\)\)\{ST\.lastCloakAttemptId=numOf\(id\);ST\.lastCloakAttemptAt=stamp;\}/);
  assert.match(s08, /status,contextDiag,report/);
  assert.match(s08, /goalReason:farRing\?null:'not_far_ring_scope'/);
  const s50 = read('esm/modules/50-companion-combat.mjs');
  assert.match(s50, /function contextDiag\(\)/);
  assert.match(s50, /lastCastAtByCompanion/);
  assert.match(s50, /S\.inRangeByCompanion\[key\]=diagInRange/);
  assert.match(s50, /S\.cooldownWaitByCompanion\[key\]=diagCooldownWaitMs/);
  assert.match(s50, /function stampSyncReason/);
  assert.match(s50, /\{sync,status,contextDiag,start,stop/);
});

test('43 context block reads no heavy status; monitor/popup render context', () => {
  const s43 = read('esm/modules/43-context-brain.mjs');
  const block = s43.slice(s43.indexOf('Context awareness'), s43.indexOf('M2 Unified'));
  // statusLite (cheap, bounded) is allowed; only the heavy full status() is banned.
  assert.ok(!block.includes('KVPV_RED_DOT_MODULE?.status?.('), 'no heavy red-dot status');
  assert.ok(!block.includes('KVPV_RED_DOT_MODULE?.status()'), 'no heavy red-dot status');
  assert.ok(!block.includes('KVPV_SKILL_PACKAGE_PLAYER?.status'), 'diag only, no 08 status');
  assert.ok(!block.includes('KVPV_COMPANION_COMBAT?.status'), 'diag only, no 50 status');
  assert.match(s43, /try\{heartbeatSample\(\);\}catch\(_\)\{\}/);
  const mon = read('monitor-local.cjs');
  assert.match(mon, /KVPV_CONTEXT_BRAIN\?\.context/);
  assert.match(mon, /function contextCard\(c\)/);
  assert.match(mon, /ctxSig!==prev\.ctxSig\)pushLog\(who,'Context: '/);
  assert.equal((mon.match(/ctx:row\.ctx\|\|null/g) || []).length, 2, 'copy + export include ctx');
  assert.ok(!mon.includes("||'OUTSIDE'"), 'no guessed OUTSIDE in monitor');
  assert.ok(!mon.includes('goal_unknown') === false);
  const core = read('live/core.cjs');
  assert.match(core, /KVPV_CONTEXT_BRAIN\?\.context/);
  assert.match(core, /fmtBlocked\(th\.blockedBy\)/);
  assert.ok(!core.includes("||'OUTSIDE'"), 'no guessed OUTSIDE in popup payload');
  const popup = read('edge-addon/popup.js');
  assert.match(popup, /ctxLine/);
  assert.match(popup, /context_brain_unavailable/);
});

console.info = realInfo;

test('Chúa Tể Thiên Mộ 3001/3002 type62 không còn unknown_scene (live 2026-12-21)', () => {
  const keepScope = globalThis.KVPV_FAR_SCOPE;
  const keepMap = globalThis._C._Mn._Cn.currentID;
  const keepInto = globalThis._Ba._$a._yo.ins.intoSce;
  const keepPo = globalThis._ft._po;
  try {
    for (const id of [3001, 3002]) {
      globalThis._C._Mn._Cn.currentID = id;
      globalThis._Ba._$a._yo.ins.intoSce = [id];
      globalThis._ft._po = { ins: { getCfgById: x => x === id
        ? [id, '', 0, 0, 0, 0, 0, 62] : null } };
      globalThis.KVPV_FAR_SCOPE = { status: () => ({ inside: false, kind: 'OUTSIDE',
        effectiveKind: null, physical: null, current: id, floor: null }) };
      brain.snapshot({ force: true });
      const ctx = brain.context({ force: true });
      assert.equal(ctx.map.label, 'Chúa Tể Thiên Mộ #' + id + ' type62');
      assert.ok(!ctx.line.includes('unknown_scene_' + id), ctx.line);
    }
  } finally {
    globalThis.KVPV_FAR_SCOPE = keepScope;
    globalThis._C._Mn._Cn.currentID = keepMap;
    globalThis._Ba._$a._yo.ins.intoSce = keepInto;
    globalThis._ft._po = keepPo;
    brain.context({ force: true });
  }
});
