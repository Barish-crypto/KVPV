# Kiến trúc client game & phân lớp module KVPV

> **Snapshot lịch sử (2026-12-20):** số liệu module, sơ đồ lớp và lộ trình bên dưới phản ánh thời điểm đó (còn `04-engine.mjs`, `07-hitrun-compat.mjs`, 124 module). Kiến trúc hiện hành xem `AGENTS.md` (mục Singularity) và `esm/manifest.json`; `docs/module-layers.json` / `docs/native-hooks.json` là manifest pin của test, không phải danh mục runtime hiện tại.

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

Manifest máy đọc: `docs/module-layers.json` (pin test `tests/logic/module-layers.test.mjs` bảo đảm đủ 124 module, mỗi module đúng một lớp). Đây là sắp xếp taxonomy/đăng ký, **không đổi hành vi runtime, không đổi tên file** để không phá import/build.

| Lớp KVPV | Số module | Tương ứng |
|---|---:|---|
| L0-platform | 9 | Nền tảng/chính sách tài khoản, điều khiển desktop, entry thủ công (tương ứng SDK/platform của client) |
| L1-core | 16 | Lõi điều phối: bot manager, engine, event, supervisor, context (tương ứng manager/model trung tâm) |
| L2-scene | 12 | Scene/context: phạm vi map, far-ring, điều hướng (tương ứng scene manager của client) |
| L3-combat | 32 | Combat/skill nhân vật: rotation, range, boss, Tuyệt Học (tương ứng battle/skill model) |
| L4-companion | 2 | Companion: Linh Thú/Phúc Oa/Ngự Thú/Thần Thú/Dinh Thự |
| L5-daily-quest | 37 | Daily/quest/progression: việc hằng ngày, mục tiêu, phần thưởng |
| L6-ui | 5 | UI/popup/red-dot: panel, popup xác nhận, chấm đỏ (tương ứng view/panel của client) |
| L7-event | 11 | Sự kiện theo lịch: quiz, lễ hội, đấu trường, cross-server |

### L0-platform (9)

`00-account-policy.mjs`, `00-manual-entry-policy.mjs`, `00-material-reserve.mjs`, `00-preflight.mjs`, `00-spending-policy.mjs`, `19-account-features.mjs`, `72-desktop-control.mjs`, `73-frame-click.mjs`, `99-manual-entry.mjs`

### L1-core (16)

`00-bot-manager.mjs`, `00-native-adapter.mjs`, `00-daily-clock.mjs`, `00-module-scenarios.mjs`, `01-parallel-actions.mjs`, `01-quest-priority.mjs`, `03-timeline.mjs`, `04-engine.mjs`, `05-event-manager.mjs`, `18-supervisors.mjs`, `33-progress-planner.mjs`, `43-context-brain.mjs`, `62-event-priority.mjs`, `82-move-visual99.mjs`, `83-movement-observer.mjs`, `93-freeze-heal.mjs`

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

## Deep-dive 2026-12-20 (số liệu tĩnh trên file client)

### Bundle game chính (17,6 MB, 307.280 dòng)

| Chỉ số | Số |
|---|---:|
| Class prototype khác nhau (receiver của `.prototype.`) | 7.687 |
| Lượt `.prototype.` | 15.389 |
| Khai báo `function _...` | 8.750 |
| Lượt `.ins` / `.inst` | 35.672 / 5.311 |
| Đường singleton `.ins` khác nhau | 4.145 |
| `_Ba` cấp 1 / cấp 2 khác nhau | 391 / 1.653 |
| `_ft` cấp 1 khác nhau | 497 |
| Event: `.event(` / `.on(` / `.off(` | 2.718 / 1.798 / 1.204 |
| Panel: `.open(` / `.close(` / `openByActionId` / `isOpened` | 3.028 / 1.351 / 100 / 218 |
| Panel id literal khác nhau | 934 |
| Network: `.send(` / `rqEtScene` / `selectTar` | 1.570 / 159 / 341 |
| Loop: `Laya.timer` / `frameLoop` / `setTimeout` | 3.963 / 163 / 75 |
| Config: `getCfg` / `mpack` | 5.945 / 151 |
| Skill/animation: `getActionTween` / `_rtt` / `_wet` / `timeScale` | 455 / 83 / 12 / 12 |

