# DEVELOPMENT_RULES — KVPV

> Đọc trước mỗi nhiệm vụ, sau `MASTER_CONTEXT.md`. Mọi rule ở đây là **CONFIRMED** nếu có source/AGENTS line; rule mới từ phiên điều tra hiện tại được gắn evidence tương ứng.

---

## 1. Phạm vi thay đổi

1. **Không tự ý refactor, cleanup, style-only rewrite.** **CONFIRMED** — `AGENTS.md:47-55`.
2. **Không xóa module, global, API, file, export** khi chưa có proof và phê duyệt riêng. **CONFIRMED** — `AGENTS.md:47-55`; `KVPV_ARCHITECTURE_AUDIT.md:49-62`.
3. **Không đổi gameplay logic, skill priority, cooldown, API server, cấu trúc dữ liệu game** ngoài phạm vi yêu cầu. **CONFIRMED** — user rules hiện tại; `AGENTS.md:102-115`, `KVPV_ARCHITECTURE_AUDIT.md:66-73`.
4. **Không đổi tên global API**, event contract, manifest order, priority semantics, settle/TTL, event codes, red-dot IDs. **CONFIRMED** — `AGENTS.md:117-121`, `KVPV_ARCHITECTURE_AUDIT.md:66-73`.
5. **Không sửa ngoài phạm vi nhiệm vụ**: đặc biệt `windows-app`, game assets, sync config, user modifications. **CONFIRMED** — `AGENTS.md:121`, `AGENTS.md:88`.
6. **Không hand-edit generated bundle** (`KVPV_V1_FULL.js`, `KVPV_V1_ESM.js`, patch, Android outputs). Rebuild từ ESM bằng `npm run build` / `node build-android.cjs`. **CONFIRMED** — `AGENTS.md:120`, `CODEBASE_AUDIT.md:25-28`.

---

## 2. Quy trình bắt buộc

### Trước nhiệm vụ
1. Đọc `AI_CONTEXT/MASTER_CONTEXT.md`.
2. Đọc `AI_CONTEXT/DEVELOPMENT_RULES.md` (file này).
3. Đọc `AI_CONTEXT/CURRENT_STATE.md`.
4. Đọc `AI_CONTEXT/HANDOFF.md`.
5. Đọc `AI_CONTEXT/TASK_QUEUE.md`.
6. Đọc tài liệu liên quan trực tiếp (`PROJECT_ARCHITECTURE.md`, `SYSTEM_INVENTORY.md`, `BUG_REGISTRY.md`, `DECISION_LOG.md`, `FILE_INDEX.md`, `TEST_REGISTRY.md`, `MODULE_MAP.md`, `RISK_REGISTER.md`, báo cáo forensic tương ứng).
7. Kiểm tra source thực tế trước khi sửa: mở file canonical, xác nhận line/gate/owner/caller/callee còn đúng. **QUY TẮC AI_CONTEXT**; lý do: nhiều báo cáo cũ có line/drift và kết luận đã bị đảo ngược.

### Trong nhiệm vụ
8. Ưu tiên sửa trong module đã tồn tại; không tạo wrapper/factory/manager/registry mới. **CONFIRMED** — `AGENTS.md:47-55`.
9. Giữ ownership, scene/map gates, cooldown/rate limits, RPC signatures, server ACK waits và policy guards. **CONFIRMED** — `AGENTS.md:38-46`, `AGENTS.md:100-115`.
10. Với combat: controller không có lane thì không `selectSkill()`, không `combat()`, không đổi tốc độ di chuyển; claim→native command phải nằm trong cùng synchronous turn. **CONFIRMED** — `AGENTS.md:104-107`, `KVPV_ARCHITECTURE_AUDIT.md:45`, verified `02-scene.mjs:74-162`.
11. Native `selectSkill()` / `_f7t()` có side effect; chỉ preview bằng read-only selector state, không gọi preview để đo. **CONFIRMED** — `AGENTS.md:100`, `AGENTS.md:106`.
12. Không bypass cooldown/animation: `false && ...` trong `12-basic-outside.mjs:206,212` phải giữ nguyên. **CONFIRMED** — `AGENTS.md:111`.

### Sau nhiệm vụ
13. Cập nhật `CURRENT_STATE.md`, `TASK_QUEUE.md`, `BUG_REGISTRY.md` nếu phát hiện lỗi, `DECISION_LOG.md` nếu có quyết định mới, `CHANGELOG.md` nếu sửa source, và `HANDOFF.md`. **QUY TẮC AI_CONTEXT**.
14. Validate bằng `npm run build` + source review; **không** chạy `npm test`, verify script, regression pin, export check, live mode, browser/game trừ khi user yêu cầu. **Ngoại lệ 2026-11-30**: user mở chế độ runtime trace Console-only, bounded 256, có `stop()` (`HANDOFF.md` mục 15) — chỉ quan sát, không phát lệnh gameplay. **CONFIRMED** — `AGENTS.md:22-27`, `AGENTS.md:91`, user turn hiện tại.
15. Commit source/build/project-instruction changes trong cùng turn; message nêu build hash khi rebuild; không push. **CONFIRMED** — `AGENTS.md:56-60`.

---

## 3. Quy tắc đặc thù theo subsystem

