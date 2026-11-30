# MASTER_CONTEXT — KVPV V1

> Persistent project memory. Any AI agent opening this folder should read this file first, then `DEVELOPMENT_RULES.md`, `CURRENT_STATE.md`, `HANDOFF.md`, `TASK_QUEUE.md`, then documents directly relevant to the task, then verify the actual source before editing.
>
> Evidence policy: every important statement is tagged **CONFIRMED / LIKELY / POSSIBLE / UNKNOWN / REJECTED** and carries a source path (and line where applicable). Do not promote a hypothesis to fact.

---

## 1. Dự án là gì

KVPV V1 là bộ automation chạy trong game KVPV qua tiện ích trình duyệt (Edge/Chrome) và native host. Hệ thống quan sát trạng thái game, tự điều khiển combat, boss, nhiệm vụ ngày, sự kiện, red-dot và các luồng thu thập tài nguyên được người dùng cho phép. **CONFIRMED** — `AGENTS.md:3-6`, `package.json:1-4`, `AGENTS.md:168-173`.

Mục tiêu tổng thể: tự động hóa có kiểm soát, **không tiêu KNB**, không tự mua/top-up, không đổi gameplay logic của game, không tạo sender cạnh tranh, và giữ nguyên các policy/ưu tiên đã được người dùng xác nhận. **CONFIRMED** — `AGENTS.md:89-91`, `AGENTS.md:168-170`, `AGENTS.md:104-115`.

---

## 2. Công nghệ và môi trường

| Thành phần | Giá trị / vai trò | Evidence |
|---|---|---|
| OS assumed | Windows (`win32`), shell `bash` | session context; repo có `.bat` install/sync |
| Runtime đích | Browser extension (Edge primary), game tab, native host | `AGENTS.md:7-20`, `AGENTS.md:168-173` |
| Nguồn canonical | `esm/modules/*.mjs`, `esm/index.mjs`, `esm/manifest.json` | `AGENTS.md:29-36`, `AGENTS.md:119-121` |
| Build | `npm run build` → `build.cjs` sinh FULL/ESM/MANIFEST/Edge core | `package.json:6`, `build.cjs:189-217` |
| Android artifact | `node build-android.cjs` sinh userscript/ZIP từ FULL | `AGENTS.md:22-27` |
| Dependency ngoài | `esbuild@^0.28.2` (dev only) | `package.json:12-14` |
| Test | **Không có script `test`**; không chạy verify/regression pin/export check. Validation = build + source review; harness forensic nằm riêng ở `tests/forensic/` | `package.json:5-11`, `AGENTS.md:22-27`, `AGENTS.md:91`, `tests/forensic/kvpv-forensic-tests.mjs` |
| Dashboard | `node dashboard/server.cjs` tại `127.0.0.1:8765` | `package.json:7`, memory dự án |
| Scenario tools | `npm run scenarios:generate`, `npm run scenarios:check` (read-only check, không phải test suite) | `package.json:9-10` |
| Build hiện tại | `ea7db0c4b248` (`MANIFEST.json:buildId`, sau force-resync, cùng hành vi `eb7f9ae50cd1`); các build trung gian ghi ở `CHANGELOG.md` | `MANIFEST.json`, `git log` |
| Số module | 127 module trong `esm/manifest.json`; 125 trong `initializedModules` | `esm/manifest.json`, `CODEBASE_AUDIT.md:13-15` |
| LOC ESM | ~113.869 (baseline audit); `04-engine.mjs` lớn nhất ~46.498 LOC | `CODEBASE_AUDIT.md:15-17` (baseline historical) |

---

## 3. Cấu trúc thư mục

```text
esm/                    Nguồn canonical
  modules/*.mjs         127 module runtime
  index.mjs             Catalog/public surface (~15k LOC); build validate thứ tự
  manifest.json         Module list, initializedModules, APIs, localFunctions
  data/                 Skill catalog generated + API
build.cjs               Build FULL/ESM/MANIFEST/Edge core; prepareUpdate live patch
live/
  runtime-bundles.cjs   compileModuleRuntime, bootstrap/install order, __kvpvSafeInit
  desktop-controls.cjs  Host-side profile schema/validation
  core.cjs              Native host core
edge-addon/             Extension runtime
dashboard/server.cjs    Local dashboard (profile, toggles)
config/                 module-scenarios.json, cấu hình kịch bản
tools/                  Source manager, scenario generator/checker
android/                userscript + ZIP generated
src/                    Legacy snapshot — KHÔNG dùng làm nguồn sửa/build
KVPV_V1_FULL.js         Generated bundle — KHÔNG hand-edit
KVPV_V1_ESM.js          Generated ESM bundle — KHÔNG hand-edit
MANIFEST.json           Generated metadata
AI_CONTEXT/             Bộ nhớ dự án bền vững (file này)
tests/forensic/         Harness read-only, không phải test suite dự án
*.md                    Báo cáo forensic/audit/planning
```

**CONFIRMED** — `AGENTS.md:7-20`, `CODEBASE_AUDIT.md:25-36`, kiểm tra cây thư mục trực tiếp.

---

## 4. Thành phần quan trọng

