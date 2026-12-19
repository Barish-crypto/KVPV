// Lane 10 (tính năng mới/UX) — prototype an toàn, CHỈ ĐỌC.
//
// Panel "Vì sao bot đang làm việc này?": dịch mã lý do chờ/kẹt thật của
// runtime (waiting_*, quest_first_*, farm_rest, user_ui, ...) thành câu
// tiếng Việt Abigail đọc là hiểu, kèm ai đang giữ lượt, farm nghỉ còn
// bao lâu, sự kiện sắp tới, và cờ "đứng lâu bất thường" khi cùng một
// trạng thái không đổi quá lâu.
//
// Không nối runtime, không điều khiển module, không guard chặn. Mã lý do
// lạ được hiện nguyên văn kèm nhãn "chưa có bản dịch" — không bịa nghĩa.
//
// Schema snapshot (mọi trường tuỳ chọn):
// {
//   generatedAt, holder: { label, sinceAt, reason },
//   waiting: [{ label, reason, sinceAt }],
//   farmRest: { untilAt } | { remainingMs },
//   nextEvent: { label, startsAt, endsAt, manualOnly: bool },
//   actor: { recognized, isDead }
// }

import { readFileSync } from 'node:fs';
import { pathToFileURL } from 'node:url';
import { formatDurationVi } from './daily-report.mjs';

// category: 'normal' = chờ đúng thiết kế · 'human' = cần Abigail xem ·
// 'unknown' = chưa có bản dịch, hiện mã gốc.
const REASON_TEXT = new Map([
  ['waiting_server_ack', 'chờ server xác nhận'],
  ['waiting_ack', 'chờ server xác nhận'],
  ['waiting_ack_no_retry', 'chờ server xác nhận (không gửi lại)'],
  ['waiting_task_server_ack', 'chờ server xác nhận nhiệm vụ'],
  ['waiting_safe_context', 'chờ bối cảnh an toàn (map/trạng thái phù hợp)'],
  ['waiting_actor', 'chờ nhận diện nhân vật'],
  ['waiting_model', 'chờ dữ liệu nhân vật từ game'],
  ['waiting_native_model', 'chờ dữ liệu nhân vật từ game'],
  ['waiting_server_open', 'chờ server mở hoạt động'],
  ['waiting_server', 'chờ server'],
  ['waiting_window', 'chờ tới khung giờ hoạt động'],
  ['waiting_common_map', 'chờ về map thường'],
  ['waiting_goal', 'chờ điều kiện mục tiêu'],
  ['waiting_exit_confirmation', 'chờ xác nhận rời map'],
  ['waiting_revive', 'chờ nhân vật hồi sinh'],
  ['waiting_user_or_revive', 'chờ Abigail thao tác xong hoặc nhân vật hồi sinh'],
  ['waiting_user_ui', 'Abigail đang dùng giao diện game, bot nhường'],
  ['waiting_user_using_ui', 'Abigail đang dùng giao diện game, bot nhường'],
  ['user_ui', 'Abigail đang dùng giao diện game, bot nhường'],
  ['user_ui_active', 'Abigail đang dùng giao diện game, bot nhường'],
  ['quest_first_unfinished_quest', 'chưa xong nhiệm vụ nên chưa vào Thiên Quan/Linh Lung/Phù Văn'],
  ['quest_first_gate_unavailable', 'chưa kiểm chứng được việc còn lại nên tạm chưa vào tháp'],
  ['quest_first_clear', 'nhiệm vụ đã xong, được vào tháp'],
  ['farm_rest', 'farm đang nghỉ, nhường lượt cho daily/chấm đỏ/nhiệm vụ'],
  ['event_hold', 'sự kiện theo lịch đang giữ lượt'],
  ['manual_off', 'module đang tắt tay trong hồ sơ'],
  ['waiting_idle', 'đang rảnh, chờ việc mới'],
  ['waiting_ready_skill_thuong_or_tuyet_hoc', 'chờ chiêu thường/Tuyệt Học hồi'],
  ['waiting_ready_tuyet_hoc', 'chờ Tuyệt Học hồi'],
  ['waiting_native_boss_target', 'chờ game chọn mục tiêu boss'],
  ['waiting_native_movement', 'chờ game di chuyển'],
  ['waiting_positions', 'chờ vị trí phù hợp'],
  ['waiting_mission_end', 'chờ nhiệm vụ hiện tại kết thúc'],
  ['waiting_leave_team', 'chờ rời tổ đội'],
  ['waiting_mail_delete_ack', 'chờ server xác nhận xoá thư'],
]);

