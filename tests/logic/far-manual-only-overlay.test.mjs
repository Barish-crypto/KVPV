/* Manual-only Linh Lung / Phù Văn (Abigail, 2026-12-21): hai module này
 * không tự động bật — chỉ khi bấm element/nút overlay mới vào. Quest
 * clear hay đủ 3 stack không tự mở Linh Lung/Phù Văn; Thiên Quan giữ
 * nguyên (đủ 3 stack tự vượt). Overlay nằm góc trên màn hình.
 *   node --test tests/logic/far-manual-only-overlay.test.mjs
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
globalThis.__KVPV_BUNDLE_BUILD = 'manualonly0';
const stageModel = { auto: false, curLv: 10, curWare: 0 };
globalThis._Ba = {
  _rJ: { _O$: { ins: { actorId: ACTOR, isDead: false, level: 967 } } },
  _Co: { _Mo: { ins: stageModel } },
  _$a: { SceneUtil: { isCommonScene: true, curScene: 1 },
         _yo: { ins: { isInMission: false, intoSce: [1] } } },
};
globalThis._ft = { _h$: { ins: { getCfgByLv: () => [2997, 0, 3] } } };
globalThis.KVPV_V1 = { build: 'manualonly0',
  timers: { setInterval: () => 1, clearInterval: () => {} } };
globalThis.KVPV_ENTRY_POLICY = { manual: false };
globalThis.KVPV_EVENT_PRIORITY = { hold: () => null };
globalThis.KVPV_WORLD_EYE = { status: () => ({ actions: [] }) };
globalThis.KVPV_FAR_SCOPE = { status: () => ({ inside: false, kind: null, current: 1, floor: null }) };

const slice = (source, items) => ({
  source, actor: ACTOR, at: Date.now(), ttlMs: 20000,
  enabled: true, manualOff: false, quality: 'ok', unknownReason: null, items,
});
const done = id => ({ id, label: id, state: 'done', reason: 'done', nextAt: null, owner: 'x' });
// Mọi việc đã xong: quest-first clear.
globalThis.KVPV_QUEST_PRIORITY = {
  status: () => ({ priority: false, reason: 'quest_first', task: null, levelGoal: null }),
  remainingWork: () => slice('quest', [done('main_quest')]),
};
globalThis.KVPV_DAILY = {
  quickState: () => ({ running: true, job: 'rảnh', step: '-', owner: 'daily' }),
  tuVuotCanRun: () => true, tuVuotIdle: () => false,
  tuVuotStart: () => {}, tuVuotStop: () => {},
  remainingWork: () => slice('daily', [done('daily_jobs')]),
};
globalThis.KVPV_RED_DOT_MODULE = {
  ownsProgression: () => false,
  remainingWork: () => ({ red_dot: slice('red_dot', [done('no_lit_red_dots')]),
                          mail: slice('mail', [done('no_mail')]) }),
};
globalThis.KVPV_PARALLEL_ACTIONS = { remainingWork: () => slice('parallel', [done('p')]) };
globalThis.KVPV_LILIAN_TEAM_REWARDS = { remainingWork: () => slice('lilian', [done('l')]) };

const mod = await import(pathToFileURL(path.join(ROOT, 'esm/modules/43-context-brain.mjs')).href);
mod.initialize();
const brain = globalThis.KVPV_CONTEXT_BRAIN;

test('quest clear + đủ 3 stack vẫn không tự mở Linh Lung/Phù Văn; Thiên Quan giữ nguyên', () => {
  stageModel.curWare = 3;
  for (const kind of ['LINH_LUNG', 'PHU_VAN']) {
    const gate = brain.farRingGate({ force: true, kind });
    assert.equal(gate.allow, false, kind + ' không tự bật');
    assert.equal(gate.reason, 'manual_overlay_required_' + kind.toLowerCase());
  }
  // Thiên Quan / no-kind không đổi: đủ stack hoặc quest clear là mở.
  assert.equal(brain.farRingGate({ force: true, kind: 'THIEN_QUAN' }).allow, true);
  assert.equal(brain.farRingGate({ force: true }).allow, true);
  stageModel.curWare = 0;
  assert.equal(brain.farRingGate({ force: true, kind: 'LINH_LUNG' }).allow, false,
    'quest clear một mình cũng không mở Linh Lung');
  assert.equal(brain.farRingGate({ force: true, kind: 'PHU_VAN' }).allow, false);
});

test('chỉ bấm overlay mới mở đúng map đó; bấm lại tắt', () => {
  let llStarts = 0, pvStarts = 0;
  globalThis.KVPV_LINHLUNG_TH = { start: () => llStarts++, stop: () => {} };
  globalThis.KVPV_RUNE_BOSS = { start: () => pvStarts++, stop: () => {} };

  brain.requestFarRing('LINH_LUNG');
  assert.equal(llStarts, 1);
  let gate = brain.farRingGate({ force: true, kind: 'LINH_LUNG' });
  assert.equal(gate.allow, true);
  assert.equal(gate.reason, 'manual_overlay_linh_lung');
  assert.equal(brain.farRingGate({ force: true, kind: 'PHU_VAN' }).allow, false);
  brain.requestFarRing('LINH_LUNG'); // bấm lại = tắt
  gate = brain.farRingGate({ force: true, kind: 'LINH_LUNG' });
  assert.equal(gate.allow, false);
  assert.equal(gate.reason, 'manual_overlay_required_linh_lung');

  brain.requestFarRing('PHU_VAN');
  assert.equal(pvStarts, 1);
  gate = brain.farRingGate({ force: true, kind: 'PHU_VAN' });
  assert.equal(gate.allow, true);
  assert.equal(gate.reason, 'manual_overlay_phu_van');
  brain.requestFarRing('PHU_VAN');
  assert.equal(brain.farRingGate({ force: true, kind: 'PHU_VAN' }).allow, false);
});

test('source pins: overlay góc trên, 17/25 start chỉ khi có phiên overlay', () => {
  const brain43 = read('esm/modules/43-context-brain.mjs');
  // Overlay DOM removed 2027-01-01 ("chỉ cập nhật qua dashboard"):
  // no on-screen buttons; requestFarRing/manualFarStatus API remains
  // and the manual-only gate below is unchanged.
  assert.doesNotMatch(brain43, /kvpv-far-overlay/, 'không còn overlay DOM trên màn hình');
  assert.doesNotMatch(brain43, /position:fixed;left:8px;top:8px/, 'không còn nút overlay góc trên');
  assert.doesNotMatch(brain43, /top:42%/, 'không còn overlay giữa màn hình');
  assert.match(brain43, /requestFarRing/, 'API phiên manual còn cho dashboard');
  assert.match(brain43, /manual_overlay_required_/);

  const ll = read('esm/modules/17-linh-lung-th.mjs');
  assert.match(ll, /manual_overlay_required/);
  assert.match(ll, /let enabled=false,manualStopped=readOff\(\)/,
    'Linh Lung mặc định tắt, không kế thừa enabled cũ');
  assert.match(ll, /manualFarStatus\?\.\(\)\?\.kinds\?\.includes\('LINH'\+'_LUNG'\)/);

  const rune = read('esm/modules/25-rune-boss.mjs');
  assert.match(rune, /const S=\{enabled:false/);
  assert.match(rune, /manual_overlay_required/);
  assert.match(rune, /manualFarStatus\?\.\(\)\?\.kinds\?\.includes\('PHU'\+'_VAN'\)/);
  assert.doesNotMatch(rune, /enabled:same\?carry\.enabled:true/,
    'Phù Văn không tự bật lại sau reload');

  const pv = read('esm/modules/16-phu-van-th.mjs');
  // 16 không còn nhánh finishing manualPhu (dead từ khi guard quest-first
  // gỡ 2026-12-24, gate luôn clear) nhưng vẫn phải gọi farRingGate mỗi
  // lượt để gia hạn phiên manual khi đang trong map far.
  assert.match(pv, /farRingGate\?\.\(GATE_OPTS\)/);
});

test('Thien Quan 3/3 stack xuyen phien manual Linh Lung (live 2026-12-25 18:53)', () => {
  globalThis.KVPV_LINHLUNG_TH = { start: () => {}, stop: () => {} };
  brain.requestFarRing('LINH_LUNG');
  stageModel.curWare = 3;
  const gate = brain.farRingGate({ force: true, kind: 'THIEN_QUAN' });
  assert.equal(gate.allow, true, 'TQ du stack khong bi phien manual chan');
  assert.equal(gate.reason, 'tu_vuot_stack_ready_over_manual');
  brain.requestFarRing('LINH_LUNG');
  stageModel.curWare = 0;
});

test('inside Thien Quan gia (scope lech map that) khong chan phien Linh Lung', () => {
  // Live 2026-12-26 07:01: overlay "trong map 305" + Linh Lung "dang
  // vao" mai khong vao vi gate tin inside gia va wait_exit vinh vien.
  globalThis.KVPV_LINHLUNG_TH = { start: () => {}, stop: () => {} };
  globalThis.KVPV_FAR_SCOPE = { status: () =>
    ({ inside: true, kind: 'THIEN_QUAN', effectiveKind: 'THIEN_QUAN',
       current: 2996, floor: null }) };
  globalThis._C = { _Mn: { _Cn: { currentID: 2998 } } }; // map that khac scope
  brain.requestFarRing('LINH_LUNG');
  const gate = brain.farRingGate({ force: true, kind: 'LINH_LUNG' });
  assert.equal(gate.allow, true, 'inside gia khong wait_exit');
  assert.equal(gate.reason, 'manual_overlay_linh_lung');
  brain.requestFarRing('LINH_LUNG');
  delete globalThis._C;
  globalThis.KVPV_FAR_SCOPE = { status: () =>
    ({ inside: false, kind: null, current: 1, floor: null }) };
});

test('Linh Lung va Phu Van giu phien doc lap, khong loai tru nhau', () => {
  globalThis.KVPV_LINHLUNG_TH = { start: () => {}, stop: () => {} };
  globalThis.KVPV_RUNE_BOSS = { start: () => {}, stop: () => {} };
  brain.requestFarRing('LINH_LUNG');
  brain.requestFarRing('PHU_VAN');
  assert.deepEqual([...brain.manualFarStatus().kinds].sort(), ['LINH_LUNG','PHU_VAN']);
  assert.equal(brain.farRingGate({force:true,kind:'LINH_LUNG'}).allow, true);
  assert.equal(brain.farRingGate({force:true,kind:'PHU_VAN'}).allow, true);
  brain.requestFarRing('LINH_LUNG');
  assert.deepEqual(brain.manualFarStatus().kinds, ['PHU_VAN']);
  brain.requestFarRing('PHU_VAN');
});

test('Linh Lung armed + TQ manualForce: TQ thang, entry Linh Lung cho', () => {
  // Live 2026-12-26 07:44: armed Linh Lung session raced TQ
  // exit-first and the actor landed in Linh Lung train instead.
  globalThis.KVPV_LINHLUNG_TH = { start: () => {}, stop: () => {} };
  globalThis.KVPV_RUNE_BOSS = { start: () => {}, stop: () => {} };
  brain.requestFarRing('LINH_LUNG');
  brain.requestFarRing('PHU_VAN');
  globalThis.__KVPV_TQ_MANUAL_FORCE_UNTIL = Date.now() + 120000;
  for (const kind of ['LINH_LUNG', 'PHU_VAN']) {
    const gate = brain.farRingGate({ force: true, kind });
    assert.equal(gate.allow, false, kind + ' cho TQ manualForce');
    assert.equal(gate.reason, 'manual_overlay_wait_tq_manual_force');
  }
  assert.equal(brain.farRingGate({ force: true, kind: 'THIEN_QUAN' }).allow,
    true, 'Thien Quan khong bi chan boi chinh manualForce');
  delete globalThis.__KVPV_TQ_MANUAL_FORCE_UNTIL;
  assert.equal(brain.farRingGate({ force: true, kind: 'LINH_LUNG' }).allow,
    true, 'het cua so TQ: phien Linh Lung armed chay tiep');
  brain.requestFarRing('LINH_LUNG');
  brain.requestFarRing('PHU_VAN');
});
