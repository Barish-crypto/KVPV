// Lane 10 (tính năng mới/UX) — prototype an toàn, CHỈ ĐỌC.
//
// Preset tự động theo ngữ cảnh: thay vì Abigail gạt tay từng module
// mỗi khi đổi chế độ (daily xong → farm, tới giờ boss, túi đầy, đêm),
// bot tự chọn preset từ snapshot ngữ cảnh. Prototype này chỉ là logic
// CHỌN preset + lý do; danh sách module của từng preset do Abigail chốt
// một lần, việc áp preset thuộc dashboard/desktop-control sẵn có.
//
// Nguyên tắc theo baseline toàn tự động + luật cứng của làn:
// - Daily luôn P1: còn daily/quest chưa xong thì preset daily thắng
//   mọi preset farm/boss (farm nghỉ nhường daily).
// - Không tự đổi preset qua lại liên tục: giữ preset tối thiểu
//   minDwellMs trừ khi ngữ cảnh khẩn (chết, túi đầy, sự kiện sắp đóng).
// - Ngữ cảnh thiếu/chưa rõ: giữ preset hiện tại, ghi rõ chưa rõ —
//   không đoán để đổi chế độ.
//
// Schema snapshot (mọi trường tuỳ chọn):
// {
//   now, currentPreset, currentSinceAt,
//   actor: { recognized, isDead, bagFull },
//   daily: { remaining, unknown },        // số việc daily/quest còn lại
//   event: { label, startsInMs, endsInMs, manualOnly },
//   boss: { windowOpen: bool },
//   hourLocal: 0-23                        // giờ Asia/Saigon
// }

import { readFileSync } from 'node:fs';
import { pathToFileURL } from 'node:url';

export const PRESETS = Object.freeze({
  daily: 'Chỉ daily/quest (P1)',
  farm: 'Farm nhẹ (daily vẫn P1, farm nghỉ nhường)',
  boss: 'Boss/sự kiện theo lịch',
  safe: 'An toàn tối thiểu (chết/túi đầy/chưa nhận diện)',
});

const DEFAULT_MIN_DWELL_MS = 10 * 60 * 1000;
const EVENT_SOON_MS = 15 * 60 * 1000;

function num(value) {
  const n = Number(value);
  return Number.isFinite(n) ? n : null;
}

export function choosePreset(snapshot = {}, options = {}) {
  const snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
  const nowMs = num(options.now) ?? num(snap.now) ?? Date.now();
  const minDwellMs = num(options.minDwellMs) ?? DEFAULT_MIN_DWELL_MS;
  const current = Object.hasOwn(PRESETS, snap.currentPreset) ? snap.currentPreset : null;
  const currentSinceMs = num(snap.currentSinceAt);
  const actor = snap.actor && typeof snap.actor === 'object' ? snap.actor : {};
  const daily = snap.daily && typeof snap.daily === 'object' ? snap.daily : {};
  const event = snap.event && typeof snap.event === 'object' ? snap.event : {};
  const boss = snap.boss && typeof snap.boss === 'object' ? snap.boss : {};

  let wanted = null;
  let reason = '';
  let urgent = false;

  if (actor.recognized === false || actor.isDead === true || actor.bagFull === true) {
    wanted = 'safe';
    urgent = true;
    reason = actor.isDead === true
      ? 'nhân vật đang chết, về preset an toàn để tự hồi phục'
      : actor.bagFull === true
        ? 'túi đầy, về preset an toàn để dung luyện/dọn túi'
        : 'chưa nhận diện nhân vật, giữ preset an toàn';
  } else if ((num(daily.remaining) ?? 0) > 0 || (num(daily.unknown) ?? 0) > 0) {
    wanted = 'daily';
    // Vòng 34 (tri thức mới từ audit code): daily là P1, dwell giữ
    // farm/boss thêm tới 10 phút khi daily mới xuất hiện là ngược
    // baseline. Sang daily luôn khẩn, bỏ qua dwell; dwell chỉ chống
    // nhảy farm<->boss.
    urgent = true;
    reason = (num(daily.remaining) ?? 0) > 0
      ? `còn ${num(daily.remaining)} việc daily/quest, daily P1 thắng farm/boss`
      : `còn ${num(daily.unknown)} việc chưa rõ trạng thái, ở preset daily để phủ unknown trước`;
  } else if (boss.windowOpen === true) {
    wanted = 'boss';
    reason = 'cửa sổ boss đang mở và daily đã xong';
  } else if (num(event.endsInMs) !== null && num(event.endsInMs) <= EVENT_SOON_MS && num(event.endsInMs) > 0) {
    if (event.manualOnly === true) {
      wanted = current ?? 'farm';
      reason = `sự kiện ${String(event.label ?? '')} sắp đóng nhưng là manual-only, không tự vào (chờ chốt ranh giới)`;
    } else {
      wanted = 'boss';
      urgent = true;
      reason = `sự kiện ${String(event.label ?? '')} sắp đóng, ưu tiên vào trước hạn`;
    }
  } else if (num(daily.remaining) === 0 && num(daily.unknown) === 0) {
    wanted = 'farm';
    reason = 'daily/quest đã xong, chuyển farm nhẹ (farm vẫn nghỉ nhường khi daily mới xuất hiện)';
  } else {
    wanted = current ?? 'daily';
    reason = 'ngữ cảnh chưa đủ rõ, giữ preset hiện tại thay vì đoán';
  }

  const dwellMs = currentSinceMs !== null ? nowMs - currentSinceMs : null;
  const heldByDwell = !urgent
    && current !== null
    && wanted !== current
    && dwellMs !== null
    && dwellMs < minDwellMs;

  const preset = heldByDwell ? current : wanted;
  return {
    preset,
    label: PRESETS[preset],
    changed: current !== null && preset !== current,
    heldByDwell,
    urgent,
    reason: heldByDwell
      ? `muốn sang ${wanted} (${reason}) nhưng preset ${current} mới giữ ${Math.round(dwellMs / 60000)} phút, chờ đủ thời gian giữ tối thiểu để không nhảy qua lại`
      : reason,
    touchesSaved: 'mỗi lần đổi chế độ bằng tay (gạt module trên dashboard) được xoá; Abigail chỉ chốt danh sách module từng preset một lần',
  };
}

export function demoPresetSnapshot(nowMs = Date.now()) {
  return {
    now: nowMs,
    currentPreset: 'farm',
    currentSinceAt: nowMs - 30 * 60000,
    actor: { recognized: true, isDead: false, bagFull: false },
    daily: { remaining: 3, unknown: 1 },
    boss: { windowOpen: false },
    hourLocal: 20,
  };
}

function main(argv) {
  const file = argv.find((arg) => !arg.startsWith('--'));
  const snapshot = argv.includes('--demo') || !file
    ? demoPresetSnapshot()
    : JSON.parse(readFileSync(file, 'utf8'));
  const result = choosePreset(snapshot);
  process.stdout.write(`Preset: ${result.preset} — ${result.label}\nLý do: ${result.reason}\nĐổi preset: ${result.changed ? 'có' : 'không'}\n`);
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  main(process.argv.slice(2));
}
