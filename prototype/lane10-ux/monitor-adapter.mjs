// Lane 10 vòng 14 — adapter snapshot monitor thật → snapshot chung.
//
// Kiểm chứng chéo với hình dạng xuất thật của monitor-local.cjs
// (exportAllSnapshots/copySnapshot, đọc source 2026-12-20):
// { at, latestBuildId, rows: [{ actor, name, buildId, map, tqStage,
//   tqLoop, dailyJob, isDead, hpPct, targetHpPct, range310,
//   skillPackage, eventHold, priority, nightTqOnly, initErrors,
//   active, onModules, ctx }] }
// Adapter chỉ ánh xạ trường có thật; trường snapshot chung cần mà
// monitor không xuất thì để trống để module tự báo unknown, kèm báo
// cáo độ phủ trường. Không bịa dữ liệu daily/quiz/sự kiện.

import { readFileSync } from 'node:fs';
import { pathToFileURL } from 'node:url';
import { runAll, summaryLine, touchesRemainingOf } from './unified-snapshot.mjs';

const NEEDED_FIELDS = [
  'generatedAt', 'actor.recognized', 'actor.isDead', 'build.disk',
  'build.running', 'expectedBuild', 'queue.holder', 'daily.remaining',
  'daily.running', 'quiz.answerCount', 'quiz.fileConnected',
  'events', 'session.samples', 'governor.level', 'profileSynced',
];

export function fromMonitorExport(payload = {}, rowIndex = 0) {
  const data = payload && typeof payload === 'object' ? payload : {};
  const rows = Array.isArray(data.rows) ? data.rows : (data.actor !== undefined ? [data] : []);
  const row = rows[rowIndex] && typeof rows[rowIndex] === 'object' ? rows[rowIndex] : null;
  if (!row) {
    return { snapshot: {}, mapped: [], missing: [...NEEDED_FIELDS], coveragePct: 0, reason: 'payload không có rows nhân vật' };
  }
  const at = typeof data.at === 'number' ? data.at : null;
  const snapshot = {
    now: at ?? undefined,
    generatedAt: at ?? undefined,
    actor: {
      recognized: row.actor !== undefined && row.actor !== null && row.actor !== '',
      isDead: row.isDead === true,
      name: row.name ?? undefined,
    },
    build: {
      disk: data.latestBuildId || undefined,
      running: row.buildId || undefined,
    },
    expectedBuild: data.latestBuildId || undefined,
    queue: { holder: row.dailyJob || row.eventHold || '' },
    // 8 trường đặc tả vòng 15 (docs/lane10-ux/dac-ta-8-truong-monitor.md):
    // chỉ nhận khi monitor thật sự xuất, thiếu thì để trống -> unknown.
    daily: {
      remaining: typeof row.dailyRemaining === 'number' ? row.dailyRemaining : undefined,
      running: typeof row.dailyRunning === 'number' ? row.dailyRunning : undefined,
    },
    quiz: {
      answerCount: typeof row.quizAnswerCount === 'number' ? row.quizAnswerCount : undefined,
      fileConnected: typeof row.quizFileState === 'string'
        ? row.quizFileState !== 'not_connected' && !row.quizFileError
        : undefined,
    },
    events: Array.isArray(row.events) ? row.events : undefined,
    session: Array.isArray(row.sessionSamples) ? { samples: row.sessionSamples } : undefined,
    governor: typeof row.governorLevel === 'number' ? { level: row.governorLevel } : undefined,
    profileSynced: typeof row.profileSynced === 'boolean' ? row.profileSynced : undefined,
    map: row.map ?? undefined,
    hpPct: typeof row.hpPct === 'number' ? row.hpPct : undefined,
    initErrors: row.initErrors ?? undefined,
    onModules: Array.isArray(row.onModules) ? row.onModules : undefined,
    ctx: row.ctx ?? undefined,
  };
  const has = {
    'generatedAt': at !== null,
    'actor.recognized': snapshot.actor.recognized,
    'actor.isDead': typeof row.isDead === 'boolean',
    'build.disk': Boolean(snapshot.build.disk),
    'build.running': Boolean(snapshot.build.running),
    'expectedBuild': Boolean(snapshot.expectedBuild),
    'queue.holder': Boolean(snapshot.queue.holder),
    'daily.remaining': snapshot.daily.remaining !== undefined,
    'daily.running': snapshot.daily.running !== undefined,
    'quiz.answerCount': snapshot.quiz.answerCount !== undefined,
    'quiz.fileConnected': snapshot.quiz.fileConnected !== undefined,
    'events': snapshot.events !== undefined,
    'session.samples': snapshot.session !== undefined,
    'governor.level': snapshot.governor !== undefined,
    'profileSynced': snapshot.profileSynced !== undefined,
  };
  const mapped = NEEDED_FIELDS.filter((f) => has[f]);
  const missing = NEEDED_FIELDS.filter((f) => !has[f]);
  return {
    snapshot,
    mapped,
    missing,
    coveragePct: Math.round((mapped.length / NEEDED_FIELDS.length) * 100),
    note: 'Monitor không xuất daily.remaining/quiz/events/session/governor/profileSynced — các module đó báo unknown cho tới khi monitor bổ sung trường.',
  };
}

// Vòng 31 (không chấp kiến): trọng số cũ chạm*10 không trần khiến
// nhân vật 6 chạm (60) xếp trên lệch build (50), 11 chạm trên cả
// chết (100) — ngược ý định chết > lệch build > chạm. Trần đóng góp
// chạm ở 40 để thứ tự luôn đúng bất kể số chạm.
function severityOf(dead, buildMismatch, touches) {
  return (dead ? 100 : 0) + (buildMismatch ? 50 : 0)
    + Math.min(Math.max(touches ?? 0, 0), 4) * 10;
}

