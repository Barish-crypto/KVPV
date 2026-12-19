# Kiến trúc client game & phân lớp module KVPV

## Client game sắp xếp thế nào (từ file Abigail gửi 2026-12-20)

| Lớp | File | Vai trò | Bot móc vào bằng |
|---|---|---|---|
| Engine | `fa6156d2-...bin` 1,4MB | Laya engine: `window.Laya`, `__packages`/`__classmap`, render/tween/timer | tween/animation hook, timer |
| Libs | `0ccffbe9-...bin` 92KB | Lib phụ TS (`__extends`...) | gián tiếp qua bundle chính |
| SDK/platform | `vnggamessdk-mini-v3.js`, `thinkingdata`, `gtm.js` | Đăng nhập, analytics, quảng cáo | không móc (chỉ quan sát log) |
| Config | `configs_yuenan.mpacks` | 737 bảng config msgpack, khoá md5 tên bảng; chỉ số boss nằm server | tra catalog skill/tên |
| Game | `e320d56d-..._modo.bin` 17,6MB | Một bundle TS minify: namespace toàn cục `_Ba._rJ._O$...`, class prototype, singleton `.ins`/`.inst`, model/manager/view/panel lồng trong namespace, event qua manager | đường `_Ba...ins`, `manager.open`, selector skill `_rtt/_wet` |
| KVPV core | `kvpv_rust_core.wasm` | WASM core của chính KVPV, build tái dùng khi không có Cargo | bundle inject |

Nguyên tắc của họ: **một namespace toàn cục + singleton + config tách khỏi code**, không import/export. Hệ quả: bot phải móc theo đường dẫn object và dễ vỡ khi game đổi tên biến.

## KVPV sắp xếp lại theo cùng phân lớp

Manifest máy đọc: `docs/module-layers.json` (pin test `tests/logic/module-layers.test.mjs` bảo đảm đủ 123 module, mỗi module đúng một lớp). Đây là sắp xếp taxonomy/đăng ký, **không đổi hành vi runtime, không đổi tên file** để không phá import/build.

| Lớp KVPV | Số module | Tương ứng |
|---|---:|---|
| L0-platform | 9 | Nền tảng/chính sách tài khoản, điều khiển desktop, entry thủ công (tương ứng SDK/platform của client) |
| L1-core | 15 | Lõi điều phối: bot manager, engine, event, supervisor, context (tương ứng manager/model trung tâm) |
| L2-scene | 12 | Scene/context: phạm vi map, far-ring, điều hướng (tương ứng scene manager của client) |
| L3-combat | 32 | Combat/skill nhân vật: rotation, range, boss, Tuyệt Học (tương ứng battle/skill model) |
| L4-companion | 2 | Companion: Linh Thú/Phúc Oa/Ngự Thú/Thần Thú/Dinh Thự |
| L5-daily-quest | 37 | Daily/quest/progression: việc hằng ngày, mục tiêu, phần thưởng |
| L6-ui | 5 | UI/popup/red-dot: panel, popup xác nhận, chấm đỏ (tương ứng view/panel của client) |
| L7-event | 11 | Sự kiện theo lịch: quiz, lễ hội, đấu trường, cross-server |

### L0-platform (9)

`00-account-policy.mjs`, `00-manual-entry-policy.mjs`, `00-material-reserve.mjs`, `00-preflight.mjs`, `00-spending-policy.mjs`, `19-account-features.mjs`, `72-desktop-control.mjs`, `73-frame-click.mjs`, `99-manual-entry.mjs`

### L1-core (15)

`00-bot-manager.mjs`, `00-daily-clock.mjs`, `00-module-scenarios.mjs`, `01-parallel-actions.mjs`, `01-quest-priority.mjs`, `03-timeline.mjs`, `04-engine.mjs`, `05-event-manager.mjs`, `18-supervisors.mjs`, `33-progress-planner.mjs`, `43-context-brain.mjs`, `62-event-priority.mjs`, `82-move-visual99.mjs`, `83-movement-observer.mjs`, `93-freeze-heal.mjs`

### L2-scene (12)

