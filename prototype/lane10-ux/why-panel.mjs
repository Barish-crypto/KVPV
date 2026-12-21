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
  ['waiting_schedule', 'chờ tới lịch hoạt động'],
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
  ['quest_first_unknown_remaining_work', 'chưa rõ còn việc gì nên tạm chưa vào tháp (nợ tự động hoá: cần phủ executor/nhận diện)'],
  ['quest_first_gate_error', 'cổng kiểm tra nhiệm vụ lỗi, tạm chưa vào tháp'],
  ['waiting_player', 'chờ nhân vật sẵn sàng'],
  ['waiting_expedition_cast_distance', 'chờ vào đúng khoảng cách tung chiêu viễn chinh'],
  ['waiting_timer_api', 'chờ API hẹn giờ của game'],
  ['waiting_floor9', 'chờ tầng 9'],
  ['waiting_damage', 'chờ ghi nhận sát thương'],
  ['waiting_avatar', 'chờ avatar nhân vật tải xong'],
  ['waiting_valid_target', 'chờ mục tiêu hợp lệ'],
  ['waiting_boss_target', 'chờ mục tiêu boss'],
  ['waiting_task', 'chờ nhiệm vụ cập nhật'],
  ['waiting_respawn', 'chờ quái/boss hồi sinh'],
  ['waiting_party_leader', 'chờ trưởng nhóm'],
  ['waiting_own_visible_actor', 'chờ thấy nhân vật của mình trong scene'],
  ['waiting_mining_state', 'chờ trạng thái đào khoáng'],
  ['waiting_distance_305', 'chờ đứng đúng vòng 305'],
  ['waiting_core', 'chờ lõi bot sẵn sàng'],
  ['waiting_event', 'chờ sự kiện'],
  ['waiting_position', 'chờ vị trí phù hợp'],
  ['waiting_server_ack_', 'chờ server xác nhận'],
  ['waiting_frontline_exit', 'chờ rời tuyến đầu'],
  ['waiting_frontline_entry', 'chờ vào tuyến đầu'],
  ['waiting_eligible_boss', 'chờ boss đủ điều kiện'],
  ['waiting_red_dot', 'chờ chấm đỏ'],
  ['waiting_ring_recovery', 'chờ hồi về vòng đứng'],
  ['waiting_models', 'chờ dữ liệu nhân vật từ game'],
  ['waiting_role', 'chờ dữ liệu nhân vật'],
  ['waiting_adopt', 'chờ nhận nuôi/nhận thưởng'],
  ['waiting_enter_cooldown', 'chờ hồi lượt vào'],
  ['waiting_burst_gap', 'chờ nhịp xả chiêu'],
  ['waiting_stage_stop', 'chờ dừng tầng'],
  ['waiting_idle_context', 'chờ ngữ cảnh rảnh'],
  ['waiting_components', 'chờ thành phần game tải xong'],
  ['waiting_tianquan_boss_proof', 'chờ bằng chứng boss Thiên Quan'],
  ['waiting_target_spawn', 'chờ mục tiêu xuất hiện'],
  ['waiting_stage_complete_settle', 'chờ tầng hoàn tất ổn định'],
  ['waiting_common_scene', 'chờ scene chung'],
  ['waiting_popup', 'chờ popup đóng'],
  ['waiting_boss', 'chờ boss'],
  ['waiting_shared_queue', 'chờ hàng đợi chung'],
  ['waiting_tasks', 'chờ danh sách nhiệm vụ'],
  ['waiting_scene', 'chờ scene sẵn sàng'],
  ['waiting_local_profile', 'chờ hồ sơ cục bộ'],
  ['waiting_game', 'chờ game sẵn sàng'],
  ['waiting_pace', 'chờ nhịp'],
  ['waiting_native_', 'chờ game'],
]);

const HUMAN_REASONS = new Set([
  'waiting_actor',
  'waiting_revive',
  'waiting_user_or_revive',
  'quest_first_gate_unavailable',
  'quest_first_unknown_remaining_work',
  'quest_first_gate_error',
]);