// Vòng 19: một dòng tóm tắt cho mỗi nhân vật trong payload monitor
// nhiều tab, xếp nhân vật cần chú ý nhất lên đầu: chết > build lệch
// > chạm còn lại nhiều > còn lại. Tên hiển thị, không lộ actor id.
export function actorSummaryLines(payload = {}) {
  const data = payload && typeof payload === 'object' ? payload : {};
  const rows = Array.isArray(data.rows) ? data.rows : [];
  const lines = rows.map((row, index) => {
    const adapted = fromMonitorExport(data, index);
    const snap = adapted.snapshot;
    const all = runAll(snap, { now: snap.now });
    const name = String(row?.name ?? `nhân vật ${index + 1}`).trim() || `nhân vật ${index + 1}`;
    const dead = row?.isDead === true;
    const buildMismatch = Boolean(snap.build?.disk && snap.build?.running
      && snap.build.disk !== snap.build.running);
    const severity = severityOf(dead, buildMismatch, all.touchesRemaining);
    const flags = [
      dead ? 'ĐÃ CHẾT' : '',
      buildMismatch ? `build lệch ${snap.build.running}≠${snap.build.disk}` : '',
    ].filter(Boolean).join(' · ');
    return {
      name,
      severity,
      line: `${name}: ${flags ? `${flags} · ` : ''}${summaryLine(snap, { now: snap.now }, all)}`,
    };
  });
  lines.sort((a, b) => b.severity - a.severity);
  return lines;
}

// Vòng 20: digest một đoạn cho Abigail liếc nhanh — đầu đoạn là số
// nhân vật + số cần chú ý, sau đó tối đa 3 dòng nghiêm trọng nhất,
// phần còn lại gộp thành đếm. Trần 500 ký tự.
export function actorDigest(payload = {}) {
  const lines = actorSummaryLines(payload);
  if (!lines.length) return 'Chưa có nhân vật nào trong snapshot monitor.';
  const attention = lines.filter((l) => l.severity >= 50);
  const head = `${lines.length} nhân vật, ${attention.length} cần chú ý.`;
  const shown = lines.slice(0, 3).map((l) => l.line);
  const rest = lines.length - shown.length;
  let digest = [head, ...shown, rest > 0 ? `…và ${rest} nhân vật còn lại ổn hơn.` : '']
    .filter(Boolean).join(' ');
  if (digest.length > 500) digest = `${digest.slice(0, 497)}…`;
  return digest;
}

// Vòng 21: so digest kỳ trước/kỳ này, chỉ nêu thay đổi theo nhân
// vật (chết/hồi sinh, build đổi, severity đổi, nhân vật mới/mất).
// Không thay đổi thì một câu, không lặp lại toàn bộ digest.
export function digestDiff(prevPayload = {}, currPayload = {}) {
  const index = (payload) => {
    const data = payload && typeof payload === 'object' ? payload : {};
    const rows = Array.isArray(data.rows) ? data.rows : [];
    return new Map(rows.map((row, i) => {
      const snap = fromMonitorExport(data, i).snapshot;
      const name = String(row?.name ?? `nhân vật ${i + 1}`).trim() || `nhân vật ${i + 1}`;
      const mismatch = Boolean(snap.build?.disk && snap.build?.running
        && snap.build.disk !== snap.build.running);
      const severity = severityOf(row?.isDead === true, mismatch, touchesRemainingOf(snap, { now: snap.now }));
      return [name, { name, severity }];
    }));
  };
  const prev = index(prevPayload);
  const curr = index(currPayload);
  const changes = [];
  for (const [name, line] of curr) {
    const before = prev.get(name);
    if (!before) { changes.push(`${name}: mới xuất hiện`); continue; }
    if (before.severity !== line.severity) {
      changes.push(`${name}: mức chú ý ${before.severity} → ${line.severity}`);
    }
  }
  for (const name of prev.keys()) {
    if (!curr.has(name)) changes.push(`${name}: không còn trong snapshot`);
  }
  if (!changes.length) return 'Không thay đổi so với kỳ trước.';
  return `Thay đổi (${changes.length}): ${changes.join('; ')}.`;
}

export function demoMonitorPayload(nowMs = Date.now()) {
  return {
    at: nowMs,
    latestBuildId: '881d7494e399',
    rows: [{
      actor: 'demo', name: 'Demo', buildId: '881d7494e399', map: 'demo-map',
      tqStage: null, tqLoop: null, dailyJob: 'daily', isDead: false,
      hpPct: 90, targetHpPct: null, range310: null, skillPackage: null,
      eventHold: '', priority: null, nightTqOnly: false, initErrors: 0,
      active: '100/125', onModules: ['daily'], ctx: null,
    }],
  };
}

function main(argv) {
  const file = argv.find((arg) => !arg.startsWith('--'));
  const payload = argv.includes('--demo') || !file
    ? demoMonitorPayload()
    : JSON.parse(readFileSync(file, 'utf8'));
  const adapted = fromMonitorExport(payload);
  const all = runAll(adapted.snapshot, { now: adapted.snapshot.now });
  process.stdout.write(
    `Độ phủ trường snapshot chung từ monitor: ${adapted.mapped.length}/${adapted.mapped.length + adapted.missing.length} (${adapted.coveragePct}%)\n`
    + `Thiếu: ${adapted.missing.join(', ')}\n`
    + `Kiểm chứng cập nhật: ${all.results.updateVerify.verdict} · Quiz: ${all.results.quizBackup.action} · Phiên: ${all.results.session.verdict}\n`,
  );
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  main(process.argv.slice(2));
}
