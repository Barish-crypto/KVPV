// Lane 10 (tính năng mới/UX) — prototype an toàn, CHỈ ĐỌC.
//
// Biến một snapshot trạng thái (JSON thuần) thành báo cáo ngày dễ đọc:
// xong gì, còn gì trước reset, cái gì đang kẹt và vì sao, build có khớp
// không, dữ liệu có cũ không.
//
// Prototype này KHÔNG nối vào runtime, không điều khiển module, không
// thêm guard chặn nào. Nó chỉ là hàm thuần + CLI đọc file JSON, để chứng
// minh định dạng báo cáo trước khi Abigail chốt việc tích hợp vào
// dashboard/monitor.
//
// Schema snapshot (mọi trường đều tuỳ chọn, thiếu thì báo "chưa rõ"
// thay vì đoán):
// {
//   generatedAt: ISO string | epoch ms,
//   resetAt:     ISO string | epoch ms,   // mốc reset ngày (05:00 Asia/Saigon)
//   actor:  { id, name, recognized: bool, isDead: bool },
//   build:  { disk, running, pending, failed: { sha, reason } | string },
//   queue:  { holder, waiting: [{ label, reason }] },
//   tasks:  [{ id, label, state, detail, deadlineAt, priority }],
//           // state: done | running | waiting | blocked | skipped | unknown
//           // priority: số càng nhỏ càng ưu tiên (P1 = 1), thiếu = 99
//   errors: [{ at, module, message, count }]
// }

import { readFileSync } from 'node:fs';
import { pathToFileURL } from 'node:url';

const KNOWN_STATES = new Set(['done', 'running', 'waiting', 'blocked', 'skipped', 'unknown']);
const STALE_MS = 15 * 60 * 1000;

function parseTime(value) {
  if (value === null || value === undefined || value === '') return null;
  const ms = typeof value === 'number' ? value : Date.parse(String(value));
  return Number.isFinite(ms) ? ms : null;
}

function cleanText(value, fallback = '') {
  const text = String(value ?? '').replace(/\s+/g, ' ').trim();
  return text || fallback;
}

function escapeMd(value) {
  return cleanText(value).replace(/\|/g, '\\|');
}

export function maskActorId(id) {
  const text = cleanText(id);
  if (!text) return '';
  if (text.length <= 3) return '***';
  return `***${text.slice(-3)}`;
}

export function formatDurationVi(ms) {
  const abs = Math.abs(Math.round(ms / 60000));
  if (abs < 1) return 'dưới 1 phút';
  if (abs < 60) return `${abs} phút`;
  const hours = Math.floor(abs / 60);
  const minutes = abs % 60;
  if (hours < 24) return minutes ? `${hours} giờ ${minutes} phút` : `${hours} giờ`;
  const days = Math.floor(hours / 24);
  const restHours = hours % 24;
  return restHours ? `${days} ngày ${restHours} giờ` : `${days} ngày`;
}

function normalizeTask(raw, index) {
  const task = raw && typeof raw === 'object' ? raw : {};
  const state = KNOWN_STATES.has(task.state) ? task.state : 'unknown';
  const priority = Number(task.priority);
  return {
    id: cleanText(task.id, `task-${index + 1}`),
    label: cleanText(task.label, cleanText(task.id, `Việc ${index + 1}`)),
    state,
    detail: cleanText(task.detail),
    deadlineMs: parseTime(task.deadlineAt),
    priority: Number.isFinite(priority) ? priority : 99,
  };
}

// Việc còn phải làm: quá hạn trước, rồi việc kẹt (cần người xem), rồi
// hạn gần nhất, rồi ưu tiên cao nhất.
function compareRemaining(a, b, nowMs) {
  const aOver = a.deadlineMs !== null && a.deadlineMs < nowMs ? 0 : 1;
  const bOver = b.deadlineMs !== null && b.deadlineMs < nowMs ? 0 : 1;
  if (aOver !== bOver) return aOver - bOver;
  const aBlocked = a.state === 'blocked' ? 0 : 1;
  const bBlocked = b.state === 'blocked' ? 0 : 1;
  if (aBlocked !== bBlocked) return aBlocked - bBlocked;
  const aDeadline = a.deadlineMs ?? Number.POSITIVE_INFINITY;
  const bDeadline = b.deadlineMs ?? Number.POSITIVE_INFINITY;
  if (aDeadline !== bDeadline) return aDeadline - bDeadline;
  if (a.priority !== b.priority) return a.priority - b.priority;
  return a.label.localeCompare(b.label, 'vi');
}