| Subsystem | Rule | Evidence |
|---|---|---|
| Red dot | Handler nằm ở `01-red-dot-module.mjs`; `44-red-navigator` chỉ navigation; xác thực red-dot ID từ client source trước khi code; di chuyển handler thì disable old registration của chính feature đó | `AGENTS.md:70-92` |
| Far ring | Scope constants phải là concatenated strings; không stub `[]/false/null`; chỉ `11/16/17` được named map; TQ focus OFF mặc định | `AGENTS.md:145-151` |
| TH300 | Một config Phù Văn-style; không reintroduce preset setters đã xóa (`setBasicOnly`, `setTianQuanFourBasics`, v.v.); `KVPV_TH300.start/status` phải tồn tại sau `initialize()` | `AGENTS.md:146-154`, `AGENTS.md:165` |
| Skill pacing | `KVPV_ASK_GAP_MS` mặc định 100ms clamp 1..5000; poll không vượt ask gap; basic-first; Tuyệt Học sweep không chờ cooldown riêng; direct PVP cast dùng `chainArm()` | `AGENTS.md:144`, `AGENTS.md:155`, `AGENTS.md:167`, `AGENTS.md:115` |
| Dispatcher | Giữ priority 0-100, settle 250ms, TTL 1200ms, tie-break `priority desc → firstSeen asc → sender asc`, actorValid immutable owner lock; không thêm token manager | `02-scene.mjs:74-162`, `KVPV_ARCHITECTURE_AUDIT.md:73`, commit `8cc83fb` |
| Watchdog | Giữ guard owner `priority>=80` (`09-modes.mjs:687-688`); không clear owner cao đang live | commit `0a1f8a7`, `KVPV_REPAIR_MASTER_PLAN.md` |
| Movement/Range | Band 300..310; `09-range-keeper310` không withdraw trong `ringRecovery`; radial recovery 1500ms/eps .001; stand still theo scope | working memory, `AGENTS.md:152-153` |
| Companion | Một package `KVPV_SKILL_PACKAGE.applyToScope()` từ `50-companion-combat`; không alternate; immediate native `combat()` sau `selectSkill()` | `AGENTS.md:104-107`, working memory |
| Diagnostics | Read-only bounded actor-scoped; không command/recovery tự động; không thêm diagnostics files/report paths | `AGENTS.md:93-99` |
| Dashboard/profile | Host validate (`live/desktop-controls.cjs`) và browser validate (`72-desktop-control.mjs`) là hai lớp độc lập; không gộp | `KVPV_ARCHITECTURE_AUDIT.md:53` |
| Event | `KVPV_EVENTS13/24/25`, `V.register`, actor event `1039` là contract; hooks giữ đến unload là thiết kế | `KVPV_ARCHITECTURE_AUDIT.md:71`, `05-event-manager.mjs:1265` |

---

## 4. Evidence policy (bắt buộc)

- Mọi kết luận quan trọng: gắn một trong **CONFIRMED / LIKELY / POSSIBLE / UNKNOWN / REJECTED**.
- Mỗi `CONFIRMED` phải có path + line hoặc commit/build hash kiểm được.
- Không ghi lại thông tin đã bị source hiện tại phủ nhận. Khi đọc báo cáo cũ, đối chiếu trước khi tin.
- Ví dụ đã áp dụng:
  - **REJECTED**: `31-map-task-radar` / `00-skill-async-observer` orphan-loop do init — current `31:50`, `00:44-45` có `old.stop()`.
  - **REJECTED**: `09-combat-engine.tick()` stale snapshot qua await — file có 0 token `await`.
  - **CONFIRMED source / UNKNOWN runtime**: duplicate timer `43-context-brain` sau live patch (`43:323/128`, `runtime-bundles.cjs:85/102`).
  - **REJECTED sau P2-8/P2-9**: expired candidate tái dùng `firstSeen` cũ và failed claim để lại candidate — `02-scene.mjs:110/125` prune qua `select(lane,at)`, giữ verdict `won`, xoá candidate mới thua; harness `D-02/D-05` inverted. Settle-wait candidate (đã thắng nhưng chưa đủ 250ms) vẫn được giữ. `81-tranh-ba-tu-phuong-pvp` withdraw ở claim-fail + sau cast (P2-11, `P2-11-STATIC`), không đụng native `combat()`/`_f7t()`. `84:92`/`71:210` tách guard re-arm (P2-12, `REARM-STATIC`), giữ no-op khi pollMs không đổi và timer còn sống. Hook focus TQ (`16`/`17`/`25`) dedupe theo identity trước `push` (P3-13, `HOOK-DEDUPE-STATIC`). P1-6 ban đầu REJECTED bằng source review nhưng **đã mở lại bằng trace runtime**: 4 lần `08-centre-tap` moveTo khi `mover.running()===true`. Fix tối thiểu: guard ngay tại `08:3785`/`:3907`, không thêm lease/timer. Giữ `84:128`/`23:895` làm control; conflicts lane `null`/`09-combat-engine` là native path. BUG-11 giữ POSSIBLE (`ACK-SCOPE-STATIC`), BUG-12 INERT (`SCHEDULER-SYNC-STATIC`); không đổi contract ACK/scheduler khi chưa có trace.

---

## 5. Điều kiện "hoàn thành"

Không được tuyên bố xong khi:
- Chưa chạy build (nếu có source change) và review diff source/bundle.
- Chưa cập nhật `CURRENT_STATE.md` + `HANDOFF.md`.
- Chưa commit source change trong cùng turn.
- Chưa nêu rõ phần nào là UNKNOWN/chưa có bằng chứng runtime.