const HUMAN_REASONS = new Set([
  'waiting_actor',
  'waiting_revive',
  'waiting_user_or_revive',
  'quest_first_gate_unavailable',
]);

export function explainReason(rawReason) {
  const code = String(rawReason ?? '').trim();
  if (!code) return { code: '', text: 'không có lý do ghi lại', category: 'unknown' };

  const tier = code.match(/^waiting_priority_tier([123])_(.+)$/);
  if (tier) {
    return {
      code,
      text: `chờ lượt ưu tiên P${tier[1]} · ${tier[2]} đang giữ quyền`,
      category: 'normal',
    };
  }
  const ackSuffix = code.match(/^waiting_server_ack_(.+)$/);
  if (ackSuffix) {
    return { code, text: `chờ server xác nhận (${ackSuffix[1]})`, category: 'normal' };
  }
  if (REASON_TEXT.has(code)) {
    return {
      code,
      text: REASON_TEXT.get(code),
      category: HUMAN_REASONS.has(code) ? 'human' : 'normal',
    };
  }
  return { code, text: `chưa có bản dịch cho mã "${code}"`, category: 'unknown' };
}

function parseTime(value) {
  if (value === null || value === undefined || value === '') return null;
  const ms = typeof value === 'number' ? value : Date.parse(String(value));
  return Number.isFinite(ms) ? ms : null;
}

function cleanText(value, fallback = '') {
  const text = String(value ?? '').replace(/\s+/g, ' ').trim();
  return text || fallback;
}

const STUCK_MS = 10 * 60 * 1000;