`00-far-scope.mjs`, `00-territory-loot.mjs`, `00-thienquan-scope.mjs`, `00-tq-basic-profile.mjs`, `02-scene.mjs`, `06-range.mjs`, `31-map-task-radar.mjs`, `42-world-eye.mjs`, `44-red-navigator.mjs`, `59-road-cadence.mjs`, `62-resume-stage.mjs`, `79-honghoang-map-ready.mjs`

### L3-combat (32)

`00-boss-recovery.mjs`, `00-boss-session.mjs`, `00-combat-metrics.mjs`, `00-skill-async-observer.mjs`, `00-skill-pacing.mjs`, `07-hitrun-compat.mjs`, `07-tuyet-hoc.mjs`, `08-range-evidence.mjs`, `09-boss-unified.mjs`, `09-combat-engine.mjs`, `09-tq-ma-than.mjs`, `10-experimental-boost.mjs`, `11-auto-tianquan.mjs`, `12-basic-outside.mjs`, `13-transform-skills.mjs`, `16-phu-van-th.mjs`, `17-linh-lung-th.mjs`, `24-summon-boss.mjs`, `25-rune-boss.mjs`, `31-skill-rewards.mjs`, `32-combat-stall.mjs`, `32-xa-menh-lv2-cd0.mjs`, `47-boss-team.mjs`, `48-guild-boss.mjs`, `71-kiem-khieu-basic.mjs`, `71-kiem-khieu.mjs`, `79-mathan-rage.mjs`, `84-basic310-universal.mjs`, `85-le-hoi-khu-thu-boss.mjs`, `86-dinh-cao-basic-combo.mjs`, `90-self-invincibility.mjs`, `99-z-pb-boss-daily.mjs`

### L4-companion (2)

`50-companion-combat.mjs`, `66-pet-travel.mjs`

### L5-daily-quest (37)

`03-daily-core.mjs`, `09-modes.mjs`, `09-range-keeper310.mjs`, `14-eight-floor.mjs`, `15-honor-targets.mjs`, `16-strongest-team.mjs`, `20-daily-trial.mjs`, `23-beast-island.mjs`, `26-fabao-fast.mjs`, `27-craft-low.mjs`, `28-appearance-auto.mjs`, `29-quest-goals.mjs`, `30-tienvi-goals.mjs`, `31-cuu-tieu-lenh.mjs`, `31-four-async-scans.mjs`, `34-co-bao-native.mjs`, `34-fabao-treasure.mjs`, `35-equipment-treasure.mjs`, `37-reborn-goals.mjs`, `38-reborn-executors.mjs`, `40-soul-stone-fast.mjs`, `45-monster-plate.mjs`, `46-team-coordinator.mjs`, `49-adventure.mjs`, `51-demon-king-recovery.mjs`, `55-crystal-capture.mjs`, `56-free-treasure.mjs`, `57-free-daily-bag.mjs`, `58-idle-daily.mjs`, `61-peak-chest.mjs`, `63-peak-completion.mjs`, `64-eight-chest.mjs`, `74-tien-ton-native-auto.mjs`, `80-diet-tho-hao-auto.mjs`, `86-xianfu-tasks.mjs`, `88-lilian-team-rewards.mjs`, `91-free-tq-rewards.mjs`

### L6-ui (5)

`01-red-dot-module.mjs`, `21-quick-use.mjs`, `22-confirm-popups.mjs`, `52-item-trace.mjs`, `72-bag-open-session.mjs`

### L7-event (11)

`41-season-rewards.mjs`, `60-quiz-auto.mjs`, `65-marry-arena.mjs`, `67-login-streak.mjs`, `68-festival-free.mjs`, `69-marry-rewards.mjs`, `70-four-worship.mjs`, `75-dragon-boat-auto.mjs`, `86-tien-duyen-dai-chien.mjs`, `87-crossserver-achievements.mjs`, `89-free-daily-sign.mjs`

## Quy tắc xếp module mới

1. Hạ tầng/chính sách/entry -> L0; điều phối dùng chung -> L1; scene/map -> L2.
2. Đánh nhau/skill nhân vật -> L3; companion -> L4; daily/quest -> L5.
3. Panel/popup/red-dot -> L6; sự kiện theo lịch -> L7.
4. Thêm module mới phải thêm vào `docs/module-layers.json`, test sẽ đỏ nếu thiếu/trùng.
