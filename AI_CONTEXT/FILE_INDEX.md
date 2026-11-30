# FILE_INDEX — KVPV

> Mục đích: theo dõi **phạm vi khám phá và vị trí tài liệu**, không sao chép nội dung dài. Nội dung chi tiết nằm ở file được liên kết.
>
> Cập nhật 2026-11-30 08:31 GMT+7; bổ sung trạng thái sau P2-8 (xem mục 5). Evidence policy xem [DEVELOPMENT_RULES.md](./DEVELOPMENT_RULES.md).

---

## 1. Inventory tài liệu AI_CONTEXT

| File | Exists | Content checked | Status | Action |
|---|---|---|---|---|
| [MASTER_CONTEXT.md](./MASTER_CONTEXT.md) | YES | YES | COMPLETE (updated 08:31) | Giữ nguyên |
| [PROJECT_ARCHITECTURE.md](./PROJECT_ARCHITECTURE.md) | YES | YES | COMPLETE | Giữ nguyên |
| [SYSTEM_INVENTORY.md](./SYSTEM_INVENTORY.md) | YES | YES | COMPLETE (127/127 module khớp manifest) | Giữ nguyên |
| [DEVELOPMENT_RULES.md](./DEVELOPMENT_RULES.md) | YES | YES | COMPLETE (updated 08:31) | Giữ nguyên |
| [CURRENT_STATE.md](./CURRENT_STATE.md) | YES | YES | COMPLETE (updated 08:31) | Giữ nguyên |
| [TASK_QUEUE.md](./TASK_QUEUE.md) | YES | YES | COMPLETE (updated 08:31) | Giữ nguyên |
| [DECISION_LOG.md](./DECISION_LOG.md) | YES | YES | COMPLETE (updated 08:31, D-13/D-14) | Giữ nguyên |
| [BUG_REGISTRY.md](./BUG_REGISTRY.md) | YES | YES | COMPLETE | Giữ nguyên; không phát hiện bug mới |
| [CHANGELOG.md](./CHANGELOG.md) | YES | YES | COMPLETE (updated 08:31, `72acec8`) | Giữ nguyên |
| [HANDOFF.md](./HANDOFF.md) | YES | YES | COMPLETE (updated 08:31, checkpoint mục 12) | Giữ nguyên |
| [FILE_INDEX.md](./FILE_INDEX.md) | YES (mới) | YES | COMPLETE | Tạo mới; không trùng file cũ |
| [TEST_REGISTRY.md](./TEST_REGISTRY.md) | YES (mới) | YES | COMPLETE | Tạo mới; không trùng file cũ |
| [MODULE_MAP.md](./MODULE_MAP.md) | YES (mới) | YES | COMPLETE | Tạo mới; không trùng file cũ |
| [RISK_REGISTER.md](./RISK_REGISTER.md) | YES (mới) | YES | COMPLETE | Tạo mới; không trùng file cũ |

Phân loại dùng: **COMPLETE / INCOMPLETE / OUTDATED / MISSING / CONFLICTING**. Không có file nào bị đánh giá CONFLICTING trong lần audit này; các thay đổi là cập nhật trạng thái/bổ sung protocol, không đảo ngược quyết định kỹ thuật.

---

## 2. Tài liệu gốc đã đọc (root)

| File | Exists | Content checked | Vai trò | Action |
|---|---|---|---|---|
| `AGENTS.md` | YES | YES | Project map, rules, ownership, red-dot, policy | Giữ nguyên |
| `README.md` | YES | partial (đã đọc cấu trúc/mục liên quan) | Hướng dẫn tổng hợp | Giữ nguyên |
| `CODEBASE_AUDIT.md` | YES | YES | Baseline complexity/module counts | Giữ nguyên; số liệu historical |
| `KVPV_ARCHITECTURE_AUDIT.md` | YES | YES | Subsystem ownership/compatibility | Giữ nguyên |
| `KVPV_SHARED_STATE_AUDIT.md` | YES | YES (full) | 4 forensic source reports | Giữ nguyên |
| `KVPV_SCHEDULER_AUDIT.md` | YES | YES (full) | 4 forensic source reports | Giữ nguyên |
| `KVPV_RACE_CONDITION_REPORT.md` | YES | YES (full) | 4 forensic source reports | Giữ nguyên |
| `KVPV_DISPATCHER_TRACE.md` | YES | YES (full) | 4 forensic source reports | Giữ nguyên |
| `KVPV_REPAIR_MASTER_PLAN.md` | YES | YES (full) | Consolidated repair plan | Giữ nguyên |
| `KVPV_ROOT_CAUSE_MASTER_REPORT.md` | YES | YES | Root-cause synthesis | Giữ nguyên |
| `KVPV_CROSS_MODULE_INTERACTION_MAP.md` | YES | YES | Interaction map | Giữ nguyên |
| `KVPV_LIFECYCLE_FAILURE_MATRIX.md` | YES | YES | Lifecycle matrix | Giữ nguyên |
| `KVPV_REPRODUCTION_TEST_RESULTS.md` | YES | YES | Harness results | Giữ nguyên |
| `KVPV_MINIMAL_FIX_PLAN.md` | YES | YES | Fix proposal | Giữ nguyên |