export function buildDailyReport(snapshot = {}, options = {}) {
  const snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
  const nowMs = parseTime(options.now) ?? Date.now();
  const redact = options.redact === true;

  const tasks = (Array.isArray(snap.tasks) ? snap.tasks : []).map(normalizeTask);
  const counts = { total: tasks.length, done: 0, running: 0, waiting: 0, blocked: 0, skipped: 0, unknown: 0 };
  for (const task of tasks) counts[task.state] += 1;

  const remaining = tasks
    .filter((t) => t.state === 'running' || t.state === 'waiting' || t.state === 'blocked')
    .sort((a, b) => compareRemaining(a, b, nowMs));
  const overdue = remaining.filter((t) => t.deadlineMs !== null && t.deadlineMs < nowMs);
  const blocked = remaining.filter((t) => t.state === 'blocked');
  const done = tasks.filter((t) => t.state === 'done');
  const unknown = tasks.filter((t) => t.state === 'unknown');

  const generatedMs = parseTime(snap.generatedAt);
  const resetMs = parseTime(snap.resetAt);
  const actor = snap.actor && typeof snap.actor === 'object' ? snap.actor : {};
  const build = snap.build && typeof snap.build === 'object' ? snap.build : {};
  const queue = snap.queue && typeof snap.queue === 'object' ? snap.queue : {};
  const errors = (Array.isArray(snap.errors) ? snap.errors : [])
    .filter((e) => e && typeof e === 'object')
    .map((e) => ({
      module: cleanText(e.module, 'không rõ module'),
      message: cleanText(e.message, 'lỗi không có mô tả'),
      count: Number.isFinite(Number(e.count)) && Number(e.count) > 0 ? Number(e.count) : 1,
    }));

  const warnings = [];
  if (generatedMs === null) {
    warnings.push('Snapshot không có mốc thời gian — không biết dữ liệu mới hay cũ.');
  } else if (nowMs - generatedMs > STALE_MS) {
    warnings.push(`Dữ liệu đã cũ ${formatDurationVi(nowMs - generatedMs)} — làm mới trước khi tin báo cáo này.`);
  }
  const diskBuild = cleanText(build.disk).slice(0, 12);
  const runningBuild = cleanText(build.running).slice(0, 12);
  if (diskBuild && runningBuild && diskBuild !== runningBuild) {
    warnings.push(`Build trên đĩa (${diskBuild}) khác build đang chạy trong tab (${runningBuild}) — cần reload extension + F5 tab game.`);
  }
  if (cleanText(build.pending)) {
    warnings.push(`Có commit chờ phê duyệt cập nhật: ${cleanText(build.pending).slice(0, 12)} — chạy DUYET_CAP_NHAT.bat nếu muốn áp dụng.`);
  }
  const failed = build.failed && typeof build.failed === 'object' ? build.failed : null;
  if (failed || cleanText(build.failed)) {
    const sha = failed ? cleanText(failed.sha).slice(0, 12) : cleanText(build.failed).slice(0, 12);
    const reason = failed ? cleanText(failed.reason) : '';
    warnings.push(`Commit ${sha} đang quarantine${reason ? `: ${reason}` : ''}.`);
  }
  if (actor.recognized === false) warnings.push('Chưa nhận diện được nhân vật trong tab game.');
  if (actor.isDead === true) warnings.push('Nhân vật đang chết.');
  if (unknown.length) {
    warnings.push(`${unknown.length} việc ở trạng thái chưa rõ — không tính là đã xong.`);
  }

  const actorLabel = [
    cleanText(actor.name),
    actor.id ? `ID ${redact ? maskActorId(actor.id) : cleanText(actor.id)}` : '',
  ].filter(Boolean).join(' · ');

  const lines = [];
  lines.push('# Báo cáo ngày KVPV');
  if (actorLabel) lines.push(`Nhân vật: ${escapeMd(actorLabel)}`);
  if (resetMs !== null) {
    lines.push(resetMs > nowMs
      ? `Reset ngày: còn ${formatDurationVi(resetMs - nowMs)}.`
      : `Reset ngày: đã qua ${formatDurationVi(nowMs - resetMs)} (snapshot có thể thuộc ngày cũ).`);
  }
  lines.push('');
  lines.push(`Tổng: ${counts.total} việc · xong ${counts.done} · đang chạy ${counts.running} · chờ ${counts.waiting} · kẹt ${counts.blocked} · bỏ qua ${counts.skipped} · chưa rõ ${counts.unknown}.`);
  if (overdue.length) lines.push(`Quá hạn: ${overdue.length} việc.`);

  if (warnings.length) {
    lines.push('', '## Cần chú ý');
    for (const warning of warnings) lines.push(`- ${escapeMd(warning)}`);
  }

  lines.push('', '## Còn phải làm');
  if (!remaining.length) {
    lines.push(counts.total ? '- Không còn việc nào đang chờ/chạy/kẹt.' : '- Chưa có dữ liệu việc nào trong snapshot.');
  } else {
    for (const task of remaining) {
      const stateLabel = { running: 'đang chạy', waiting: 'chờ', blocked: 'kẹt' }[task.state];
      const deadline = task.deadlineMs === null
        ? ''
        : task.deadlineMs < nowMs
          ? ` · quá hạn ${formatDurationVi(nowMs - task.deadlineMs)}`
          : ` · còn ${formatDurationVi(task.deadlineMs - nowMs)}`;
      const detail = task.detail ? ` — ${escapeMd(task.detail)}` : '';
      lines.push(`- [${stateLabel}] ${escapeMd(task.label)}${deadline}${detail}`);
    }
  }

  const holder = cleanText(queue.holder);
  const waitingQueue = (Array.isArray(queue.waiting) ? queue.waiting : [])
    .filter((w) => w && typeof w === 'object')
    .map((w) => ({ label: cleanText(w.label, 'việc không tên'), reason: cleanText(w.reason) }));
  if (holder || waitingQueue.length) {
    lines.push('', '## Hàng đợi');
    if (holder) lines.push(`- Đang giữ lượt: ${escapeMd(holder)}`);
    for (const item of waitingQueue) {
      lines.push(`- Chờ: ${escapeMd(item.label)}${item.reason ? ` — ${escapeMd(item.reason)}` : ''}`);
    }
  }

  if (errors.length) {
    lines.push('', '## Lỗi gần đây');
    for (const error of errors) {
      lines.push(`- ${escapeMd(error.module)}: ${escapeMd(error.message)}${error.count > 1 ? ` (×${error.count})` : ''}`);
    }
  }

  if (done.length) {
    lines.push('', '## Đã xong');
    for (const task of done) lines.push(`- ${escapeMd(task.label)}`);
  }
  if (unknown.length) {
    lines.push('', '## Chưa rõ trạng thái');
    for (const task of unknown) lines.push(`- ${escapeMd(task.label)}`);
  }

  return {
    counts,
    remaining,
    overdue,
    blocked,
    warnings,
    markdown: `${lines.join('\n')}\n`,
  };
}

