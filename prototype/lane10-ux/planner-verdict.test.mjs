import test from 'node:test';
import assert from 'node:assert/strict';
import { plannerVerdictLine } from './planner-verdict.mjs';
test('collecting nêu số mẫu còn thiếu', () => {
  assert.match(plannerVerdictLine({ verdict: 'collecting', effectiveSamples: 5, maeSamples: 2 }), /thiếu 15 mẫu hiệu dụng, 8 mẫu sai số/);
});
test('ready nêu EV và sai số', () => {
  assert.match(plannerVerdictLine({ verdict: 'ready_to_discuss_live', evDelta: 19, maeMinutes: 3, effectiveSamples: 25 }), /sẵn sàng bàn bật live: EV \+19/);
});
test('thiếu dữ liệu không hứa live', () => {
  assert.match(plannerVerdictLine({}), /đang học \(shadow\)/);
});