Kết luận: game không có vòng lặp riêng bằng `requestAnimationFrame` (0 lượt trong bundle chính) — mọi nhịp chạy qua **Laya.timer** của engine. Event là hệ `.event/.on/.off` tự chế trên manager, không phải DOM event (`addEventListener` chỉ 8, `dispatchEvent` 0). Singleton `.ins` là xương sống: 4.145 đường khác nhau, bot chỉ chạm một phần rất nhỏ.

### Bản đồ móc native: hệ con -> đường -> module bot -> rủi ro update

Manifest máy đọc: `docs/native-hooks.json` (334 đường native khác nhau, 2.479 lượt tham chiếu trong `esm/modules/`; pin test kiểm tra manifest khớp quét tĩnh).

| Hệ con | Đường native chính | Bot móc ở | Rủi ro khi game đổi tên |
|---|---|---|---|
| Nhân vật/user | `_Ba._rJ._O$` (372 lượt bot) | 04, 03, 08, 50 và hầu hết module | **Cao nhất**: vỡ là mất nhận diện nhân vật toàn bot |
| Scene/map hiện tại | `_Ba._$a._yo` (196), `_C._Mn._Cn` (75) | 02, 00-far-scope, 43 | Cao: sai map -> mọi cổng scope sai |
| Model scene | `_Ba._Co._Mo` (81) | 03, 04, 20 | Cao |
| Controller scene | `_Ba._sst._Cht` (50), `rqEtScene`/`swpCpy` | 02 (guard no-touch), 26 file gọi rqEtScene | Cao: guard + chuyển cảnh |
| UI/panel manager | `_ft._Y4n` (46), `open/openByActionId/isOpened/getPanelById` | 22, 01, 04 | Trung bình-cao: wrapper chồng đã gây tràn stack 2026-12-19 |
| Config | `_ft._h$` (36), `getCfg` | 04, 01, catalog skill | Trung bình: sai config -> sai điều kiện |
| Skill selector | `_rtt`/`_wet` (83/56 lượt bot, 7 file) | 08, 50, 12 | Cao cho combat: mất bảng skill = không cast (đã gặp Thần Thú/Ngự Thú) |
| Animation | `getActionTween` (54 lượt, 5 file), `timeScale` | 00-skill-async-observer, 08 | Trung bình: chỉ tốc độ pose |
| Target | `selectTar` (81 lượt, 16 file) | 02, 12, farm | Trung bình |

### Laya engine (1,4 MB)

`window.Laya` với `__packages`/`__classmap`/`__sysClass` là registry class của engine; render WebGL (137 lượt), `requestAnimationFrame` chỉ 4 lượt — engine gói RAF thành timer/frameLoop cho game dùng. Bot không gọi `Laya.timer`/`frameLoop` trực tiếp (0 lượt) mà dùng scheduler riêng; điểm chạm engine thật là `getActionTween`/`timeScale` trên avatar (tăng tốc pose) — đây là lớp ổn định nhất vì tên thuộc engine, không bị obfuscate theo bản game.

### Đối chiếu module KVPV (124 module, 110.974 dòng)

