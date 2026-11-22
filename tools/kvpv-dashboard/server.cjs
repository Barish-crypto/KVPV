'use strict';

const fs = require('node:fs');
const http = require('node:http');
const path = require('node:path');
const crypto = require('node:crypto');
const { readArtifact } = require('../../live/project.cjs');
const { readControlDocument, writeModuleControls, validRedDotControls, moduleSchema } = require('../../live/desktop-controls.cjs');
const dashboardModuleSchema = require('../../live/dashboard-module-schema.json');

const root = path.resolve(__dirname, '../..');
const host = '127.0.0.1';
const port = Number(process.env.KVPV_DASHBOARD_PORT || 4177);
const maxDiagnosticBytes = 128 * 1024;
const maxControlRequestBytes = 32 * 1024;
const actorRefSecret = crypto.randomBytes(32);
const moduleLabels = {
  '00-boss-session.js': 'Phiên Boss',
  '00-material-reserve.js': 'Dự trù nguyên liệu',
  '00-skill-async-observer.js': 'Quan sát kỹ năng bất đồng bộ',
  '01-parallel-actions.js': 'Hành động song song',
  '01-quest-priority.js': 'Ưu tiên nhiệm vụ',
  '01-red-dot-module.js': 'Điều phối red-dot',
  '03-daily-core.js': 'Lõi hằng ngày',
  '04-engine.js': 'Engine tổng hợp',
  '05-event-manager.js': 'Quản lý sự kiện',
  '07-th300-hitrun-compat.js': 'TH300 HitRun tương thích',
  '09-boss-unified.js': 'Boss thống nhất',
  '09-combat-engine.js': 'Bộ điều khiển chiến đấu',
  '09-range-keeper310.js': 'Giữ khoảng cách 310',
  '09-tq-ma-than.js': 'Ma Thần Thiên Quan',
  '10-experimental-boost.js': 'Tăng tốc thử nghiệm',
  '10-tq-basic-force.js': 'Lực cơ bản Thiên Quan',
  '11-auto-tianquan.js': 'Tự động Thiên Quan',
  '12-basic-outside.js': 'Cơ bản ngoài tháp',
  '13-transform-skills.js': 'Kỹ năng biến thân',
  '14-eight-floor.js': 'Tám tầng',
  '15-honor-targets.js': 'Mục tiêu danh dự',
  '16-strongest-team.js': 'Đội mạnh nhất',
  '17-linh-lung-th.js': 'Linh Lung TH',
  '18-supervisors.js': 'Giám sát viên',
  '19-account-features.js': 'Tính năng tài khoản',
  '20-daily-trial.js': 'Thí luyện hằng ngày',
  '21-quick-use.js': 'Dùng nhanh',
  '22-confirm-popups.js': 'Xác nhận popup',
  '23-beast-island.js': 'Đảo thú',
  '24-summon-boss.js': 'Triệu hồi Boss',
  '25-rune-boss.js': 'Boss Phù Văn',
  '26-fabao-fast.js': 'Pháp Bảo nhanh',
  '27-craft-low.js': 'Gia công cấp thấp',
  '28-appearance-auto.js': 'Ngoại hình tự động',
  '29-quest-goals.js': 'Mục tiêu nhiệm vụ',
  '30-tienvi-goals.js': 'Mục tiêu Tiên Vị',
  '31-cuu-tieu-lenh.js': 'Cửu Tiêu Lệnh',
  '31-four-async-scans.js': 'Bốn quét bất đồng bộ',
  '31-map-task-radar.js': 'Radar nhiệm vụ bản đồ',
  '31-skill-rewards.js': 'Phần thưởng kỹ năng',
  '33-progress-planner.js': 'Lập kế hoạch tiến trình',
  '34-co-bao-native.js': 'Cổ Bảo native',
  '34-fabao-treasure.js': 'Pháp Bảo báu vật',
  '35-equipment-treasure.js': 'Báu vật trang bị',
  '37-reborn-goals.js': 'Mục tiêu chuyển sinh',
  '38-reborn-executors.js': 'Thực thi chuyển sinh',
  '40-soul-stone-fast.js': 'Hồn Thạch nhanh',
  '41-season-rewards.js': 'Phần thưởng mùa giải',
  '42-world-eye.js': 'Thiên Nhãn',
  '44-red-navigator.js': 'Điều hướng red-dot',
  '45-monster-plate.js': 'Bảng quái',
  '46-team-coordinator.js': 'Điều phối đội',
  '47-boss-team.js': 'Đội Boss',
  '48-guild-boss.js': 'Boss Bang Hội',
  '49-adventure.js': 'Phiêu lưu',
  '50-companion-combat.js': 'Chiến đấu đồng hành',
  '51-demon-king-recovery.js': 'Hồi phục Ma Vương',
  '52-item-trace.js': 'Truy vết vật phẩm',
  '55-crystal-capture.js': 'Chiếm Tinh Thạch',
  '56-free-treasure.js': 'Báu miễn phí',
  '57-free-daily-bag.js': 'Túi quà hằng ngày',
  '58-idle-daily.js': 'Rảnh rỗi hằng ngày',
  '59-road-cadence.js': 'Nhịp chiến đấu đường',
  '60-quiz-auto.js': 'Trả lời câu hỏi',
  '61-peak-chest.js': 'Rương đỉnh cao',
  '62-event-priority.js': 'Ưu tiên sự kiện',
  '62-resume-stage.js': 'Tự Vượt',
  '63-peak-completion.js': 'Hoàn tất Đỉnh Cao',
  '64-eight-chest.js': 'Rương tám tầng',
  '65-marry-arena.js': 'Đấu trường kết duyên',
  '66-pet-travel.js': 'Linh thú du ngoạn',
  '67-login-streak.js': 'Đăng nhập liên tục',
  '68-festival-free.js': 'Quà sự kiện',
  '69-marry-rewards.js': 'Quà kết duyên',
  '70-four-worship.js': 'Bốn lần bái',
  '71-kiem-khieu-basic.js': 'Kiếm Khiêu cơ bản',
  '71-kiem-khieu.js': 'Kiếm Khiêu',
  '72-bag-open-session.js': 'Mở túi phiên',
  '74-tien-ton-native-auto.js': 'Tiên Tôn',
  '75-pvp-luofeng.js': 'Lạc Phong PvP',
  '76-trutien-pvp.js': 'Tru Tiên PvP',
  '77-strongest-team-pvp.js': 'Đội mạnh nhất PvP',
  '78-tula-pvp.js': 'Tu La PvP',
  '79-honghoang-map-ready.js': 'Sẵn sàng bản đồ Hồng Hoang',
  '79-mathan-rage.js': 'Nộ Ma Thần',
  '80-diet-tho-hao-auto.js': 'Diệt Thố Hào',
  '80-tienma-quyetchien-pvp.js': 'Thiên Ma Quyết Chiến',
  '81-tranh-ba-tu-phuong-pvp.js': 'Tranh Bá Tứ Phương',
  '82-move-visual99.js': 'Di chuyển x99',
  '83-movement-observer.js': 'Quan sát di chuyển',
  '84-basic310-universal.js': 'Cơ bản 310 phổ quát',
  '85-le-hoi-khu-thu-boss.js': 'Lễ Hội Khư Thú Boss',
  '86-dinh-cao-basic-combo.js': 'Đỉnh Cao combo cơ bản',
  '86-tien-duyen-dai-chien.js': 'Tiên Duyên Đại Chiến',
  '86-xianfu-tasks.js': 'Nhiệm vụ Tiên Phủ',
  '87-crossserver-achievements.js': 'Thành tựu liên server',
  '88-lilian-team-rewards.js': 'Phần thưởng đội Lillian',
  '89-free-daily-sign.js': 'Đăng nhập hằng ngày miễn phí'
};
const moduleGroups = {
  '09-combat-engine.js': 'Giao tranh (tự chọn theo map)',
  '09-boss-unified.js': 'Giao tranh (tự chọn theo map)',
  '09-range-keeper310.js': 'Giao tranh (tự chọn theo map)',
  '09-tq-ma-than.js': 'Giao tranh (tự chọn theo map)',
  '12-basic-outside.js': 'Giao tranh (tự chọn theo map)',
  '13-transform-skills.js': 'Giao tranh (tự chọn theo map)',
  '50-companion-combat.js': 'Giao tranh (tự chọn theo map)',
  '59-road-cadence.js': 'Giao tranh (tự chọn theo map)',
  '71-kiem-khieu-basic.js': 'Giao tranh (tự chọn theo map)',
  '75-pvp-luofeng.js': 'Giao tranh (tự chọn theo map)',
  '76-trutien-pvp.js': 'Giao tranh (tự chọn theo map)',
  '77-strongest-team-pvp.js': 'Giao tranh (tự chọn theo map)',
  '78-tula-pvp.js': 'Giao tranh (tự chọn theo map)',
  '80-tienma-quyetchien-pvp.js': 'Giao tranh (tự chọn theo map)',
  '81-tranh-ba-tu-phuong-pvp.js': 'Giao tranh (tự chọn theo map)',
  '82-move-visual99.js': 'Giao tranh (tự chọn theo map)',
  '83-movement-observer.js': 'Giao tranh (tự chọn theo map)',
  '84-basic310-universal.js': 'Giao tranh (tự chọn theo map)',
  '85-le-hoi-khu-thu-boss.js': 'Giao tranh (tự chọn theo map)',
  '86-dinh-cao-basic-combo.js': 'Giao tranh (tự chọn theo map)',
  '10-experimental-boost.js': 'Giao tranh (tự chọn theo map)',
  '10-tq-basic-force.js': 'Giao tranh (tự chọn theo map)',
  '18-supervisors.js': 'Giao tranh (tự chọn theo map)',
  '00-boss-session.js': 'Giao tranh (tự chọn theo map)',
  '00-skill-async-observer.js': 'Giao tranh (tự chọn theo map)',
  '07-th300-hitrun-compat.js': 'Giao tranh (tự chọn theo map)',
  '62-event-priority.js': 'Giao tranh (tự chọn theo map)',
  '14-eight-floor.js': 'Hằng ngày',
  '17-linh-lung-th.js': 'Hằng ngày',
  '20-daily-trial.js': 'Hằng ngày',
  '24-summon-boss.js': 'Hằng ngày',
  '25-rune-boss.js': 'Hằng ngày',
  '56-free-treasure.js': 'Hằng ngày',
  '57-free-daily-bag.js': 'Hằng ngày',
  '58-idle-daily.js': 'Hằng ngày',
  '60-quiz-auto.js': 'Hằng ngày',
  '61-peak-chest.js': 'Hằng ngày',
  '62-resume-stage.js': 'Hằng ngày',
  '63-peak-completion.js': 'Hằng ngày',
  '64-eight-chest.js': 'Hằng ngày',
  '66-pet-travel.js': 'Hằng ngày',
  '67-login-streak.js': 'Hằng ngày',
  '68-festival-free.js': 'Hằng ngày',
  '69-marry-rewards.js': 'Hằng ngày',
  '70-four-worship.js': 'Hằng ngày',
  '74-tien-ton-native-auto.js': 'Hằng ngày',
  '89-free-daily-sign.js': 'Hằng ngày',
  '03-daily-core.js': 'Hằng ngày',
  '21-quick-use.js': 'Hằng ngày',
  '34-co-bao-native.js': 'Hằng ngày',
  '34-fabao-treasure.js': 'Hằng ngày',
  '35-equipment-treasure.js': 'Hằng ngày',
  '26-fabao-fast.js': 'Hằng ngày',
  '27-craft-low.js': 'Hằng ngày',
  '40-soul-stone-fast.js': 'Hằng ngày',
  '41-season-rewards.js': 'Hằng ngày',
  '55-crystal-capture.js': 'Hằng ngày',
  '72-bag-open-session.js': 'Hằng ngày',
  '88-lilian-team-rewards.js': 'Hằng ngày',
  '15-honor-targets.js': 'PvP',
  '16-strongest-team.js': 'PvP',
  '65-marry-arena.js': 'PvP',
  '71-kiem-khieu.js': 'PvP',
  '46-team-coordinator.js': 'PvP',
  '47-boss-team.js': 'PvP',
  '86-tien-duyen-dai-chien.js': 'PvP',
  '23-beast-island.js': 'Khác',
  '00-material-reserve.js': 'Khác',
  '01-parallel-actions.js': 'Khác',
  '01-quest-priority.js': 'Khác',
  '01-red-dot-module.js': 'Khác',
  '04-engine.js': 'Khác',
  '05-event-manager.js': 'Khác',
  '11-auto-tianquan.js': 'Khác',
  '19-account-features.js': 'Khác',
  '22-confirm-popups.js': 'Khác',
  '28-appearance-auto.js': 'Khác',
  '29-quest-goals.js': 'Khác',
  '30-tienvi-goals.js': 'Khác',
  '31-cuu-tieu-lenh.js': 'Khác',
  '31-four-async-scans.js': 'Khác',
  '31-map-task-radar.js': 'Khác',
  '31-skill-rewards.js': 'Khác',
  '33-progress-planner.js': 'Khác',
  '37-reborn-goals.js': 'Khác',
  '38-reborn-executors.js': 'Khác',
  '42-world-eye.js': 'Khác',
  '44-red-navigator.js': 'Khác',
  '45-monster-plate.js': 'Khác',
  '48-guild-boss.js': 'Khác',
  '49-adventure.js': 'Khác',
  '51-demon-king-recovery.js': 'Khác',
  '52-item-trace.js': 'Khác',
  '79-honghoang-map-ready.js': 'Khác',
  '79-mathan-rage.js': 'Khác',
  '80-diet-tho-hao-auto.js': 'Khác',
  '86-xianfu-tasks.js': 'Khác',
  '87-crossserver-achievements.js': 'Khác'
};
const publicFiles = new Map([
  ['/', ['index.html', 'text/html; charset=utf-8']],
  ['/app.js', ['app.js', 'text/javascript; charset=utf-8']],
  ['/styles.css', ['styles.css', 'text/css; charset=utf-8']]
]);