export function buildWhyPanel(snapshot = {}, options = {}) {
  const snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
  const nowMs = parseTime(options.now) ?? Date.now();
  const stuckMs = Number.isFinite(Number(options.stuckMs)) ? Number(options.stuckMs) : STUCK_MS;

  const lines = ['# Vì sao bot đang làm việc này?'];
  const flags = [];

  const actor = snap.actor && typeof snap.actor === 'object' ? snap.actor : {};
  if (actor.recognized === false) flags.push('Chưa nhận diện được nhân vật — mọi lý do bên dưới có thể không đáng tin.');
  if (actor.isDead === true) flags.push('Nhân vật đang chết.');

  const holder = snap.holder && typeof snap.holder === 'object' ? snap.holder : null;
  if (holder && cleanText(holder.label)) {
    const sinceMs = parseTime(holder.sinceAt);
    const heldFor = sinceMs !== null && nowMs >= sinceMs
      ? ` · đã giữ ${formatDurationVi(nowMs - sinceMs)}`
      : '';
    const reason = holder.reason ? ` · ${explainReason(holder.reason).text}` : '';
    lines.push(`Đang giữ lượt: ${cleanText(holder.label)}${heldFor}${reason}`);
    if (sinceMs !== null && nowMs - sinceMs > stuckMs) {
      flags.push(`"${cleanText(holder.label)}" giữ lượt hơn ${formatDurationVi(stuckMs)} không đổi — có thể đang kẹt, nên xem tab game. Đây là dấu hiệu, không phải kết luận.`);
    }
  } else {
    lines.push('Đang giữ lượt: chưa rõ (snapshot không có holder).');
  }

  const waiting = (Array.isArray(snap.waiting) ? snap.waiting : [])
    .filter((w) => w && typeof w === 'object' && cleanText(w.label));
  if (waiting.length) {
    lines.push('', 'Đang chờ:');
    for (const item of waiting) {
      const explained = explainReason(item.reason);
      const sinceMs = parseTime(item.sinceAt);
      const waited = sinceMs !== null && nowMs >= sinceMs
        ? ` · đã chờ ${formatDurationVi(nowMs - sinceMs)}`
        : '';
      const mark = explained.category === 'human' ? ' [cần xem]' : explained.category === 'unknown' ? ' [mã lạ]' : '';
      lines.push(`- ${cleanText(item.label)}: ${explained.text}${waited}${mark}`);
      if (sinceMs !== null && nowMs - sinceMs > stuckMs && explained.category !== 'normal') {
        flags.push(`"${cleanText(item.label)}" chờ hơn ${formatDurationVi(stuckMs)} với lý do cần xem/mã lạ.`);
      }
    }
  }

  const farmRest = snap.farmRest && typeof snap.farmRest === 'object' ? snap.farmRest : null;
  if (farmRest) {
    const untilMs = parseTime(farmRest.untilAt);
    const remainingMs = untilMs !== null
      ? untilMs - nowMs
      : Number.isFinite(Number(farmRest.remainingMs)) ? Number(farmRest.remainingMs) : null;
    if (remainingMs !== null && remainingMs > 0) {
      lines.push('', `Farm đang nghỉ nhường daily/chấm đỏ/nhiệm vụ, còn ${formatDurationVi(remainingMs)}.`);
    }
  }

  const nextEvent = snap.nextEvent && typeof snap.nextEvent === 'object' ? snap.nextEvent : null;
  if (nextEvent && cleanText(nextEvent.label)) {
    const startsMs = parseTime(nextEvent.startsAt);
    const endsMs = parseTime(nextEvent.endsAt);
    const parts = [`Sự kiện sắp tới: ${cleanText(nextEvent.label)}`];
    if (startsMs !== null && startsMs > nowMs) parts.push(`mở sau ${formatDurationVi(startsMs - nowMs)}`);
    if (endsMs !== null && endsMs > nowMs) parts.push(`đóng sau ${formatDurationVi(endsMs - nowMs)}`);
    if (nextEvent.manualOnly === true) parts.push('chỉ nhắc, bot không tự vào');
    lines.push('', `${parts.join(' · ')}.`);
  }

  if (flags.length) {
    lines.push('', 'Cần chú ý:');
    for (const flag of flags) lines.push(`- ${flag}`);
  }

  return { flags, markdown: `${lines.join('\n')}\n` };
}

export function demoWhySnapshot(nowMs = Date.now()) {
  return {
    generatedAt: new Date(nowMs).toISOString(),
    actor: { recognized: true, isDead: false },
    holder: { label: 'Thí luyện ngày', sinceAt: new Date(nowMs - 3 * 60000).toISOString(), reason: 'waiting_server_ack' },
    waiting: [
      { label: 'Farm', reason: 'farm_rest', sinceAt: new Date(nowMs - 2 * 60000).toISOString() },
      { label: 'Thiên Quan', reason: 'quest_first_unfinished_quest' },
      { label: 'Chấm đỏ', reason: 'waiting_priority_tier1_03-daily-core.js' },
    ],
    farmRest: { remainingMs: 4 * 60000 },
    nextEvent: {
      label: 'Sự kiện mẫu',
      startsAt: new Date(nowMs + 12 * 60000).toISOString(),
      endsAt: new Date(nowMs + 42 * 60000).toISOString(),
      manualOnly: true,
    },
  };
}

function main(argv) {
  const file = argv.find((arg) => !arg.startsWith('--'));
  const snapshot = argv.includes('--demo') || !file
    ? demoWhySnapshot()
    : JSON.parse(readFileSync(file, 'utf8'));
  process.stdout.write(buildWhyPanel(snapshot).markdown);
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  main(process.argv.slice(2));
}
