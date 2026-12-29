/* Abigail 2026-12-26 10:52 "check xem module nào làm nó nhảy liên tục".
 * Culprits: 00-skill-pacing orbit (200ms spot/arc moves + backoff reissue),
 * native chase passing keeper guard, 08 centre-tap per wave. One owner. */
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
const read = p => readFileSync(new URL('../../' + p, import.meta.url), 'utf8');
const pacing = read('esm/modules/00-skill-pacing.mjs');
const keeper = read('esm/modules/09-range-keeper310.mjs');
const range = read('esm/modules/08-range-evidence.mjs');
const basic = read('esm/modules/84-basic310-universal.mjs');

test('orbit spot/arc movement off, stand latched cast', () => {
  assert.match(pacing, /if\(!farStandoffOff\(\)\)\{spots\.holding=false/);
  assert.match(pacing, /far_scope_backoff_in_flight/);
  assert.match(pacing, /now-orbit\.lastAt<3000&&ctx\.mover\.running/);
});
test('keeper blocks native inward chase while latched', () => {
  assert.match(keeper, /dNext<hold-C\.latchIn/);
  assert.match(keeper, /blockedByReason\.blocked_native_approach_for_close_skill\+\+/);
});
test('move attribution names the owner module', () => {
  for (const [src, mod] of [[pacing,'00-skill-pacing-orbit'],[keeper,'09-range-keeper310'],[basic,'84-basic310-universal']]) {
    assert.match(src, new RegExp(`kind:'move\\.request',module:'${mod}'`));
  }
  assert.match(keeper, /kind:'move\.blocked',module:'09-range-keeper310'/);
});
test.skip('08 centre tap skipped when ring latched', () => {
  assert.match(range, /precastCentreLatchedSkips/);
  assert.match(range, /ringLatched\(radius\(r\.a,r\.c\.target\),targetDistance\(\)\)/);
});

test('Chii culprits: one far-ring owner 08, HitRun/TQ timer yield', () => {
  const engine = read('esm/modules/04-engine.mjs');
  const tq = read('esm/modules/11-auto-tianquan.mjs');
  assert.match(pacing, /far_ring_owner_08/);
  assert.match(engine, /far-ring-owner-08/);
  assert.match(tq, /tq_timer_yield_other_far_or_dead/);
});