if (!Number.isInteger(port) || port < 1024 || port > 65535) {
  throw new Error('KVPV_DASHBOARD_PORT must be an integer between 1024 and 65535.');
}

let buildCache = { key: '', value: null };

function readBuildStatus() {
  const manifestPath = path.join(root, 'MANIFEST.json');
  const fullPath = path.join(root, 'KVPV_V1_FULL.js');
  try {
    const manifestStat = fs.statSync(manifestPath);
    const fullStat = fs.statSync(fullPath);
    const key = [manifestStat.size, manifestStat.mtimeMs, fullStat.size, fullStat.mtimeMs].join(':');
    if (buildCache.key === key && buildCache.value) return buildCache.value;

    const artifact = readArtifact(root);
    const manifest = JSON.parse(fs.readFileSync(manifestPath, 'utf8'));
    const fullBundle = fs.readFileSync(fullPath, 'utf8');
    buildCache = {
      key,
      value: {
        ok: true,
        build: artifact.build,
        sha256: artifact.sha256,
        embeddedModules: Array.isArray(manifest.embeddedModules) ? manifest.embeddedModules.length : null,
        controlSchemaReady: fullBundle.includes(`window.__KVPV_CONTROL_SCHEMA=Object.freeze(${JSON.stringify(moduleSchema)});`),
        controlProfileVersionReady: fullBundle.includes('window.__KVPV_CONTROL_PROFILE_VERSION=6;'),
        checkedAt: Date.now()
      }
    };
  } catch (error) {
    buildCache = {
      key: '',
      value: { ok: false, error: String(error.message || error).slice(0, 180), checkedAt: Date.now() }
    };
  }
  return buildCache.value;
}