// Runtime có ~502 mã waiting_*/quest_first_* phân biệt (quét tĩnh
// 2026-12-20); bảng dịch tay không phủ hết. Mẫu chắc chắn theo hậu tố
// được dịch tự động, còn lại hiện mã gốc kèm gợi ý đọc được.
const PATTERN_RULES = [
  [/^waiting_(.+)_ack_no_retry$/, (m) => `chờ server xác nhận ${m[1].replace(/_/g, ' ')} (không gửi lại)`],
  [/^waiting_(.+)_ack$/, (m) => `chờ server xác nhận ${m[1].replace(/_/g, ' ')}`],
  [/^waiting_native_(.+)$/, (m) => `chờ game: ${m[1].replace(/_/g, ' ')}`],
  [/^waiting_(.+)_(model|data|state|components|component)$/, (m) => `chờ dữ liệu ${m[1].replace(/_/g, ' ')} từ game`],
  [/^quest_first_(.+)$/, (m) => `cổng nhiệm vụ-trước: ${m[1].replace(/_/g, ' ')}`],
  [/^waiting_scene_(\d+)$/, (m) => `chờ vào scene ${m[1]}`],
  [/^waiting_(.+)_entry$/, (m) => `chờ vào ${m[1].replace(/_/g, ' ')}`],
  [/^waiting_(.+)_exit$/, (m) => `chờ rời ${m[1].replace(/_/g, ' ')}`],
  [/^waiting_(.+)_(info|list|roster)$/, (m) => `chờ dữ liệu ${m[1].replace(/_/g, ' ')} từ game`],
  [/^waiting_verified_(.+)$/, (m) => `chờ kiểm chứng ${m[1].replace(/_/g, ' ')}`],
  [/^waiting_(.+)_target$/, (m) => `chờ mục tiêu ${m[1].replace(/_/g, ' ')}`],
  [/^waiting_(.+)_cooldown$/, (m) => `chờ hồi ${m[1].replace(/_/g, ' ')}`],
  [/^waiting_(.+)_window$/, (m) => `chờ khung giờ ${m[1].replace(/_/g, ' ')}`],
  [/^waiting_(.+)_idle$/, (m) => `chờ ${m[1].replace(/_/g, ' ')} rảnh`],
  [/^waiting_(.+)_rpc$/, (m) => `chờ server trả lời ${m[1].replace(/_/g, ' ')}`],
];

