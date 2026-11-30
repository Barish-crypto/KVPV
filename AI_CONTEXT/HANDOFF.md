# HANDOFF — KVPV (tài liệu bàn giao quan trọng nhất)

> Cập nhật 2026-11-30 08:25 GMT+7. Agent tiếp theo: đọc file này **ngay sau** `MASTER_CONTEXT.md`, `DEVELOPMENT_RULES.md`, `CURRENT_STATE.md`, rồi mới đọc tài liệu liên quan và source thực tế.
>
> Không có source production nào bị sửa trong phiên khởi tạo này. Mọi fix đang chờ phê duyệt.

---

## 1. Mục tiêu đang làm

Xây dựng bộ nhớ dự án bền vững trong `AI_CONTEXT/` để bất kỳ agent nào cũng hiểu kiến trúc, trạng thái, lịch sử, lỗi đã biết và việc tiếp theo mà không cần người dùng giải thích lại. Phiên này chỉ **đọc + tạo tài liệu AI_CONTEXT**; không triển khai patch.

---

## 2. Trạng thái công việc

| Item | Trạng thái |
|---|---|
| Discovery (cấu trúc, source, 4 báo cáo gốc, audits, git history) | HOÀN TẤT |
| 10 tài liệu `AI_CONTEXT/*.md` | ĐANG HOÀN TẤT / sẽ commit docs-only |
| Forensics consolidation | HOÀN TẤT trước phiên này (`KVPV_REPAIR_MASTER_PLAN.md`, commit `1d737ac`) |
| Source changes | KHÔNG CÓ |
| Build | KHÔNG chạy ở phiên này; build ID hiện tại `c83119a48f56` (`MANIFEST.json`) |
| Harness forensic | 28/28 PASS (baseline, `node tests/forensic/kvpv-forensic-tests.mjs`) |
| Chờ phê duyệt | Tất cả task P0-P3 trong `TASK_QUEUE.md` |

---

## 3. Việc đã hoàn thành

1. Đọc toàn bộ 4 báo cáo gốc và đối chiếu source: `KVPV_SHARED_STATE_AUDIT.md`, `KVPV_SCHEDULER_AUDIT.md`, `KVPV_RACE_CONDITION_REPORT.md`, `KVPV_DISPATCHER_TRACE.md`.
2. Tạo 10 file trong `AI_CONTEXT/` (xem mục 9).
3. Xác nhận baseline sạch: `git diff HEAD -- esm build.cjs live runtime-v1.js package.json src` trống; HEAD trước docs `1d737ac`.
4. Tổng hợp root cause ranking, bug registry, task queue, decision log, changelog, regression invariants.
5. Giữ nguyên mọi policy: no KNB, no gameplay change, no refactor, no module deletion, no API rename, no live automation.

---

## 4. Việc chưa hoàn thành

- Chưa có phê duyệt cho bất kỳ fix P0-P3.
- Chưa áp dụng fix nào vào source.
- Chưa rebuild sau phiên docs này (không cần).
- Chưa đo runtime game: số timer, command-after-ownership-loss, native throw, move conflict, ACK mismatch — tất cả UNKNOWN.
- Các báo cáo forensic gốc vẫn untracked trong git (xem `CURRENT_STATE.md` mục 5).

---

## 5. Phát hiện mới quan trọng nhất

- **REJECTED**: `31-map-task-radar` và `00-skill-async-observer` không còn orphan-loop do init — `31:50`, `00:44-45` có `old?.stop?.()`.
- **CONFIRMED source**: live patch chỉ re-init bootstrap modules (`live/runtime-bundles.cjs:85/102`); `43-context-brain` là bootstrap (`manifest.json:31`) và arm timer mới (`43:323/128`) không dừng timer cũ.
- **CONFIRMED source**: 4 module selectable `11/17/31/00` thường giữ instance cũ qua patch (`72-desktop-control.mjs:280-288`) — code mới không chạy đến khi reload tab.
- **CONFIRMED structural**: `04-engine.execute()` có `bag()`/`getItemCountById` trước `try` (`04-engine.mjs:32992/32994/32996/33012/33034`) → `ST.busy` có thể kẹt vĩnh viễn.
- **CONFIRMED source**: flag `KVPV_TH300_RUNNING` gán trước validate (`08:3703/3705`) → `71:231`/`84:80` tự yield.
- **CONFIRMED**: radar `R.key` latch dù no executor (`31-map-radar:278/316/299-300`).

---

## 6. Quyết định đã thống nhất

Xem `AI_CONTEXT/DECISION_LOG.md`. Những quyết định nền tảng:
- ESM là nguồn sự thật; bundle generated.
- Không có test suite; validation = build + source review; harness forensic là công cụ độc lập.
- Strict minimal code policy.
- Dispatcher là admission gate; không thêm token manager.
- Actor validity dùng immutable owner lock (`8cc83fb`); watchdog giữ owner `priority>=80` (`0a1f8a7`).
- Sửa lifecycle/shared-state/cleanup trước dispatcher.
- Không clear `lane.busy` trong `stop()`; không clear `lane.pending` trong catch execute.

---

## 7. File đã sửa

**Không có file source production nào bị sửa trong phiên này.**