function maskedActor(actor) {
  return actor.length > 6 ? `${actor.slice(0, 3)}…${actor.slice(-3)}` : '***';
}

function actorReference(actor) {
  return crypto.createHmac('sha256', actorRefSecret).update(actor).digest('hex').slice(0, 32);
}

function summarizeReport(report, filename) {
  const actor = String(report?.actor ?? '');
  if (report?.schema !== 1 || !/^[1-9]\d{4,24}$/.test(actor) || `${actor}.json` !== filename ||
      report.at > Date.now() + 5000 ||
      !Number.isFinite(report.at) || !/^[a-f0-9]{12}$/.test(String(report.build ?? ''))) return null;

  const redDots = Array.isArray(report.redDots) ? report.redDots.slice(0, 256) : [];
  const activeDots = redDots.filter(dot => dot && dot.active === true);
  const stage = report.stage && typeof report.stage === 'object' ? report.stage : {};
  const entry = report.manualEntry && typeof report.manualEntry === 'object' ? report.manualEntry : {};
  const dailyTrial = report.dailyTrial && typeof report.dailyTrial === 'object' ? report.dailyTrial : {};
  const control = report.desktopControl && typeof report.desktopControl === 'object' ? report.desktopControl : {};
  const combatRaw = report.combat && typeof report.combat === 'object' ? report.combat : {};
  const comboRaw = report.comboPolicy && typeof report.comboPolicy === 'object' ? report.comboPolicy : null;
  const stallRaw = report.combatStall && typeof report.combatStall === 'object' ? report.combatStall : {};
  const modulePresence = Array.isArray(report.modulePresence) ? report.modulePresence.slice(0, 300) : [];
  const redDotCatalog = Array.isArray(report.redDotCatalog) ? report.redDotCatalog.slice(0, 256)
    .filter(item => Number.isSafeInteger(item?.id) && item.id >= 0 &&
      typeof item.name === 'string' && item.name.length <= 100 &&
      typeof item.controlGroup === 'string' && item.controlGroup.length > 0 && item.controlGroup.length <= 80)
    .map(item => ({ id: item.id, name: item.name, group: item.controlGroup, enabled: item.enabled !== false })) : [];
  const now = Date.now();
  const ageMs = Math.max(0, now - report.at);
  const heartbeatAt = Number.isFinite(report.heartbeatAt) && report.heartbeatAt <= now + 5000
    ? report.heartbeatAt
    : report.at;
  const heartbeatAgeMs = Math.max(0, now - heartbeatAt);
  const num = (v, max = 1e12) => Number.isFinite(Number(v)) && Number(v) >= 0 && Number(v) <= max ? Number(v) : null;
  const hp = Array.isArray(combatRaw.targetHP) ? combatRaw.targetHP.slice(0, 2).map(v => num(v)) : null;
  const comboOrder = Array.isArray(comboRaw?.basicOrder)
    ? comboRaw.basicOrder.slice(0, 5).map(Number).filter(id => Number.isSafeInteger(id) && id >= 8001 && id <= 8005)
    : [];
  const combat = {
    state: String(combatRaw.state ?? '').slice(0, 40),
    error: String(combatRaw.error ?? '').slice(0, 200),
    activeController: String(combatRaw.activeController ?? '').slice(0, 40),
    targetName: String(combatRaw.targetName ?? '').slice(0, 60),
    targetHP: hp,
    targetType: num(combatRaw.targetType, 100),
    distance: num(combatRaw.distance),
    hitReason: String(combatRaw.hitReason ?? '').slice(0, 80),
    hitRunning: combatRaw.hitRunning === true,
    documentFocused: typeof combatRaw.documentFocused === 'boolean' ? combatRaw.documentFocused : null,
    tickAgeMs: num(combatRaw.tickAgeMs),
    timerActive: combatRaw.timerActive === true,
    timerRepairs: num(combatRaw.timerRepairs, 1e6),
    attempts: num(combatRaw.attempts, 1e9),
    dispatch: num(combatRaw.dispatch, 1e9),
    reason: String(combatRaw.reason ?? '').slice(0, 80),
    stall: String(stallRaw.diagnosis?.code ?? '').slice(0, 60)
  };
  const comboPolicy = comboRaw ? {
    cadence: num(comboRaw.cadence, 8),
    basicOrder: comboOrder,
    useReadyRowsOnly: comboRaw.useReadyRowsOnly === true,
    nativeCooldownPreserved: comboRaw.nativeCooldownPreserved === true,
    error: String(comboRaw.error ?? '').slice(0, 200)
  } : null;

  // Event schedule / priority telemetry is read-only from the reporter.
  // Keep every projected value primitive or a short array of primitives.
  const eventRaw = report.eventSchedule && typeof report.eventSchedule === 'object' ? report.eventSchedule : {};
  const priorityRaw = report.eventPriority && typeof report.eventPriority === 'object' ? report.eventPriority : {};
  const dateKey = v => /^\d{4}-\d{2}-\d{2}$/.test(String(v ?? '')) ? String(v) : null;
  const eventRow = x => x && typeof x === 'object' ? ({
    key: String(x.key ?? '').slice(0, 60),
    name: String(x.name ?? '').slice(0, 80),
    time: String(x.time ?? '').slice(0, 40),
    dateKey: dateKey(x.dateKey),
    action: String(x.action ?? '').slice(0, 30),
    unlock: String(x.unlock ?? '').slice(0, 120),
    priority: num(x.priority, 100),
    start: num(x.start),
    end: num(x.end)
  }) : null;
  const catalogRow = x => x && typeof x === 'object' ? ({
    key: String(x.key ?? '').slice(0, 60),
    name: String(x.name ?? '').slice(0, 80),
    days: Array.isArray(x.days) ? x.days.slice(0, 7).map(Number).filter(d => Number.isInteger(d) && d >= 0 && d <= 6) : [],
    slots: Array.isArray(x.slots) ? x.slots.slice(0, 4).map(v => String(v).slice(0, 30)) : [],
    instants: Array.isArray(x.instants) ? x.instants.slice(0, 8).map(v => String(v).slice(0, 10)) : [],
    action: String(x.action ?? '').slice(0, 30),
    unlock: String(x.unlock ?? '').slice(0, 120),
    entry: String(x.entry ?? '').slice(0, 60),
    priority: num(x.priority, 100)
  }) : null;
  const eventSchedule = {
    localTime: String(eventRaw.data?.localTime ?? '').slice(0, 60),
    tz: String(eventRaw.data?.tz ?? eventRaw.clock?.timezone ?? '').slice(0, 40),
    active: Array.isArray(eventRaw.data?.active) ? eventRaw.data.active.slice(0, 12).map(eventRow).filter(Boolean) : [],
    upcoming: Array.isArray(eventRaw.data?.upcoming) ? eventRaw.data.upcoming.slice(0, 10).map(eventRow).filter(Boolean) : [],
    catalog: Array.isArray(eventRaw.catalog) ? eventRaw.catalog.slice(0, 40).map(catalogRow).filter(Boolean) : [],
    error: String(eventRaw.error ?? '').slice(0, 200)
  };
  const eventEntryRaw = priorityRaw.eventEntry && typeof priorityRaw.eventEntry === 'object' ? priorityRaw.eventEntry : null;
  const eventPriority = {
    reason: String(priorityRaw.reason ?? '').slice(0, 80),
    hold: priorityRaw.hold && typeof priorityRaw.hold === 'object' ? {
      key: String(priorityRaw.hold.key ?? '').slice(0, 60),
      name: String(priorityRaw.hold.name ?? '').slice(0, 80),
      phase: String(priorityRaw.hold.phase ?? '').slice(0, 30),
      mode: String(priorityRaw.hold.mode ?? '').slice(0, 30),
      minutesUntil: num(priorityRaw.hold.minutesUntil, 10000)
    } : null,
    eventEntry: eventEntryRaw ? {
      key: String(eventEntryRaw.key ?? '').slice(0, 60),
      attempts: num(eventEntryRaw.attempts, 10),
      maxAttempts: num(eventEntryRaw.maxAttempts, 10),
      pendingSince: num(eventEntryRaw.pendingSince),
      nextRetryInMs: num(eventEntryRaw.nextRetryInMs, 600000),
      lastReason: String(eventEntryRaw.lastReason ?? '').slice(0, 80)
    } : null,
    confirmedEvents: num(priorityRaw.confirmedEvents, 1e6),
    history: Array.isArray(priorityRaw.history) ? priorityRaw.history.slice(-8).map(h => ({
      kind: String(h?.kind ?? '').slice(0, 40),
      detail: String(h?.detail ?? '').slice(0, 80)
    })) : [],
    error: String(priorityRaw.error ?? '').slice(0, 200)
  };

  return {
    actor: maskedActor(actor),
    actorRef: actorReference(actor),
    at: report.at,
    ageMs,
    heartbeatAgeMs,
    online: heartbeatAgeMs <= 30000,
    build: report.build,
    sourceBuild: /^[a-f0-9]{12}$/.test(String(report.sourceBuild ?? '')) ? String(report.sourceBuild) : null,
    entry: {
      started: entry.started === true,
      mode: String(entry.mode ?? '').slice(0, 40),
      reason: String(entry.reason ?? '').slice(0, 100)
    },
    stage: {
      auto: stage.auto === true,
      running: stage.running === true,
      job: String(stage.job ?? '').slice(0, 60),
      step: String(stage.step ?? '').slice(0, 60)
    },
    dailyTrial: {
      phase: String(dailyTrial.phase ?? '').slice(0, 40),
      reason: String(dailyTrial.reason ?? '').slice(0, 100),
      knbInspireAllowed: dailyTrial.knbInspireAllowed === true
    },
    combat,
    comboPolicy,
    eventSchedule,
    eventPriority,
    allowKNB: report.allowKNB === true,
    redDots: {
      active: activeDots.length,
      automatic: activeDots.filter(dot => dot.automatic === true).length,
      names: activeDots.slice(0, 6).map(dot => String(dot.name ?? 'Red-dot').slice(0, 60))
    },
    redDotCatalog,
    missingExecutors: Array.isArray(report.missing) ? Math.min(report.missing.length, 80) : 0,
    modules: modulePresence.filter(module => Array.isArray(module?.present) && module.present.length > 0).length,
    desktopControl: {
      reason: String(control.reason ?? '').slice(0, 80),
      lastError: String(control.lastError ?? '').slice(0, 1200),
      reloadRequired: control.reloadRequired === true,
      runtimeModules: Array.isArray(control.runtimeModules)
        ? control.runtimeModules.filter(file => Object.hasOwn(moduleSchema, file)).slice(0, 128)
        : [],
      requested: /^[a-f0-9]{32}$/.test(String(control.requested ?? '')) ? control.requested : null,
      applied: /^[a-f0-9]{32}$/.test(String(control.applied ?? '')) ? control.applied : null,
      modules: Object.fromEntries(Object.entries(control.modules && typeof control.modules === 'object' ? control.modules : {})
        .filter(([file, enabled]) => Object.hasOwn(moduleSchema, file) && typeof enabled === 'boolean'))
    }
  };
}

