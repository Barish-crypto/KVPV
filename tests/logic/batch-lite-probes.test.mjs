import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
const read = (f) => readFileSync(new URL('../../esm/modules/' + f, import.meta.url), 'utf8');
test('batch lite probes carry needed fields', () => {
  assert.ok(read('04-engine.mjs').includes('observedDangerRadius:S.observedDangerRadius'));
  assert.ok(read('08-range-evidence.mjs').includes('confirmedSkillCount:confirmedSkillCount()'));
  assert.ok(read('09-modes.mjs').includes('evidence.confirmedSkillCount'));
});
test('tower lite probes in 29/33', () => {
  assert.ok(read('04-engine.mjs').includes('pendingClaim:S.claim?.key'));
  assert.ok(read('29-quest-goals.mjs').includes('statusLite'));
  assert.ok(read('33-progress-planner.mjs').includes('statusLite'));
});
test('HITRUN_AUTO lite + five via lite', () => {
  assert.ok(read('04-engine.mjs').includes('timerActive:timer!==null,lastMode'));
  assert.ok(read('18-supervisors.mjs').includes('statusLite'));
});
test('V127 lite probe', () => {
  assert.ok(read('07-tuyet-hoc.mjs').includes('nextImpactInMs'));
  assert.ok(read('04-engine.mjs').includes('nextImpactInMs:s.nextImpactInMs'));
});
test('scene statusLite owner probe', () => {
  assert.ok(read('02-scene.mjs').includes('statusLite(){const l=lease()'));
  assert.ok(read('01-red-dot-module.mjs').includes('scene?.statusLite'));
});
test('timeline occurrences cached per second', () => {
  assert.ok(read('03-timeline.mjs').includes('occCache'));
});
test('daily trial hasPriority memoized', () => {
  assert.ok(read('20-daily-trial.mjs').includes('hasPriorityMemo'));
});
test('cloak ids refresh without status call', () => {
  const s = read('08-range-evidence.mjs');
  assert.ok(s.includes('listRef'));
  assert.ok(s.includes('refreshCloakIllusion(),hasId(cloakIllusion.ids'));
});
test('tq learned ids cached by roster sig', () => {
  assert.ok(read('08-range-evidence.mjs').includes('tqLearnedSig'));
});
test('preview tracks picked row', () => {
  assert.ok(read('50-companion-combat.mjs').includes('pickedRow'));
});
test('keeper anchor via lite', () => {
  assert.ok(read('09-range-keeper310.mjs').includes('statusLite'));
  assert.ok(read('08-range-evidence.mjs').includes('centreTap:{active:ST.centerTap'));
});
test('rune floor without status call', () => {
  assert.ok(!read('00-far-scope.mjs').includes('status?.().pending'));
});
test('eight floor lite', () => {
  assert.ok(read('14-eight-floor.mjs').includes('statusLite'));
});
test('dragon/tien-ton lite', () => {
  assert.ok(read('75-dragon-boat-auto.mjs').includes('statusLite'));
  assert.ok(read('74-tien-ton-native-auto.mjs').includes('statusLite'));
});
test('red navigator lite', () => {
  assert.ok(read('44-red-navigator.mjs').includes('statusLite'));
});
test('daily trial lite', () => {
  assert.ok(read('20-daily-trial.mjs').includes('statusLite'));
});
test('tq auto lite', () => {
  assert.ok(read('11-auto-tianquan.mjs').includes('statusLite'));
});
test('tq scope status memoized', () => {
  assert.ok(read('00-thienquan-scope.mjs').includes('statusMemo'));
});
test('86 slow poll outside scope', () => {
  assert.ok(read('86-dinh-cao-basic-combo.mjs').includes('scheduleTick(100)'));
});
test('85 slow poll outside event', () => {
  assert.ok(read('85-le-hoi-khu-thu-boss.mjs').includes('scheduleTick(100)'));
});
test('weekday formatter cached', () => {
  assert.ok(read('01-red-dot-module.mjs').includes('weekdayFmt'));
});
test('no bare W in daily closure', () => {
  const s = read('03-daily-core.mjs');
  assert.ok(s.includes("W.KVPV_STAGE_AUTO?.request?.(m,'03-daily-tuvuot'"));
  assert.ok(s.includes('const guard=W.KVPV_SMELT_GUARD'));
  assert.ok(!read('04-engine.mjs').includes("'04-daily-tuvuot'"));
});
test('yieldStageForCombat no dead probe', () => {
  assert.ok(!read('02-scene.mjs').includes('const l=lease(),scope='));
});
test('33 no dead tower probe', () => {
  assert.ok(!read('33-progress-planner.mjs').includes('const tower='));
});
test('holy tag key single stringify', () => {
  assert.ok(read('72-desktop-control.mjs').includes('holyTagAppliedKey=tagKey'));
});
test('attr ring splice trim', () => {
  assert.ok(read('00-bot-manager.mjs').includes('attrRing.splice'));
});
test('keeper low HP never blocks move-out to ring (Abigail 2026-12-26)', () => {
  const s = read('09-range-keeper310.mjs');
  assert.ok(!s.includes('low_hp_keep_fighting'));
  assert.ok(!s.includes('S.hpPct<=35&&d<hold'));
});
test('basic310 has no low-HP stop-cast gate (Abigail 2026-12-26)', () => {
  const s = read('84-basic310-universal.mjs');
  assert.ok(!s.includes("S.reason='hp_low_stop_cast'"));
  assert.ok(s.includes('low_hp_wait_removed'));
});
