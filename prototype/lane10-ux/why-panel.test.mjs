import assert from 'node:assert/strict';
import test from 'node:test';
import { buildWhyPanel, demoWhySnapshot, explainReason } from './why-panel.mjs';

const NOW = Date.parse('2026-12-20T01:00:00+07:00');
const at = (minutes) => new Date(NOW + minutes * 60000).toISOString();

test('dịch mã lý do thật của runtime', () => {
  assert.equal(explainReason('waiting_server_ack').text, 'chờ server xác nhận');
  assert.match(explainReason('quest_first_unfinished_quest').text, /chưa xong nhiệm vụ/);
  assert.match(explainReason('farm_rest').text, /nhường lượt cho daily/);
  assert.equal(explainReason('waiting_priority_tier1_03-daily-core.js').text,
    'chờ lượt ưu tiên P1 · 03-daily-core.js đang giữ quyền');
  assert.match(explainReason('waiting_server_ack_bag').text, /chờ server xác nhận \(bag\)/);
});

test('mã lạ hiện nguyên văn, không bịa nghĩa; lý do cần người được đánh dấu', () => {
  const unknown = explainReason('waiting_something_new_xyz');
  assert.equal(unknown.category, 'unknown');
  assert.match(unknown.text, /chưa có bản dịch/);
  assert.match(unknown.text, /waiting_something_new_xyz/);
  assert.equal(explainReason('waiting_actor').category, 'human');
  assert.equal(explainReason('').category, 'unknown');
});

test('panel: holder, hàng chờ, farm nghỉ, sự kiện chỉ nhắc', () => {
  const panel = buildWhyPanel(demoWhySnapshot(NOW), { now: NOW });
  assert.match(panel.markdown, /Đang giữ lượt: Thí luyện ngày · đã giữ 3 phút · chờ server xác nhận/);
  assert.match(panel.markdown, /Farm: farm đang nghỉ/);
  assert.match(panel.markdown, /còn 4 phút/);
  assert.match(panel.markdown, /mở sau 12 phút · đóng sau 42 phút · chỉ nhắc, bot không tự vào/);
  assert.equal(panel.flags.length, 0);
});

test('giữ lượt quá lâu thì gắn cờ dấu hiệu kẹt, không kết luận', () => {
  const panel = buildWhyPanel({
    holder: { label: 'Daily', sinceAt: at(-25), reason: 'waiting_server_ack' },
    waiting: [{ label: 'Việc lạ', reason: 'waiting_new_code', sinceAt: at(-20) }],
  }, { now: NOW });
  assert.equal(panel.flags.length, 2);
  assert.match(panel.markdown, /có thể đang kẹt/);
  assert.match(panel.markdown, /không phải kết luận/);
  assert.match(panel.markdown, /\[mã lạ\]/);
});

test('snapshot rỗng/thiếu trường không crash, không bịa holder', () => {
  for (const snap of [undefined, null, {}, { waiting: 'nope' }, { holder: {} }]) {
    assert.match(buildWhyPanel(snap, { now: NOW }).markdown, /Vì sao bot/);
  }
  assert.match(buildWhyPanel({}, { now: NOW }).markdown, /chưa rõ/);
  const dead = buildWhyPanel({ actor: { recognized: false, isDead: true } }, { now: NOW });
  assert.match(dead.markdown, /Chưa nhận diện/);
  assert.match(dead.markdown, /đang chết/);
});