function readDiagnosticEntries() {
  const dir = path.join(root, '.kvpv-live', 'diagnostics');
  let names;
  try {
    names = fs.readdirSync(dir).filter(name => /^[1-9]\d{4,24}\.json$/.test(name)).slice(0, 64);
  } catch (error) {
    if (error.code === 'ENOENT') return [];
    throw error;
  }

  const reports = [];
  for (const name of names) {
    try {
      const file = path.join(dir, name);
      const stat = fs.lstatSync(file);
      if (!stat.isFile() || stat.isSymbolicLink() || stat.size > maxDiagnosticBytes) continue;
      const report = JSON.parse(fs.readFileSync(file, 'utf8'));
      const summary = summarizeReport(report, name);
      if (summary) reports.push({ actorId: String(report.actor), summary });
    } catch (error) {
      if (error.code !== 'ENOENT') console.warn(`Skipping unreadable diagnostic ${name}: ${error.message}`);
    }
  }
  return reports.sort((a, b) => b.summary.at - a.summary.at).slice(0, 32);
}

function readDiagnostics() {
  return readDiagnosticEntries().map(entry => entry.summary);
}

function readManagedProfiles() {
  let doc;
  try {
    doc = readControlDocument(root);
  } catch (error) {
    // A corrupt control profile must degrade to "no managed profiles" instead
    // of taking down the whole status endpoint. The next write will replace it.
    console.error('[dashboard] cannot read control profiles:', error?.message || error);
    return [];
  }
  return Object.entries(doc.actors || {}).map(([actor, profile]) => ({
    actorRef: actorReference(actor),
    revision: profile.revision,
    modules: profile.modules || {},
    redDots: profile.redDots || null
  }));
}

