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
import { runAll } from './unified-snapshot.mjs';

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
