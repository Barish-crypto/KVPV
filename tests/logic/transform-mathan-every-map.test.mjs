import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
const read = (f) => readFileSync(new URL('../../esm/modules/' + f, import.meta.url), 'utf8');
// Abigail 2026-12-20: tự bấm biến thân + Ma Thần Nộ trong MỌI map, liên tục.
// Only manual-off / dead / universal (spend) halt may hold either press.
test('09 transform presses on every map: no boss/target/range/cooldown/event/UI gate', () => {
  const src = read('09-tq-ma-than.mjs');
  assert.doesNotMatch(src, /waiting_type1_boss|waiting_valid_target|waiting_valid_range/);
  assert.doesNotMatch(src, /say\('event_priority'\)|say\('user_ui'\)|say\('native_cooldown'\)/);
  assert.doesNotMatch(src, /isValidTarget|isValidRange|isCooldown/);
  assert.match(src, /rpc\.Transforming\(\)/);
  // safety kept
  assert.match(src, /manual_combat/);
  assert.match(src, /say\('dead'\)/);
  assert.match(src, /__KVPV_UNIVERSAL_HALTED/);
  assert.match(src, /allowKNB: false/);
});
test('13 transform fallback has no basic-only/target/UI/movement gate', () => {
  const src = read('13-transform-skills.mjs');
  assert.doesNotMatch(src, /player_basic8001_only|waiting_coordinated_pvp_target|waiting_native_movement/);
  assert.doesNotMatch(src, /__KVPV_USER_UI_UNTIL/);
  assert.match(src, /delegated_ma_than_transform/);
  assert.match(src, /activationReason='dead'/);
  assert.match(src, /KVPV_ENTRY_POLICY\?\.manual/);
});
test('79 summon: no event/UI gate, cycle latch reopens, attempts reopen after pause', () => {
  const src = read('79-mathan-rage.mjs');
  assert.doesNotMatch(src, /S\.reason='event_priority'|S\.reason='user_ui'/);
  assert.match(src, /S\.doneKey='';S\.cycleKey='';S\.attemptsThisCycle=0/);
  assert.match(src, /S\.attemptsThisCycle=0;S\.nextRetryAt=Date\.now\(\)\+cfg\.maxBackoffMs/);
  assert.match(src, /S\.reason='dead'/);
  assert.match(src, /allowKNB:false/);
});
test('04 summon owner: no permanent halt, key latch clears, safety gates present', () => {
  const src = read('04-engine.mjs');
  assert.doesNotMatch(src, /ma\.halted=true/);
  assert.match(src, /ma\.lastKey='';ma\.attemptsThisCycle=0;ma\.reason='Ma Thần đã được triệu hồi'/);
  assert.match(src, /ma\.reason='universal_halt'/);
  assert.match(src, /ma\.reason='manual_combat'/);
  assert.match(src, /ma\.reason='dead'/);
  assert.match(src, /attemptsThisCycle>=4/);
});
test('04 BIENTHAN33 fallback: halt/manual hold, native reject cooldown used', () => {
  const src = read('04-engine.mjs');
  assert.match(src, /S\.retryAfter=S\.lastAttempt\+C\.nativeRejectCooldownMs/);
  assert.match(src, /S\.lastReason='universal_halt'/);
  assert.match(src, /S\.lastReason='manual_combat'/);
});