function getModuleCatalog() {
  const groupOrder = ['Giao tranh (tự chọn theo map)', 'Hằng ngày', 'PvP', 'Khác'];
  return Object.entries(moduleSchema).map(([file, api]) => ({
    file,
    api: Array.isArray(api) ? api.join(', ') : api,
    group: moduleGroups[file] || 'Khác',
    label: moduleLabels[file] || file.replace(/^\d+-/, '').replace(/\.js$/, '').replace(/[-_]+/g, ' ')
  })).sort((left, right) =>
    (groupOrder.indexOf(left.group) - groupOrder.indexOf(right.group)) ||
    left.label.localeCompare(right.label, 'vi') ||
    left.file.localeCompare(right.file));
}

function readControlBody(request) {
  return new Promise((resolve, reject) => {
    const chunks = [];
    let length = 0;
    let tooLarge = false;
    request.on('data', chunk => {
      length += chunk.length;
      if (length > maxControlRequestBytes) tooLarge = true;
      else if (!tooLarge) chunks.push(chunk);
    });
    request.on('end', () => {
      if (tooLarge) {
        const error = new Error('Dữ liệu điều khiển vượt quá giới hạn.');
        error.statusCode = 413;
        reject(error);
        return;
      }
      let body;
      try {
        body = JSON.parse(Buffer.concat(chunks).toString('utf8'));
      } catch {
        const error = new Error('Nội dung điều khiển không phải JSON hợp lệ.');
        error.statusCode = 400;
        reject(error);
        return;
      }
      if (!body || typeof body !== 'object' || Array.isArray(body)) {
        const error = new Error('Nội dung điều khiển phải là một object JSON.');
        error.statusCode = 400;
        reject(error);
        return;
      }
      resolve(body);
    });
    request.on('error', reject);
  });
}