Chỉ tạo/cập nhật:
- `AI_CONTEXT/MASTER_CONTEXT.md`
- `AI_CONTEXT/PROJECT_ARCHITECTURE.md`
- `AI_CONTEXT/SYSTEM_INVENTORY.md`
- `AI_CONTEXT/DEVELOPMENT_RULES.md`
- `AI_CONTEXT/CURRENT_STATE.md`
- `AI_CONTEXT/TASK_QUEUE.md`
- `AI_CONTEXT/DECISION_LOG.md`
- `AI_CONTEXT/BUG_REGISTRY.md`
- `AI_CONTEXT/CHANGELOG.md`
- `AI_CONTEXT/HANDOFF.md` (file này)

`CHANGELOG.md` ghi các source change lịch sử từ `git log`, không phải phiên hiện tại.

---

## 8. File tuyệt đối không được sửa khi chưa có phê duyệt cụ thể

- `esm/modules/*.mjs` — trừ đúng file/line trong task đã được phê duyệt.
- `esm/index.mjs`, `esm/manifest.json` — trừ khi task thêm/xoá/di chuyển module được phê duyệt.
- `build.cjs`, `live/*.cjs`, `edge-addon/**`, `android/**`, `dashboard/server.cjs`, `config/**`, `package.json`.
- Generated bundles: `KVPV_V1_FULL.js`, `KVPV_V1_ESM.js`, `KVPV_FULL_THIEN_QUAN.js`, `KVPV_PB_BOSS_DAILY.js`, `KVPV_SCAN_LIVE_PATCH.js`, `MANIFEST.json`.
- `src/**` (legacy snapshot).
- `windows-app/**` (user said không cần).
- Game assets, sync config, user modifications.
- Global API names, event codes, red-dot IDs, skill IDs, cooldown tables, manifest order, dispatcher priority/settle/TTL.
- Không xoá module/global/export/file dù audit trước đó từng đề xuất — cần proof + phê duyệt riêng.

---

## 9. Tài liệu AI_CONTEXT

| File | Nội dung chính |
|---|---|
| `MASTER_CONTEXT.md` | Dự án, mục tiêu, công nghệ, cây thư mục, thành phần, nguyên tắc |
| `PROJECT_ARCHITECTURE.md` | Kiến trúc, build flow, module relationships, data flow, caller/callee |
| `SYSTEM_INVENTORY.md` | 127 module + API, shared state, scheduler, listeners, dispatcher, dependencies |
| `DEVELOPMENT_RULES.md` | Read-before/write-after protocol, evidence policy, subsystem rules |
| `CURRENT_STATE.md` | HEAD/build state, completed, bugs, UNKNOWN, untracked, pending approvals |
| `TASK_QUEUE.md` | P0-P3, blocked, done criteria, rejected work |
| `DECISION_LOG.md` | Quyết định + lý do + alternative bị loại |
| `BUG_REGISTRY.md` | BUG-01..12 + rejected claims, evidence, reproduction, fix direction |
| `CHANGELOG.md` | Source changes có commit/build hash, validation, rollback |
| `HANDOFF.md` | File này |

---

## 10. Rủi ro còn tồn tại

1. Mọi root cause là **source-level**; chưa có trace runtime có sequence number.
2. Duplicate timer `43` có đường source rõ nhưng chưa đo số timer thực tế.
3. Dispatcher starvation/firstSeen reproduce được bằng dispatcher thật + mock clock, nhưng chưa chứng minh gây `combat_dispatch_wait` trong game.
4. `ST.busy` structural stuck chỉ thành lỗi runtime nếu getter native ném.
5. Movement early-release (`08:3811/3915/3935`) có thể cho phép moveTo thứ hai trong lúc moveTo thứ nhất còn chạy; chưa có trace arrival.
6. Nhiều báo cáo forensic gốc untracked; agent sau phải đọc source trước khi tin báo cáo.
7. Nếu sửa P0-3, `stopAutoPve()` có thể tắt PvE một nhịp — cần xác nhận.

---

## 11. Bước tiếp theo chính xác

**Dừng lại chờ người dùng phê duyệt.** Nếu được phê duyệt, thực hiện theo thứ tự:

1. Đọc lại `MASTER_CONTEXT.md` → `DEVELOPMENT_RULES.md` → `CURRENT_STATE.md` → `HANDOFF.md` → `BUG_REGISTRY.md` entry tương ứng → source thực tế.
2. Bắt đầu **BUG-01 / P0-1**: `esm/modules/04-engine.mjs`. Chuyển `try{` từ dòng **33012** lên ngay sau `ST.busy=true` dòng **32992**; không đổi thứ tự câu lệnh, `catch(e){halt(k,e);}` hay `finally{ST.pending=null;ST.busy=false;}`.
3. Chạy `node tests/forensic/kvpv-forensic-tests.mjs` — kỳ vọng `RC-08-STATIC` chuyển FAIL, `T-01` control vẫn PASS, tổng không có FAIL ngoài kỳ vọng.
4. Chạy `npm run build`; review diff source + bundle; xác nhận `git diff --stat -- esm build.cjs live runtime-v1.js package.json src` chỉ chứa `04-engine.mjs` + artifacts rebuild.
5. Cập nhật `CURRENT_STATE.md`, `TASK_QUEUE.md`, `BUG_REGISTRY.md`, `DECISION_LOG.md`, `CHANGELOG.md`, `HANDOFF.md` trong cùng turn.
6. Commit ngay, message nêu build hash; **không push**.
7. Sau đó mới hỏi phê duyệt cho P0-2, rồi P0-3. Không gộp nhiều fix vào một commit.
