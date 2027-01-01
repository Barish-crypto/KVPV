import test from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync, readdirSync } from 'node:fs';
const read = (f) => readFileSync(new URL('../../esm/modules/' + f, import.meta.url), 'utf8');
// Abigail 2026-12-20: tự bấm biến thân + Ma Thần Nộ trong MỌI map, liên tục.
// Only manual-off / dead / universal (spend) halt may hold either press.
test('13 transform presses on every map: no boss/target/range/cooldown/event/UI gate', () => {
  // 09-tq-ma-than (the former every-map presser) was deleted with the
  // 04/07/09 cast stack; 13-transform-skills activate() is the remaining
  // presser and keeps the every-map, safety-only-gates contract.
  assert.equal(existsSync(new URL('../../esm/modules/09-tq-ma-than.mjs', import.meta.url)), false,
    '09-tq-ma-than.mjs is absent');
  assert.ok(!readFileSync(new URL('../../esm/manifest.json', import.meta.url), 'utf8')
    .includes('09-tq-ma-than'), '09-tq-ma-than is not in esm/manifest.json');
  const src = read('13-transform-skills.mjs');
  assert.doesNotMatch(src, /waiting_type1_boss|waiting_valid_target|waiting_valid_range/);
  assert.doesNotMatch(src, /activationReason='event_priority'|activationReason='user_ui'|activationReason='native_cooldown'/);
  assert.doesNotMatch(src, /isValidTarget|isValidRange|isCooldown/);
  assert.match(src, /rpc\.Transforming\(\)/);
  // safety kept: only dead / manual / universal halt hold the press
  assert.match(src, /activationReason='manual_combat'/);
  assert.match(src, /activationReason='dead'/);
  assert.match(src, /__KVPV_UNIVERSAL_HALTED/);
  // free strength only: native local block retries, never buys strength
  assert.match(src, /native_locally_blocked_retry_after_3s/);
  assert.doesNotMatch(src, /allowKNB:\s*true/);
});
test('13 transform fallback has no basic-only/target/UI/movement gate', () => {
  const src = read('13-transform-skills.mjs');
  assert.doesNotMatch(src, /player_basic8001_only|waiting_coordinated_pvp_target|waiting_native_movement/);
  assert.doesNotMatch(src, /__KVPV_USER_UI_UNTIL/);
  // No delegation: 09-tq-ma-than is deleted, 13 is the remaining presser;
  // the old probe called an undefined identifier and blocked every press.
  assert.doesNotMatch(src, /delegated_ma_than_transform/);
  assert.doesNotMatch(src, /__getKVPV14\s*\(/);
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
test('79 summon owner: no permanent halt, key latch clears, safety gates present', () => {
  // The 04 maAPI summon owner was deleted; 79-mathan-rage (waitAck
  // successor) is the single remaining summon sender.
  assert.equal(existsSync(new URL('../../esm/modules/04-engine.mjs', import.meta.url)), false,
    '04-engine.mjs is absent');
  const src = read('79-mathan-rage.mjs');
  assert.doesNotMatch(src, /S\.halted=true/);
  assert.match(src, /S\.doneKey='';S\.cycleKey='';S\.attemptsThisCycle=0/);
  assert.match(src, /S\.reason='universal_halt'/);
  assert.match(src, /S\.reason='manual_combat'/);
  assert.match(src, /S\.reason='dead'/);
  assert.match(src, /S\.attemptsThisCycle>=cfg\.maxAttemptsPerCycle/);
  assert.match(src, /await waitAck\(6365,cfg\.ackTimeoutMs/);
});
test('BIENTHAN33 fallback gone with 04; 13 keeps halt/manual hold + reject retry', () => {
  const dir = new URL('../../esm/modules/', import.meta.url);
  for (const f of readdirSync(dir).filter(n => n.endsWith('.mjs')))
    assert.ok(!readFileSync(new URL(f, dir), 'utf8').includes('BIENTHAN33'),
      f + ' must not reintroduce BIENTHAN33');
  const src = read('13-transform-skills.mjs');
  // native reject: bounded 3s local retry guard, no permanent latch
  assert.match(src, /Date\.now\(\)-lastRequestAt<3000/);
  assert.match(src, /activationReason='native_locally_blocked_retry_after_3s'/);
  assert.match(src, /__KVPV_UNIVERSAL_HALTED/);
  assert.match(src, /activationReason='manual_combat'/);
});