function validRedDotControlsForCatalog(value, catalog) {
  if (!validRedDotControls(value) || !Array.isArray(catalog)) return false;
  const ids = new Set(catalog.map(item => String(item.id)));
  const groups = new Set(catalog.map(item => item.group));
  return Object.entries(value.ids).every(([id]) => ids.has(id)) &&
    Object.entries(value.groups).every(([group]) => groups.has(group));
}

function sendJson(response, status, value) {
  response.writeHead(status, {
    'Content-Type': 'application/json; charset=utf-8',
    'Cache-Control': 'no-store',
    'X-Content-Type-Options': 'nosniff'
  });
  response.end(JSON.stringify(value));
}

function handleModuleUpdate(request, response) {
  if (request.headers.origin !== `http://${host}:${port}` && request.headers.origin !== `http://localhost:${port}`) {
    sendJson(response, 403, { ok: false, error: 'Yêu cầu điều khiển phải đến từ dashboard localhost.' });
    return;
  }
  readControlBody(request).then(body => {
    if (typeof body.actorRef !== 'string' || !/^[a-f0-9]{32}$/.test(body.actorRef)) {
      const error = new Error('Chưa chọn nhân vật hợp lệ.');
      error.statusCode = 400;
      throw error;
    }
    const target = readDiagnosticEntries().find(entry => actorReference(entry.actorId) === body.actorRef);
    if (!target) {
      const error = new Error('Không tìm thấy nhân vật trong báo cáo cục bộ. Hãy làm mới trạng thái.');
      error.statusCode = 404;
      throw error;
    }
    if (!target.summary.online) {
      const error = new Error('Nhân vật đã ngắt kết nối. Chỉ có thể áp dụng cho nhân vật đang kết nối.');
      error.statusCode = 409;
      throw error;
    }
    const moduleKeys = body.modules && typeof body.modules === 'object' && !Array.isArray(body.modules)
      ? Object.keys(body.modules)
      : [];
    if (moduleKeys.length > 0 &&
        readBuildStatus().controlSchemaReady !== true) {
      const error = new Error('Cần chạy npm.cmd run build trước khi áp dụng cấu hình module mới.');
      error.statusCode = 409;
      throw error;
    }
    if (body.redDots !== undefined && !validRedDotControlsForCatalog(body.redDots, target.summary.redDotCatalog)) {
      const error = new Error('Cấu hình red-dot có nhóm hoặc mục không được nhân vật hỗ trợ.');
      error.statusCode = 400;
      throw error;
    }
    if (body.redDots !== undefined && readBuildStatus().controlProfileVersionReady !== true) {
      const error = new Error('Cần chạy npm.cmd run build trước khi áp dụng cấu hình module/red-dot.');
      error.statusCode = 409;
      throw error;
    }
    const saved = writeModuleControls(root, target.actorId, body.modules || {}, body.redDots);
    sendJson(response, 200, {
      ok: true,
      actorRef: body.actorRef,
      revision: saved.revision,
      modules: saved.modules,
      redDots: saved.redDots
    });
  }).catch(error => {
    sendJson(response, Number.isInteger(error.statusCode) ? error.statusCode : 400, {
      ok: false,
      error: String(error.message || error).slice(0, 300)
    });
  });
}

