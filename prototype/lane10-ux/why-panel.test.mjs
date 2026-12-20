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

test('pin: mã thật phổ biến nhất của runtime đều có bản dịch', () => {
  // Quét tĩnh 2026-12-20: 502 mã waiting_*/quest_first_* phân biệt.
  // Pin các mã nhiều lượt nhất + mã nợ tự động hoá số một.
  const top = [
    'waiting_server_ack', 'waiting_safe_context', 'quest_first_unfinished_quest',
    'quest_first_gate_unavailable', 'quest_first_clear', 'waiting_actor',
    'waiting_ack', 'waiting_model', 'waiting_ready_skill_thuong_or_tuyet_hoc',
    'waiting_server_open', 'waiting_window', 'waiting_server',
    'waiting_common_map', 'waiting_ack_no_retry', 'waiting_task_server_ack',
    'waiting_native_boss_target', 'waiting_goal', 'waiting_exit_confirmation',
    'waiting_expedition_cast_distance', 'waiting_timer_api', 'waiting_revive',
    'waiting_ready_tuyet_hoc', 'waiting_positions', 'waiting_native_movement',
    'waiting_native_model', 'waiting_mission_end', 'waiting_mail_delete_ack',
    'waiting_leave_team', 'waiting_idle', 'waiting_floor9',
    'waiting_event_entry_ack', 'waiting_damage', 'waiting_avatar',
    'quest_first_unknown_remaining_work', 'waiting_player',
  ];
  for (const code of top) {
    assert.notEqual(explainReason(code).category, 'unknown', code);
  }
  assert.equal(explainReason('quest_first_unknown_remaining_work').category, 'human');
});

test('pin: mẫu hậu tố dịch tự động, mã lạ vẫn gắn cờ', () => {
  assert.match(explainReason('waiting_inventory_ack').text, /chờ server xác nhận inventory/);
  assert.match(explainReason('waiting_clone_invitation_ack').text, /clone invitation/);
  assert.match(explainReason('waiting_native_cooldown').text, /chờ game: cooldown/);
  assert.match(explainReason('waiting_xianfu_task_data').text, /chờ dữ liệu xianfu task/);
  const unknown = explainReason('waiting_something_new_xyz');
  assert.equal(unknown.category, 'unknown');
  assert.match(unknown.text, /đọc tạm: chờ something new xyz/);
});

test('pin vòng 8: mẫu entry/exit/scene/info/verified/target/cooldown/window/idle/rpc', () => {
  const cases = [
    ['waiting_tomb_boss_entry', /chờ vào tomb boss/],
    ['waiting_boss_respawn_exit', /chờ rời boss respawn/],
    ['waiting_scene_71', /chờ vào scene 71/],
    ['waiting_city_mine_info', /chờ dữ liệu city mine/],
    ['waiting_verified_skill', /chờ kiểm chứng skill/],
    ['waiting_monster_target', /chờ mục tiêu monster/],
    ['waiting_entry_cooldown', /chờ hồi entry/],
    ['waiting_tien_duyen_tac_chien_window', /chờ khung giờ tien duyen tac chien/],
    ['waiting_main_clone_idle', /chờ main clone rảnh/],
    ['waiting_exp_match_rpc', /chờ server trả lời exp match/],
    ['waiting_popup', /chờ popup đóng/],
    ['waiting_burst_gap', /chờ nhịp xả chiêu/],
  ];
  for (const [code, pattern] of cases) {
    const explained = explainReason(code);
    assert.notEqual(explained.category, 'unknown', code);
    assert.match(explained.text, pattern, code);
  }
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