export function demoSnapshot(nowMs = Date.now()) {
  const hour = 3600000;
  return {
    generatedAt: new Date(nowMs).toISOString(),
    resetAt: new Date(nowMs + 5 * hour).toISOString(),
    actor: { id: '123456789', name: 'Nhân vật mẫu', recognized: true, isDead: false },
    build: { disk: 'abc123def456', running: 'abc123def456' },
    queue: {
      holder: 'Thí luyện ngày',
      waiting: [{ label: 'Farm', reason: 'nhường lượt cho daily (P1)' }],
    },
    tasks: [
      { id: 'daily-trial', label: 'Thí luyện ngày', state: 'running', priority: 1, deadlineAt: new Date(nowMs + 2 * hour).toISOString() },
      { id: 'quiz', label: 'Tầm Tiên Vấn Đạo', state: 'waiting', priority: 1, deadlineAt: new Date(nowMs + 4 * hour).toISOString() },
      { id: 'bag', label: 'Dung luyện túi', state: 'blocked', priority: 1, detail: 'túi đầy, chờ dọn' },
      { id: 'sign', label: 'Điểm danh ngày', state: 'done', priority: 1 },
      { id: 'mystery', label: 'Hoạt động chưa map trạng thái', state: 'unknown' },
    ],
    errors: [{ module: '60-quiz-auto', message: 'file auto-save chưa kết nối', count: 1 }],
  };
}

function main(argv) {
  const redact = argv.includes('--redact');
  const file = argv.find((arg) => !arg.startsWith('--'));
  let snapshot;
  if (argv.includes('--demo') || !file) {
    snapshot = demoSnapshot();
  } else {
    snapshot = JSON.parse(readFileSync(file, 'utf8'));
  }
  process.stdout.write(buildDailyReport(snapshot, { redact }).markdown);
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  main(process.argv.slice(2));
}