function readStatus() {
  const profiles = new Map(readManagedProfiles().map(profile => [profile.actorRef, profile]));
  const reports = readDiagnostics().map(report => ({
    ...report,
    controlProfile: profiles.get(report.actorRef) || null
  }));
  const connected = reports.filter(report => report.online).length;
  return {
    ok: true,
    at: Date.now(),
    build: readBuildStatus(),
    sync: connected > 0 ? 'connected' : 'disconnected',
    connectedAccounts: connected,
    reports,
    moduleCatalog: getModuleCatalog()
  };
}

const server = http.createServer((request, response) => {
  const allowedHosts = new Set([`${host}:${port}`, `localhost:${port}`]);
  if (!allowedHosts.has(String(request.headers.host ?? '').toLowerCase())) {
    sendJson(response, 403, { ok: false, error: 'Localhost requests only.' });
    return;
  }

  const origin = request.headers.origin;
  if (origin && origin !== `http://${host}:${port}` && origin !== `http://localhost:${port}`) {
    sendJson(response, 403, { ok: false, error: 'Cross-origin requests are not allowed.' });
    return;
  }

  let pathname;
  try {
    pathname = new URL(request.url, `http://${host}:${port}`).pathname;
  } catch {
    sendJson(response, 400, { ok: false, error: 'Invalid request URL.' });
    return;
  }

  if (pathname === '/api/modules' && request.method === 'POST') {
    handleModuleUpdate(request, response);
    return;
  }

  if (pathname === '/api/health' && request.method === 'GET') {
    sendJson(response, 200, {
      ok: true,
      project: path.basename(root),
      host,
      port,
      mode: 'dashboard',
      checkedAt: Date.now()
    });
    return;
  }

  if (request.method !== 'GET') {
    response.writeHead(405, { Allow: 'GET, POST', 'Cache-Control': 'no-store' });
    response.end();
    return;
  }

  if (pathname === '/api/status') {
    try {
      sendJson(response, 200, readStatus());
    } catch (error) {
      sendJson(response, 500, { ok: false, error: String(error.message || error).slice(0, 180) });
    }
    return;
  }

  const file = publicFiles.get(pathname);
  if (!file) {
    sendJson(response, 404, { ok: false, error: 'Not found.' });
    return;
  }

  try {
    const body = fs.readFileSync(path.join(__dirname, 'public', file[0]));
    response.writeHead(200, {
      'Content-Type': file[1],
      'Cache-Control': 'no-store',
      'X-Content-Type-Options': 'nosniff',
      'Content-Security-Policy': "default-src 'self'; script-src 'self'; style-src 'self'; connect-src 'self'; img-src 'self' data:; object-src 'none'; base-uri 'none'; frame-ancestors 'none'; frame-src 'none'; form-action 'none'"
    });
    response.end(body);
  } catch (error) {
    sendJson(response, 500, { ok: false, error: `Cannot read dashboard UI: ${String(error.message || error).slice(0, 120)}` });
  }
});

server.on('error', error => {
  console.error(`Dashboard could not listen on http://${host}:${port}: ${error.message}`);
  process.exitCode = 1;
});

// Export pure helpers for tests without auto-starting a server in test runs.
if (require.main === module) {
  server.listen(port, host, () => {
    console.log(`KVPV dashboard: http://${host}:${port}`);
    console.log('Read-only local status; stop with Ctrl+C.');
  });
} else {
  module.exports = { summarizeReport, maskedActor, actorReference, getModuleCatalog };
}