| Subsystem | Owner chính | Global/API | Ghi chú |
|---|---|---|---|
| Policy & safety | `00-account-policy`, `00-spending-policy`, `00-manual-entry-policy`, `62-event-priority` | `KVPV_SPENDING_POLICY`, `KVPV_ENTRY_POLICY`, `KVPV_EVENT_PRIORITY` | `allowKNB=false`, `ENTRY_POLICY.manual` |
| Runtime/start | `build.cjs`, `live/runtime-bundles.cjs`, `72-desktop-control.mjs` | `KVPV_V1`, `KVPV_DESKTOP_CONTROL`, `KVPV_INIT_ERRORS` | Bootstrap theo manifest; selectable install khi API thiếu (`72:280-288`); ACK/scheduler latent đã có evidence nguồn |
| Scene/dispatcher | `02-scene.mjs` | `KVPV.core.scene.combat` | 3 lane, settle 250ms, TTL 1200ms, freeze surface (`02-scene.mjs:74-162`) |
| Mode/map | `09-modes.mjs` | `KVPV_MODE` | `syncMap` reset map/scope/floor (`:413-525`) |
| Far ring / TH300 | `08-range-evidence.mjs`, `00-far-scope`, `00-skill-pacing` | `KVPV_TH300`, `KVPV_FAR_SCOPE`, `KVPV_SKILL_PACING` | band 300..310, TQ 306 / LL-PV 307; P1-6 moveTo conflict REJECTED |
| Combat | `09-combat-engine.mjs`, `50-companion-combat.mjs`, `84-basic310-universal.mjs`, PVP modules | `KVPV_COMBAT_ENGINE`, `KVPV_COMPANION_COMBAT`, `KVPV_BASIC310_UNIVERSAL` | Một package skill, một sender player nối tiếp |
| Red dot | `01-red-dot-module.mjs`, `44-red-navigator.mjs` | `KVPV_RED_DOT` | Handler phải nằm ở `01-red-dot-module` (`AGENTS.md:70-92`) |
| Events | `05-event-manager.mjs` | `KVPV_EVENTS13/24/25` | Hooks cố ý giữ đến unload (`05:1265`) |
| Bot manager | `00-bot-manager.mjs` | `KVPV_BOT_MANAGER` | Chỉ route, không game behavior (`AGENTS.md:62-68`) |
| Dashboard | `dashboard/server.cjs`, `72-desktop-control.mjs` | profile rows | Host validate và browser validate là hai lớp độc lập (`KVPV_ARCHITECTURE_AUDIT.md:53`) |

---

## 5. Nguyên tắc bắt buộc

1. **Nguồn sự thật là `esm/`**, không phải `src/` hay bundle. Sửa ESM → build lại → commit trong cùng turn. **CONFIRMED** — `AGENTS.md:29-36`, `AGENTS.md:117-121`.
2. **Strict minimal code policy**: không tạo file/module/class/function/wrapper/manager/factory/adapter/registry/layer mới khi chưa chứng minh capability không tồn tại và không thể nằm ở code hiện có. **CONFIRMED** — `AGENTS.md:47-55`.
3. **Không refactor/style-only**, không xoá module khi nghi ngờ; deletion cần proof qua static imports, index fan-out, manifest schema/bootstrap, runtime registration, dynamic imports, reflection, generated bundle. **CONFIRMED** — `AGENTS.md:47-55`.
4. **Không đổi API/global/event contract/priority/skill/cooldown/gameplay logic** ngoài phạm vi yêu cầu. **CONFIRMED** — `AGENTS.md:102-115`, `KVPV_ARCHITECTURE_AUDIT.md:66-73`.
5. **Commit ngay sau mỗi thay đổi source**, kèm build hash khi có rebuild; không push khi chưa được yêu cầu. **CONFIRMED** — `AGENTS.md:56-60`, user rule 2026-11-24.
6. **Fast-rebuild-safe**: declare locals before use, `receive()` try/catch, `__safeInit`, record errors in `KVPV_INIT_ERRORS`, never `delete window.KVPV_*`, `stop()` clears timers. **CONFIRMED** — `AGENTS.md:38-46`, working memory.
7. **Không chạy test/verify/live/game** trừ khi người dùng yêu cầu rõ ràng. Validation là build + source review. **CONFIRMED** — `AGENTS.md:22-27`, `AGENTS.md:91`.
8. **Bảo tồn policy người dùng**: no KNB/fee/GM/forced holy proc; TQ focus OFF mặc định; automatic level-up off except explicit authorized red dots; `windows-app` không đụng. **CONFIRMED** — `AGENTS.md:89-91`, `AGENTS.md:133-172`.
9. **Mỗi kết luận phải có bằng chứng source/line**; nếu không có trace runtime thì nói rõ UNKNOWN, không nói "đã xảy ra". Quy tắc của `AI_CONTEXT` này.

---

## 6. Cách đọc bộ nhớ này

- Bắt đầu: `MASTER_CONTEXT.md` → `DEVELOPMENT_RULES.md` → `CURRENT_STATE.md` → `HANDOFF.md` → `TASK_QUEUE.md`.
- Theo nhiệm vụ: `PROJECT_ARCHITECTURE.md`, `SYSTEM_INVENTORY.md`, `BUG_REGISTRY.md`, `TASK_QUEUE.md`, `DECISION_LOG.md`, `CHANGELOG.md`.
- Forensics gốc nằm ở root: `KVPV_SHARED_STATE_AUDIT.md`, `KVPV_SCHEDULER_AUDIT.md`, `KVPV_RACE_CONDITION_REPORT.md`, `KVPV_DISPATCHER_TRACE.md`; bản tổng hợp mới nhất là `KVPV_REPAIR_MASTER_PLAN.md`.
- Mọi file cũ có thể chứa nhận định đã bị đảo ngược; luôn đối chiếu source hiện tại trước khi dùng. Ví dụ: orphan-loop của `31-map-task-radar`/`00-skill-async-observer` đã **REJECTED** (`31:50`, `00:44-45` có `old.stop()`).