---

## 3. Phạm vi source đã khám phá

| Area | Path | Trạng thái | Ghi chú |
|---|---|---|---|
| Canonical ESM | `esm/modules/*.mjs` | CHECKED (127 files) | Nguồn sự thật; đối chiếu trực tiếp các đường hot path |
| Catalog | `esm/index.mjs`, `esm/manifest.json` | CHECKED | 127 module, 125 initialized; module coverage 127/127 trong `SYSTEM_INVENTORY.md` |
| API surface | `esm/api.mjs` | CHECKED | ~250 getter; không tự xoá |
| Build | `build.cjs` | CHECKED | prepareUpdate `:179-187`, bundle `:189-217`, vm.Script `:219` |
| Runtime runtime | `live/runtime-bundles.cjs`, `live/desktop-controls.cjs`, `live/core.cjs` | CHECKED | bootstrap/selectable/install gating |
| Dashboard | `dashboard/server.cjs`, `esm/modules/72-desktop-control.mjs` | CHECKED | profile validation/install |
| Extension | `edge-addon/**` | CHECKED (cấu trúc) | Generated core; không hand-edit |
| Android | `android/**` | CHECKED (cấu trúc) | Generated from FULL |
| Legacy snapshot | `src/**` | NOT SOURCE | Không dùng làm nguồn sửa/build |
| Scenario | `config/module-scenarios.json`, `tools/module-scenarios.cjs` | CHECKED | `scenarios:check` read-only |
| Tests/forensic | `tests/forensic/kvpv-forensic-tests.mjs` | CHECKED | 28/28 PASS; không phải test suite dự án |
| Generated bundles | `KVPV_V1_FULL.js`, `KVPV_V1_ESM.js`, `MANIFEST.json` | CHECKED (metadata) | Không hand-edit |
| Windows app | `windows-app/**` | EXCLUDED | User said không cần |

---

## 4. Nguyên tắc cập nhật index

1. Không tạo file trùng nội dung; liên kết tới file chủ sở hữu.
2. Khi thêm tài liệu mới: thêm 1 dòng vào bảng mục 1, gắn Status/Action.
3. Khi source thay đổi: cập nhật `CURRENT_STATE.md`, `CHANGELOG.md`, `HANDOFF.md`; index chỉ cập nhật nếu phạm vi khám phá thay đổi.
4. Không đánh dấu COMPLETE khi chưa đọc nội dung; "tồn tại" ≠ "đã kiểm tra".
5. Source hiện tại là xác minh cuối cùng; báo cáo cũ chỉ là danh sách cần kiểm tra.

---

## 5. Trạng thái sau autonomous resume (P2-8)

- Build ID `ea7db0c4b248` (force-resync, hành vi `eb7f9ae50cd1`); harness 44/44 PASS. Watch artifacts: `.kvpv-live/diagnostics/linh-lung-watch*.json`, watcher `scripts/cdp-watch-linh-lung.cjs`. Trace runtime lưu tại `.kvpv-live/diagnostics/runtime-trace-20261130-0943.json` (235 records/257s) và `cdp-trace-1022886726894{1,6}-*.json` (2 acc/60s). Collector tự động: `scripts/cdp-trace-collect.cjs` qua CDP 9222. Source changes hiện ở `esm/modules/02-scene.mjs`, `81-tranh-ba-tu-phuong-pvp.mjs`, `84-basic310-universal.mjs`, `71-kiem-khieu-basic.mjs`, `16-phu-van-th.mjs`, `17-linh-lung-th.mjs`, `25-rune-boss.mjs`, `tests/forensic/kvpv-forensic-tests.mjs`. Build resync 3 bundle phụ (`KVPV_FULL_THIEN_QUAN.js`, `KVPV_PB_BOSS_DAILY.js`, `KVPV_SCAN_LIVE_PATCH.js`).
- Các doc được đối chiếu/cập nhật trong turn này: `MASTER_CONTEXT`, `PROJECT_ARCHITECTURE`, `SYSTEM_INVENTORY`, `DEVELOPMENT_RULES`, `CURRENT_STATE`, `TASK_QUEUE`, `DECISION_LOG`, `BUG_REGISTRY`, `CHANGELOG`, `HANDOFF`, `FILE_INDEX`, `TEST_REGISTRY`, `MODULE_MAP`, `RISK_REGISTER`.
- Các file archive `.md` untracked trong `AI_CONTEXT/` vẫn là historical; không tự stage/commit/sửa khi chưa yêu cầu.