- **Phình bất thường**: `04-engine.mjs` 47.514 dòng = 43% toàn bộ code, 1.369 function, 629 lượt móc native. Kế tiếp `01-red-dot-module` 7.562, `08-range-evidence` 7.127, `03-daily-core` 5.393. Bốn file này là 61% code.
- **Phụ thuộc chéo lớp**: chỉ 25 import chéo lớp (ESM import thật rất ít; coupling chính qua 318 global `KVPV_*`). Chéo đáng chú ý: L1-core -> L3/L5 (04-engine, 18-supervisors, 33-progress-planner), L0 -> L3/L6 (00-preflight, 99-manual-entry). Lớp thấp gọi lớp cao qua global nên taxonomy hiện là mô tả, chưa phải biên enforce.
- **Global dùng chung nhiều nhất**: `KVPV_FAR_SCOPE` và `KVPV_EVENT_PRIORITY` (22 file), `KVPV_STAGE_AUTO` (20), `KVPV_DESKTOP_CONTROL`/`KVPV_CONTEXT_BRAIN` (16). Đây là các "singleton" kiểu client của chính KVPV — cùng bệnh dễ vỡ nếu đổi tên, nhưng do mình kiểm soát.
- **Móc native tập trung**: 111/123 file chạm `.ins`, 75 file chạm `.inst`; nhưng 2 file 04+01 chiếm 1.044/2.479 lượt đường native. Tách được hai file này là giảm rủi ro update nhiều nhất.
- **Wrapper**: `__KVPV_ORIGINAL` chỉ xuất hiện 21 lượt/6 file trong khi nhiều nơi tự bọc native — họ lỗi bọc chồng (manager.open, tienTon, boss-combat) sẽ còn tái phát ở chỗ chưa qua `KVPV_HOOK_CHAIN` (15 file đã dùng).

### Lộ trình refactor ưu tiên (chưa thực thi phần đổi hành vi)

1. **Native adapter một cửa**: gom `_Ba._rJ._O$`, `_Ba._$a._yo`, `_C._Mn._Cn`, `_ft._Y4n` vào một module L1 duy nhất trả object đã chuẩn hoá; game đổi tên chỉ sửa một chỗ. Ưu tiên cao nhất.
2. **Tách 04-engine** theo lớp đã xếp: scheduler/timer -> L1, daily job -> L5, smelt/compose ack -> L6. Tách dần từng closure có pin test, không viết lại.
3. **Mọi wrapper qua KVPV_HOOK_CHAIN**: cấm bọc tay native mới; pin test quét `Object.defineProperty(...open...)`/gán `owner[key]=wrapped` ngoài chain.
4. **Enforce biên lớp bằng pin test**: import chéo lớp thấp->cao phải nằm trong allowlist; global `KVPV_*` mới phải đăng ký trong manifest.
5. Tách `01-red-dot-module` (7.562 dòng): dung luyện, progression, panel handler là ba vai khác nhau.

Phần đã thực thi vòng deep-dive: tài liệu + `docs/native-hooks.json` + pin test khớp quét tĩnh.

### Đã thực thi 2026-12-20 (vòng adapter)

1. **Native adapter xong bước đầu**: module `00-native-adapter.mjs` (L1-core, module thứ 124, init ngay sau bot-manager) gom nhân vật `_Ba._rJ._O$.ins`, scene `_Ba._$a._yo.ins`, panel manager `_ft._Y4n.ins`/`window_WinMgr`, bảng skill selector `_rtt/_wet` sau `KVPV_NATIVE.{user,scene,panelManager,selectorRows,status}`. Native còn nguyên thì trả đúng object cũ; tên biến đổi thì quét đường dự phòng và kiểm chứng hình dạng object trước khi nhận. Đã chuyển 56 caller nóng (43-context-brain 20, 08-range-evidence 24, 50-companion-combat 9, 22-confirm-popups 3) sang adapter kèm fallback đường trực tiếp. Caller còn lại chuyển dần từng miếng.
3. **Cấm bọc tay mới**: `tests/logic/wrapper-chain-allowlist.test.mjs` — 13 file/25 điểm bọc hiện có trong allowlist có lý do, phát sinh mới test đỏ.
4. **Biên lớp import**: `tests/logic/layer-boundary-imports.test.mjs` — 14 cạnh import chéo lớp hiện có trong allowlist, cạnh mới test đỏ.
Còn lại: chuyển nốt caller sang adapter (04-engine 71 lượt user là miếng lớn nhất), tách 04-engine (mục 2), tách 01-red-dot (mục 5), đăng ký global KVPV_* mới trong manifest (phần còn lại mục 4).