// Tầng 3 (vòng 11): từ điển từ vựng. Mã waiting_* mà mọi từ đều có
// trong từ điển thì dịch ghép được; còn từ lạ thì vẫn unknown, không
// đoán. Đây là tiến hoá cơ chế thay vì thêm từng mã tay.
const WORD_VI = new Map(Object.entries({
  safe: 'an toàn', unsafe: 'không an toàn', context: 'ngữ cảnh', scene: 'scene',
  common: 'chung', stage: 'tầng', boss: 'boss', team: 'đội', group: 'nhóm',
  dungeon: 'phó bản', config: 'cấu hình', data: 'dữ liệu', info: 'thông tin',
  refresh: 'làm mới', sync: 'đồng bộ', claimed: 'đã nhận', fragment: 'mảnh',
  festival: 'lễ hội', task: 'nhiệm vụ', daily: 'hằng ngày', monster: 'quái',
  bag: 'túi', slots: 'ô trống', module: 'module', disabled: 'đang tắt',
  not: 'chưa', owned: 'sở hữu', priority: 'ưu tiên', popup: 'popup',
  gold: 'vàng', valid: 'hợp lệ', range: 'khoảng cách', distance: 'khoảng cách',
  sample: 'mẫu đo', target: 'mục tiêu', available: 'khả dụng', eligible: 'đủ điều kiện',
  for: '', or: 'hoặc', and: 'và', with: 'với', after: 'sau khi', clear: 'sạch',
  idle: 'rảnh', event: 'sự kiện', events: 'sự kiện', unconfirmed: 'chưa xác nhận',
  objective: 'mục tiêu nhiệm vụ', feature: 'tính năng', unlock: 'mở khoá',
  function: 'chức năng', open: 'mở', server: 'server', map: 'bản đồ',
  choice: 'lựa chọn', ambiguous: 'mơ hồ', mission: 'nhiệm vụ', marriage: 'kết hôn',
  copy: 'phó bản', times: 'lượt', window: 'khung giờ', end: 'kết thúc',
  claim: 'nhận thưởng', double: 'gấp đôi', flag: 'cờ', fairy: 'tiên',
  waves: 'đợt', spawn: 'xuất hiện', form: 'hình thái', free: 'miễn phí',
  strength: 'sức mạnh', scope: 'phạm vi', job: 'việc', enemy: 'địch',
  player: 'người chơi', sweep: 'quét', count: 'số lượng', confirmation: 'xác nhận',
  crystal: 'tinh thạch', position: 'vị trí', ticket: 'vé', selection: 'lựa chọn',
  resource: 'tài nguyên', worker: 'tiến trình', existing: 'đang có', request: 'yêu cầu',
  selector: 'bộ chọn', class: 'lớp', territory: 'lãnh thổ', furnace: 'lò',
  recipe: 'công thức', energy: 'năng lượng', handbook: 'sổ tay', ids: 'danh sách id',
  legacy: 'cũ', plugin: 'plugin', api: 'API', user: 'người dùng', ui: 'giao diện',
  refreshed: 'làm mới', prop: 'vật phẩm', compose: 'ghép', bloodline: 'huyết mạch',
  soul: 'hồn', force: 'lực', clone: 'phân thân', peer: 'đồng cấp', magic: 'phép',
  currency: 'tiền tệ', coordinator: 'điều phối', actor: 'nhân vật', ownership: 'quyền sở hữu',
  navigation: 'điều hướng', blocking: 'đang chặn', eligibility: 'điều kiện',
  minigame: 'mini-game', result: 'kết quả', match: 'khớp', chest: 'rương',
  type1: 'loại 1', tomb: 'mộ', native: 'game', dismantle: 'phân giải',
  inventory: 'túi đồ', cobao: 'cổ bảo', quanhung: 'quần hùng',
  xianfa: 'tiên pháp', tq: 'Thiên Quan', id: 'id',
  ack: 'xác nhận server', observer: 'quan sát', join: 'tham gia', type: 'loại',
  main: 'chính', invitation: 'lời mời', inspiration: 'cổ vũ', activity: 'hoạt động',
  adapter: 'adapter', alt: 'clone phụ', answer: 'trả lời', phase: 'giai đoạn',
  arena: 'đấu trường', red: 'chấm đỏ', dot: '', material: 'vật liệu', materials: 'vật liệu',
  both: 'cả hai', accounts: 'tài khoản', account: 'tài khoản', canvas: 'canvas',
  chat: 'chat', retry: 'thử lại', executor: 'executor', companion: 'đồng hành',
  approach: 'tiếp cận', craft: 'chế tạo', panel: 'panel', verification: 'kiểm chứng',
  current: 'hiện tại', combat: 'chiến đấu', cuu: 'Cửu', tieu: 'Tiêu', lenh: 'Lệnh',
  accept: 'chấp nhận', desktop: 'desktop', calendar: 'lịch', exact: 'chính xác',
  party: 'đội', breakthrough: 'đột phá', era: 'kỷ nguyên', reward: 'thưởng',
  queue: 'hàng đợi', four: 'bốn', tool: 'công cụ', purchase: 'mua', treasure: 'kho báu',
  tower: 'tháp', goal: 'mục tiêu', key: 'chìa khoá', draw: 'quay', leader: 'trưởng nhóm',
  low: 'thấp', hp: 'HP', tier: 'bậc', pair: 'cặp', profiles: 'hồ sơ', exp: 'EXP',
  room: 'phòng', apply: 'xin vào', old: 'cũ', elimination: 'loại trừ', other: 'khác',
  finish: 'hoàn tất', cast: 'tung chiêu', previous: 'trước', stone: 'đá',
  private: 'riêng', setting: 'cài đặt', models: 'dữ liệu', question: 'câu hỏi',
  rank: 'hạng', remaining: 'còn lại', work: 'việc', owners: 'chủ việc', revive: 'hồi sinh',
  road: 'đường', root: 'gốc', controller: 'bộ điều khiển', permission: 'quyền',
  selected: 'đã chọn', attempts: 'lượt thử', state2: 'trạng thái', no: 'không',
  shared: 'chung', upgrade: 'nâng cấp', yield: 'nhường quyền', strongest: 'mạnh nhất',
  inside: 'bên trong', create: 'tạo', power: 'lực chiến', thien: 'Thiên', quan: 'Quan',
  progress: 'tiến độ', countdown: 'đếm ngược', trigger: 'kích hoạt', trip: 'chuyến',
  completion: 'hoàn thành', resources: 'tài nguyên', unclaimed: 'chưa nhận',
  skill: 'kỹ năng', warehouse: 'kho', turn: 'lượt', xianfu: 'tiên phủ', list: 'danh sách',
}));

function humanizeWaiting(code) {
  if (!code.startsWith('waiting_')) return null;
  const words = code.slice('waiting_'.length).split('_').filter(Boolean);
  if (!words.length) return null;
  const translated = [];
  for (const word of words) {
    if (/^\d+$/.test(word)) { translated.push(word); continue; }
    if (!WORD_VI.has(word)) return null;
    const vi = WORD_VI.get(word);
    if (vi) translated.push(vi);
  }
  return translated.length ? `chờ ${translated.join(' ')}` : null;
}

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
  for (const [pattern, render] of PATTERN_RULES) {
    const match = code.match(pattern);
    if (match) return { code, text: render(match), category: 'normal' };
  }
  const humanized = humanizeWaiting(code);
  if (humanized) return { code, text: humanized, category: 'normal' };
  const hint = code.replace(/^waiting_/, '').replace(/_/g, ' ');
  return { code, text: `chưa có bản dịch cho mã "${code}" (đọc tạm: chờ ${hint})`, category: 'unknown' };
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
