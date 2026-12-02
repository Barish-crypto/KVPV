# HANDOFF — KVPV (tài liệu bàn giao quan trọng nhất)

> Cập nhật lần đầu 2026-11-30 08:25 GMT+7; bổ sung checkpoint migration 08:31 (xem mục 12). Agent tiếp theo: đọc file này **ngay sau** `MASTER_CONTEXT.md`, `DEVELOPMENT_RULES.md`, `CURRENT_STATE.md`, rồi `TASK_QUEUE.md`, mới đọc tài liệu liên quan và source thực tế.
>
> Ghi chú phiên khởi tạo (08:25): chưa sửa source, mọi fix khi đó chờ phê duyệt. Trạng thái hiện tại xem mục 14/15.12; build cuối `903dd302ce5d`, harness 45/45.

---

## 1. Mục tiêu đang làm

Xây dựng bộ nhớ dự án bền vững trong `AI_CONTEXT/` để bất kỳ agent nào cũng hiểu kiến trúc, trạng thái, lịch sử, lỗi đã biết và việc tiếp theo mà không cần người dùng giải thích lại. Phiên này chỉ **đọc + tạo tài liệu AI_CONTEXT**; không triển khai patch.

---

## 2. Trạng thái công việc

| Item | Trạng thái |
|---|---|
| Discovery (cấu trúc, source, 4 báo cáo gốc, audits, git history) | HOÀN TẤT |
| 10 tài liệu `AI_CONTEXT/*.md` | HOÀN TẤT — commit `72acec8` |
| Forensics consolidation | HOÀN TẤT trước phiên này (`KVPV_REPAIR_MASTER_PLAN.md`, commit `1d737ac`) |
| Source changes | KHÔNG CÓ |
| Build | KHÔNG chạy ở phiên này; build ID hiện tại `903dd302ce5d` (`MANIFEST.json`) |
| Harness forensic | 45/45 PASS (`node tests/forensic/kvpv-forensic-tests.mjs`) |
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
- Đã trace runtime có sequence number cho move conflict, context flapping, ACK 6365 và Linh Lung/TH300. Còn UNKNOWN: số timer thực tế, command-after-ownership-loss, native throw và ACK mismatch.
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

1. Đọc lại `MASTER_CONTEXT.md` → `DEVELOPMENT_RULES.md` → `CURRENT_STATE.md` → `HANDOFF.md` → `TASK_QUEUE.md` → `BUG_REGISTRY.md` entry tương ứng → source thực tế.
2. Bắt đầu **BUG-01 / P0-1**: `esm/modules/04-engine.mjs`. Chuyển `try{` từ dòng **33012** lên ngay sau `ST.busy=true` dòng **32992**; không đổi thứ tự câu lệnh, `catch(e){halt(k,e);}` hay `finally{ST.pending=null;ST.busy=false;}`.
3. Chạy `node tests/forensic/kvpv-forensic-tests.mjs` — kỳ vọng `RC-08-STATIC` chuyển FAIL, `T-01` control vẫn PASS, tổng không có FAIL ngoài kỳ vọng.
4. Chạy `npm run build`; review diff source + bundle; xác nhận `git diff --stat -- esm build.cjs live runtime-v1.js package.json src` chỉ chứa `04-engine.mjs` + artifacts rebuild.
5. Cập nhật `CURRENT_STATE.md`, `TASK_QUEUE.md`, `BUG_REGISTRY.md`, `DECISION_LOG.md`, `CHANGELOG.md`, `HANDOFF.md` trong cùng turn.
6. Commit ngay, message nêu build hash; **không push**.
7. Sau đó mới hỏi phê duyệt cho P0-2, rồi P0-3. Không gộp nhiều fix vào một commit.

---

## 12. Checkpoint migration & consolidation — 2026-11-30 08:31 GMT+7

**Trạng thái:** docs-only migration HOÀN TẤT ở mức nội dung; commit được tạo trong cùng turn (xem `git log -1` trên nhánh hiện tại). Không source production nào thay đổi.

### Đã làm
- Đọc lại toàn bộ 10 file AI_CONTEXT cũ trước khi sửa; kiểm tra 4 file bổ sung → MISSING → đã tạo: `FILE_INDEX.md`, `TEST_REGISTRY.md`, `MODULE_MAP.md`, `RISK_REGISTER.md`.
- Inventory: 10 file cũ COMPLETE/đã kiểm tra nội dung; 4 file mới COMPLETE; **0 CONFLICTING**.
- Consistency audit: module coverage 127/127 khớp `esm/manifest.json`; harness 28/28 PASS; `git diff HEAD -- esm build.cjs live runtime-v1.js package.json src` trống; build ID vẫn `c83119a48f56`.
- Cập nhật tối thiểu: read order 5 bước (`MASTER_CONTEXT`, `DEVELOPMENT_RULES`, `HANDOFF`, `TASK_QUEUE`), trạng thái docs đã commit `72acec8`, docs-only commit mới trong CHANGELOG, D-13/D-14 trong DECISION_LOG, sections mới trong CURRENT_STATE/TASK_QUEUE/HANDOFF.
- Không quyết định kỹ thuật nào bị đảo ngược; không xoá/di chuyển/ghi đè lịch sử.

### Chưa làm / chờ
- Chưa có phê duyệt P0-P3; chưa fix source; chưa rebuild.
- Chưa trace runtime cho các rủi ro UNKNOWN (xem `RISK_REGISTER.md`).
- Bốn báo cáo forensic gốc và nhiều báo cáo bổ sung vẫn untracked — giữ nguyên, không tự commit.

### Nếu bị ngắt giữa chừng
Checkpoint này là trạng thái đã lưu. Phiên docs-only không còn phần nội dung chưa hoàn thành; nếu cần hash commit cụ thể, kiểm tra `git log -1` và `git status --short -- AI_CONTEXT` trước khi tiếp tục. Không chạy fix P0-1 khi chưa có phê duyệt.

### Bước tiếp theo (không đổi)
Chờ phê duyệt **BUG-01 / P0-1**: `04-engine.mjs:33012` `try{` → ngay sau `:32992`; harness → build → 6 docs → 1 commit. Xem mục 11.

---

## 13. Checkpoint autonomous repair — 2026-11-30 08:45 GMT+7 (lịch sử)

> Mục 11/12 và mục này là lịch sử; mục 14 là trạng thái hiện tại.

### Đã hoàn thành (mỗi patch 1 commit, không push)

| Patch | Commit / build | File source đã sửa | Test |
|---|---|---|---|
| P0-1 BUG-01 | `032031f` / `958aa79a1368` | `04-engine.mjs`: `try{` sau `ST.busy=true` | `RC-08-STATIC` inverted, `T-10`; harness 29/29 |
| P0-2 BUG-02 | `daa79d2` / `ec3d5de3f550` | `08-range-evidence.mjs`: validate goal trước flag | `TH300-STATIC`; `T-08` legacy; harness 30/30 |
| P0-3 BUG-03 | `8251d69` / `df16f5a5e42d` | `43-context-brain.mjs`: `old.stopAutoPve()` trước init | `LIFE-STATIC-1` inverted, `T-12`; harness 31/31 |
| P1-4 BUG-04 | `858c686` / `bbc9190a85a0` | `31-map-task-radar.mjs`: gate `R.key` theo executor | `RC-04-STATIC` inverted, `T-13`; harness 32/32 |
| P1-5 init guard | `5ab2d18` / `51b9ebda73b0` | `11-auto-tianquan.mjs`, `17-linh-lung-th.mjs`: `old.stop()` trước init | `LIFE-STATIC-6`, `T-14`; harness 34/34 |
| P2-10 dead withdraw | commit cùng turn (xem `git log -1`) / `6f18ccb9b508` | `09-range-keeper310.mjs`: xoá helper + 10 call sites | `DEAD-WITHDRAW-STATIC`; harness 35/35 |

Build cuối: `6f18ccb9b508`. `node --check` sạch cho 6 file source. Không có gameplay/skill/API/priority/cooldown/target/movement policy nào bị đổi. Không mở game/browser/live.

### Test đã chạy

- `node tests/forensic/kvpv-forensic-tests.mjs` → **35/35 PASS**, exit 0.
- `npm run build` sau mỗi patch → syntax OK.
- `node --check` cho từng file source đã sửa → OK.
- `git diff --stat` sau mỗi build → chỉ file source đó + harness + 3 artifact build (`KVPV_V1_FULL.js`, `KVPV_V1_ESM.js`, `MANIFEST.json`) + docs tương ứng.

### File đã sửa

Production source: `esm/modules/04-engine.mjs`, `08-range-evidence.mjs`, `43-context-brain.mjs`, `31-map-task-radar.mjs`, `11-auto-tianquan.mjs`, `17-linh-lung-th.mjs`, `09-range-keeper310.mjs`.
Generated: `KVPV_V1_FULL.js`, `KVPV_V1_ESM.js`, `MANIFEST.json`.
Test: `tests/forensic/kvpv-forensic-tests.mjs`.
Docs đã cập nhật theo từng patch: `CHANGELOG`, `BUG_REGISTRY`, `TEST_REGISTRY`, `TASK_QUEUE`, `CURRENT_STATE`, `DECISION_LOG`, `HANDOFF`.

### Lỗi/rủi ro còn tồn tại

- P0/P1 đã xử lý xong ở mức source; runtime occurrence vẫn UNKNOWN (không có trace game-frame).
- P1-6 movement early-release (`08:3811/3915/3935`) vẫn **BLOCKED**, cần trace move-complete/arrival.
- P2-8/P2-9 dispatcher (`02-scene.mjs`) chưa sửa: đổi arbitration là thay đổi hành vi điều khiển, nằm ngoài ranh giới tự quyết.
- P2-10 đã xử lý (xoá withdraw chết); P2-11/P2-12/P3-13 chưa sửa: thiếu bằng chứng runtime hoặc rủi ro vượt minimal fix.
- Phát hiện mới: một số file archive `.md` xuất hiện untracked/ignored trong `AI_CONTEXT/` do tiến trình ngoài (`git status` hiện 28 dòng `??`); không đụng vào, không stage, không xoá. `FILE_INDEX.md` vẫn mô tả 14 doc thuộc hệ thống memory.

### Bước tiếp theo chính xác

Dừng ở đây. Không bắt đầu P2/P3 khi chưa có phê duyệt/trace. Nếu được phép tiếp tục, ưu tiên:
1. Cấp trace move-complete cho P1-6, hoặc
2. Phê duyệt riêng P2-8/P2-9 dispatcher arbitration, hoặc
3. Cấp evidence runtime cho BUG-09/10 rồi mới P3.

Mọi patch tiếp theo vẫn: reproduce → baseline → minimal patch → harness → build → 6 docs → 1 commit, không push.

---

## 14. Autonomous resume — 2026-11-30 (sau yêu cầu "resume unfinished tasks")

User yêu cầu đọc HANDOFF, tiếp tục TASK_QUEUE, tự phân tích/sửa/kiểm thử và cập nhật toàn bộ AI_CONTEXT sau mỗi thay đổi. Đây là phê duyệt để tiếp tục các ID còn lại; vẫn giữ nguyên ngưỡng bằng chứng của từng task.

### Đã hoàn thành trong checkpoint này

| Patch | Commit / build | File source | Test |
|---|---|---|---|
| P2-8 BUG-05 (stale `firstSeen`) | `8ebc26f` / `c2d471eac11e` | `esm/modules/02-scene.mjs:110/125`: `select(lane,at)` trước `previous` trong `claim`/`forceClaim` | `D-02` inverted, `DISPATCH-PRUNE-STATIC`; harness 36/36; `node --check`; `npm run build` |
| P2-9 BUG-05 (failed-claim candidate) | `c33527f` / `c00bc6266d16` | `02-scene.mjs:112/127`: capture `won`, xoá candidate mới thua, giữ settle-wait | `D-05` inverted, `DISPATCH-CLAIM-CLEANUP-STATIC`; harness 37/37; `node --check`; `npm run build` |
| P2-11 BUG-06 (`81` lease) | `cb7e08a` / `b6dcf04a47a7` | `81-tranh-ba-tu-phuong-pvp.mjs:164/188/212`: withdraw claim-fail + transform cast + normal cast | `P2-11-STATIC`, `D-01/D-05` control; harness 38/38; `node --check`; `npm run build` |
| P2-12 BUG-10 (re-arm) | `48a0731` / `d2c7d98b934e` | `84-basic310-universal.mjs:92`, `71-kiem-khieu-basic.mjs:210`: tách guard null timer / pollMs | `REARM-STATIC`; harness 39/39; `node --check` 2 file; `npm run build` |
| P3-13 BUG-09 (hook dedupe) | `4336f2a` / `e5ee67a17322` | `16:50`, `17:60`, `25:133-135`: identity guard trước `hooks.push` | `HOOK-DEDUPE-STATIC`, `T-06` control; harness 40/40; `node --check` 3 file; `npm run build` |
| P1-6 BUG-07 (movement lane) | commit trong turn này / `d91538504d1a` | Runtime trace mở lại task; guard `mover.running()` tại `08:3785`/`:3907` | Trace 12 conflict/56 moveTo (4 `08-centre-tap`); `P1-6-RUNTIME-GUARD-STATIC`; harness 44/44 |
| BUG-11/12 evidence | harness-only commit trong turn này / build không đổi `e5ee67a17322` | Không sửa production; `ACK-SCOPE-STATIC` + `SCHEDULER-SYNC-STATIC` | ACK owner-scoped/done guard/2 code; scheduler callback hiện sync; harness 43/43 |

### Chưa làm / vẫn chặn

- P1-6: **FIXED** sau runtime trace — 4 moveTo `08-centre-tap` có `mover.running()===true`; guard đã áp tại `08:3785`/`:3907`. 8 conflict còn lại là native path.
- BUG-11 POSSIBLE / BUG-12 INERT: đã có evidence nguồn trong harness; giữ nguyên production cho đến khi có trace ACK lạ hoặc callback async thật.
- P0-P3 theo `TASK_QUEUE.md` đã xử lý hết phần có thể sửa ở mức source hoặc ghi REJECTED có bằng chứng; mỗi ID 1 commit riêng.
- Runtime occurrence của mọi fix vẫn UNKNOWN; harness chỉ chứng minh cơ chế/source.

### Nếu bị ngắt giữa chừng

Checkpoint = P2-8 + P2-9 + P2-11 + P2-12 + P3-13 + P1-6 runtime fix, cộng BUG-11/12 evidence-only (build cuối `d91538504d1a`, harness 44/44). Trace tại `.kvpv-live/diagnostics/runtime-trace-20261130-0943.json`. Mọi fix tiếp theo vẫn reproduce → baseline → minimal patch → harness → build → docs → 1 commit, không push.

---

## 15. Chế độ thu thập runtime trace — 2026-11-30 09:24 GMT+7

User đã yêu cầu chuyển sang chế độ thu thập trace. Edge hiện chạy extension nhưng **không có cổng remote-debugging**, nên không gắn CDP trực tiếp được. Dùng Console của chính tab game; không sửa source, không rebuild.

### 15.1 Quy tắc trace

- Chỉ bật trong phiên đang reproduced; mặc định OFF.
- Ring buffer cố định **256** bản ghi, mỗi bản ghi có `seq` tăng dần để xếp thứ tự khi `ts` trùng ms.
- Chỉ ghi transition: `moveTo`, ACK event `5081`/`6365`, mẫu trạng thái **1 Hz**, error/unhandledrejection. Không log mọi tick 50ms/1s, không log payload game, không gửi mạng, không localStorage.
- `stop()` khôi phục `moveTo`, `notify.on/off`, timer và listener; không để instrumentation vĩnh viễn.

### 15.2 Snippet dán vào Console tab game

```js
(() => {
  const W = window;
  if (W.__KVPV_TRACE && typeof W.__KVPV_TRACE.stop === 'function') W.__KVPV_TRACE.stop();
  const rows = []; const MAX = 256; let seq = 0;
  const actor = String(W.__KVPV_OWN_ACTOR_ID ?? W._Ba?._rJ?._O$?.ins?.actorId ?? '');
  const combat = W.KVPV?.core?.scene?.combat;
  const role = W._C?._Ba?.instance?.getRole?.(Number(actor));
  const moverKey = W._d?._Yct?._zet;
  const mover = moverKey ? role?.getComponent?.(moverKey) : null;
  const notify = W._Sa?.notify;
  if (!combat || !mover || typeof mover.moveTo !== 'function')
    throw Error('Chưa sẵn: actor=' + actor + ' role=' + !!role + ' key=' + !!moverKey + ' mover=' + !!mover);

  const rec = (module, action, result, extra = {}) => {
    rows.push({ ts: Date.now(), seq: ++seq, module, action, result, ...extra });
    if (rows.length > MAX) rows.shift();
  };

  const hadOwn = Object.prototype.hasOwnProperty.call(mover, 'moveTo');
  const ownDesc = Object.getOwnPropertyDescriptor(mover, 'moveTo');
  const nativeMoveTo = mover.moveTo;
  Object.defineProperty(mover, 'moveTo', {
    configurable: true, writable: true, enumerable: !!ownDesc?.enumerable,
    value: function (...args) {
      const running = typeof mover.running === 'function' ? mover.running() : null;
      let lane = null;
      try { lane = combat.status()?.lanes?.movement?.owner ?? null; } catch (_) {}
      rec('move', 'moveTo', running === true ? 'conflict_candidate' : 'ok',
        { running, lane, args: args.map(n => Number(n)).filter(Number.isFinite) });
      return nativeMoveTo.apply(this, args);
    }
  });

  const map = new WeakMap();
  const origOn = notify?.on, origOff = notify?.off;
  if (notify && typeof origOn === 'function' && typeof origOff === 'function') {
    notify.on = function (event, owner, cb) {
      if ((event === 5081 || event === 6365) && typeof cb === 'function') {
        const wrapped = function (payload) {
          rec('ack', 'notify', 'ack', { event, payload: JSON.stringify(payload ?? null).slice(0, 240) });
          return cb.call(this, payload);
        };
        map.set(cb, wrapped);
        return origOn.call(this, event, owner, wrapped);
      }
      return origOn.apply(this, arguments);
    };
    notify.off = function (event, owner, cb) {
      return origOff.call(this, event, owner, map.get(cb) || cb);
    };
  }

  const onError = e => rec('global', 'error', String(e?.message || 'error'));
  const onReject = e => rec('global', 'unhandledrejection', String(e?.reason?.message || e?.reason || 'rejection'));
  W.addEventListener('error', onError);
  W.addEventListener('unhandledrejection', onReject);

  const timer = W.setInterval(() => {
    try {
      const status = combat.status();
      const sched = W.KVPV_UNIFIED29?.status?.(false);
      rec('sample', 'state', 'ok', {
        lane: status?.lanes?.movement?.owner ?? null,
        context: status?.context ?? null,
        running: typeof mover.running === 'function' ? mover.running() : null,
        th: W.KVPV_TH300_RUNNING === true,
        mode: W.KVPV_MODE?.status?.(false)?.mode ?? null,
        sched: sched ? { fired: sched.fired, slow: sched.slow, errors: sched.errors } : null
      });
    } catch (e) { rec('sample', 'error', String(e?.message || e)); }
  }, 1000);

  const autoCopy = W.setTimeout(() => {
    try { copy(W.__KVPV_TRACE.export()); console.info('[KVPV TRACE] auto-copied after 180s'); }
    catch (_) { console.info('[KVPV TRACE] auto-copy blocked; chạy copy(__KVPV_TRACE.export())'); }
  }, 180000);

  W.__KVPV_TRACE = {
    rows,
    status: () => ({ enabled: true, seq, rows: rows.length, autoCopyInMs: 180000 }),
    export: () => JSON.stringify(rows, null, 2),
    stop() {
      W.clearInterval(timer);
      W.clearTimeout(autoCopy);
      W.removeEventListener('error', onError);
      W.removeEventListener('unhandledrejection', onReject);
      try {
        if (hadOwn) Object.defineProperty(mover, 'moveTo', ownDesc);
        else delete mover.moveTo;
      } catch (_) {}
      try { if (notify && origOn) notify.on = origOn; } catch (_) {}
      try { if (notify && origOff) notify.off = origOff; } catch (_) {}
      W.__KVPV_TRACE = { enabled: false, status: () => ({ enabled: false, rows: rows.length }), export: () => '' };
    }
  };
  console.info('[KVPV TRACE] ON — tự copy sau 180s; reproduce ngay. Dừng bằng __KVPV_TRACE.stop()');
})();
```

### 15.3 Thứ tự thu thập

1. Vào đúng tab game đã load nhân vật và extension KVPV; mở Console (F12).
2. Dán snippet; nếu có lỗi "Chưa sẵn", reload game rồi thử lại (không cài lại extension).
3. Reproduce hiện tượng cần trace (ví dụ: đứng sai vòng 310, `combat_dispatch_wait`, hoặc cast lạ). Snippet tự `copy(...)` sau 180 giây; agent tự đọc clipboard, không cần dán lại vào chat.
4. Nếu auto-copy bị chặn, Console gõ `copy(__KVPV_TRACE.export())`.
5. Sau khi agent phân tích xong, gõ `__KVPV_TRACE.stop()` để khôi phục runtime.

### 15.4 Cách đọc trace

- **P1-6**: tìm `moveTo` có `result:"conflict_candidate"` (`mover.running()===true`). Nếu có kèm `lane` thuộc sender khác → movement guard bị vượt, mở lại task.
- **BUG-11**: so sánh `ack` event `5081`/`6365` với thời điểm `sendAndWait` đang chờ; payload lạ cùng code là bằng chứng cần correlate.
- **BUG-12**: mẫu `sched.slow`/`sched.errors` tăng dần kèm callback async (nếu xuất hiện) mới mở lại BUG-12.
- **Context invalidation**: lọc `context` thay đổi giữa hai `seq` liên tiếp; kiểm tra có `lane`/`th` cũ sống sau context change không.

### 15.5 Kết quả phiên trace 2026-11-30 09:43

- Artifact: `.kvpv-live/diagnostics/runtime-trace-20261130-0943.json` (235 records, `seq 1-235`, 257.1s).
- 56 `moveTo`, **12 `conflict_candidate`**; phân bổ: 4 `08-centre-tap`, 4 `09-combat-engine`, 4 `lane:null`. 4 của `08-centre-tap` là bằng chứng P1-6 bị vượt → đã patch guard.
- 8 conflict còn lại có args thập phân và lane `null`/`09-combat-engine` → native client path, không phải extension moveTo.
- Context đảo `THIEN_QUAN↔OUTSIDE` **9 lần/257s**, `th:true` gần như liên tục → xác nhận context invalidation nhưng flag TH300 không rollback; đây là phát hiện phụ, chưa patch trong patch này.
- ACK: 3 sự kiện, đều `6365`, payload lệch `+8780ms/+8952ms/-9812ms` so với `ts` ghi nhận; không có `5081`, không có timestamp `sendAndWait` → BUG-11 vẫn POSSIBLE.
- Scheduler: `sched` luôn `{}` → telemetry `KVPV_UNIFIED29.status(false)` không trả `fired/slow/errors`; BUG-12 vẫn INERT, không có bằng chứng callback async.

### 15.6 Auto trace bridge qua CDP (ĐANG DÙNG)

- Edge được mở lại từ junction `C:\Users\admin\.kvpv-edge-link` → profile gốc, cổng **9222**, giữ extension và session của cả 2 profile.
- Script `scripts/cdp-trace-collect.cjs` (commit `baacd3d`, `8c61d42`): đọc `/json/list`, chọn đúng execution context chứa `__KVPV_OWN_ACTOR_ID` + `KVPV.core.scene.combat` trong iframe game, inject collector, chờ `KVPV_TRACE_WAIT_MS` (mặc định 90s), tự export và lưu `.kvpv-live/diagnostics/cdp-trace-<actor>-<ts>.json`, rồi `stop()` wrapper.
- Chạy: `KVPV_TRACE_WAIT_MS=60000 node scripts/cdp-trace-collect.cjs`. Không cần F12, clipboard hay thao tác tay.
- Thử nghiệm beacon `sendBeacon(http://127.0.0.1:8766)` (artifact-watch) đã thất bại do HTTPS→localhost; đã revert instrumentation tạm (`e7ab021`), build sạch `d91538504d1a`. CDP là cơ chế tự động chính thức.

### 15.7 Kết quả CDP 2 acc 2026-11-30 10:10

- Actor `10228867268941`: 37 records/60s, 1 moveTo, **0 conflict**, 0 context transition; ACK `6365` **3 lần cùng `ts=1796008190552`, cùng payload `1796008198554`**.
- Actor `10228867268946`: 31 records/59s, 1 moveTo, **0 conflict**, 0 context transition, 0 ACK.
- Cả 2 có cửa sổ `th:false` ~8-10s khi context `OUTSIDE`, `mode:BOSS_TH300_SCAN` — khác với trace cũ `th:true` kéo dài; không còn dấu hiệu P1-6 sau fix `d91538504d1a`.
- `sched` vẫn `{}` ở cả 2 acc → BUG-12 vẫn INERT.
- 3 bản ghi ACK `6365` cùng `ts/payload` ở acc `941` **không đủ để kết luận duplicate native ACK**: collector chỉ wrap callback đã đăng ký, nên đó có thể là fan-out tới 3 `sendAndWait` waiter cùng chờ một event. `done` guard vẫn ngăn double-resolve. Cần instrument notify emit/listener count để phân biệt.

### 15.8 Monitor 180s và fix positioning loop

- CDP 180s: acc `941` ghi **112/168 `moveTo` conflict**, toàn bộ về cùng waypoint `[11506,-1288]`, context `THIEN_QUAN:2993`, lane `09-combat-engine` hoặc `null`. Acc `946` có 5 context transition (2101→2997→7401→7201→2996→THIEN_QUAN), 0 moveTo conflict.
- Collector bổ sung caller stack (commit `cec3fde`) xác định conflict tới từ `tick2` positioning của `08-range-evidence` (stack `setDistance/setInterleaved` và `start/syncTianQuanBoss`), không phải native chase.
- Guard cũ tại `08:3589` chỉ chặn khi còn `ST.moveGoal` và waypoint cách <15; thực tế condition không khớp nên lặp `moveTo` ~1.3s. Đã đổi thành `running && Date.now()-ST.lastMove<4500` (commit `bfef122`, build `a6788a7af56c`, harness 44/44).
- Verify 60s sau build `a6788a7af56c`: conflicts vẫn 79–79. Thêm stop-stack (commit `776269d`) cho thấy **228/231 stop calls là native `_r.update` trong blob game**, chỉ 3–4 từ `tick2`; native `stop()` tự phát `moveTo`. Vậy conflict positioning là native path, không phải extension.
- Đã revert guard positioning về điều kiện cũ, rebuild `d91538504d1a` (commit `92b3de5`), harness 44/44. Giữ guard centre-tap `:3907`; bỏ guard radial `:3785` vì nó chặn cả radial recovery/cast. Không chặn native moveTo vì sẽ phá game.

### 15.9 Kẹt Thiên Quan — chẩn đoán và fix

- Snapshot CDP: acc `941` `d=304`, goal `310`, `TQ_CAST_BAND=5` → lệch đúng 1 đơn vị so với band casting; waypoint `x=11506` không tới được (actor đứng `11512`), `native running=true` liên tục. Acc `946` `d≈316`, cũng ngoài band.
- Fix 1 (`84a9586`): positioning guard chỉ áp dụng khi đã `Math.abs(d-goal)<=CFG.tolerance`.
- Fix 2 (`58b97ed`): bỏ guard `native_move_in_flight` trong `recoverFarRing`; `farRecoveries` tăng lại (14/4) nhưng vẫn chưa cast.
- Fix 3 (`b9aadb3`): `TQ_CAST_BAND 5→8`, vẫn nằm trong band 300..310.
- Verify build `75450bebe143`: acc `941` `reason=casting_native_skill`, `fastCasts 39→417→676`; acc `946` `reason=casting_native_skill`, `fastCasts 4→360→712`. HP boss giảm trong 5s: `941` mất `41.27B`, `946` mất `208.7B`. Đánh thật, không chỉ spam.

### 15.10 Linh Lung tháp — cùng nhóm lỗi (đã verify ở 15.12)

- Watch CDP xác nhận: Linh Lung có target nhưng `validTarget=true`, `validRange=false`, `d≈315.57` rồi `351.27`, goal `310/305`, `fastCasts` đứng im, không tiến dù `ring_recovery_to_goal`.
- Nguyên nhân: `clientRangeLimit=310` đúng bằng goal 310 → sai số/collision làm native `isValidRange()` từ chối; waypoint radial không thoát được.
- Đã áp (chưa có cửa sổ target ổn định để verify dứt khoát): waypoint lệch góc ngay từ lần đầu cho `LINH_LUNG/PHU_VAN` (`1c10e04`, `3551ea6`), goal tháp `310→305` để có margin (`b09ccf3`). Build `eb7f9ae50cd1`, harness 44/44.
- Tab Edge chạy nền có `document.hidden=true`; đã bật `Page.bringToFront` + `Emulation.setFocusEmulationEnabled` qua CDP cho cả 2 tab. Watcher sau focus chưa bắt được cửa sổ Linh Lung có target → trạng thái **PENDING VERIFY**, không báo đã xong.
- Artifact: `.kvpv-live/diagnostics/linh-lung-watch{,2,3,4}.json`. Đã có kết quả verify cuối ở mục 15.12; không cần monitor tiếp.

### 15.11 Stale build sync — đã xử lý

- Tab game vẫn giữ `d27eadc02a44` dù manifest đã `eb7f9ae50cd1`; `touch` không đủ vì `live/verified.cjs` hash nội dung. Extension service worker báo `nativeState="Đang build bản đồng bộ…"` với 2 process `verify.cjs` treo và `.kvpv-live/verify.lock` stale.
- Đã dọn process `verify.cjs`/`build.cjs`/`host.cjs` + xoá `verify.lock`, native host reconnect; extension báo `Đã kiểm thử · FULL ea7db0c4b248` và cả 2 tab nhận build mới.
- Build hiện tại `ea7db0c4b248` (marker comment đồng bộ, không đổi hành vi); harness 44/44. Script watcher tái dùng: `scripts/cdp-watch-linh-lung.cjs`, output `.kvpv-live/diagnostics/linh-lung-watch-auto.json`.
- Nếu tab giữ build cũ: kiểm tra service worker `nativeState`, dọn `verify.lock` + process verify/host, không restart Edge (mất session).

### 15.12 Linh Lung — FIXED & VERIFIED

- Root cause cuối: `09-modes:205` dùng `goalFor()` không scope → vẫn kỳ vọng 310, trong khi TH300 đặt goal 305 cho tháp; guard standstill từ chối mọi waypoint 305 nên actor kẹt `d=351.27`.
- Fix: `00-far-scope.goalFor(kind)` trả 305 cho `LINH_LUNG/PHU_VAN`, `09-modes` gọi `goalFor?.(scope?.kind)` (`4125e9f`, `138484e`). Build `903dd302ce5d`, harness **45/45** (`TOWER-GOAL-STATIC`).
- Verify watcher 5 phút: 2 acc chuyển `d 351.27→304`, `validRange=false→true`, `fastCasts` tăng liên tục (`941: 0→2938`, `946: 1311→4697`); occasional `hitrun_OFF`/`combat_dispatch_wait` không còn làm kẹt vĩnh viễn.
- HP boss giảm trong 5s: `941` mất `38.1B`, `946` mất `142.98B`. Linh Lung đánh thật, đóng task.

---

## 16. Lò luyện đơn Tiên Phủ — BUG-13, build `55705b6362d7`

- Triệu chứng CDP: acc `946` red 78 active, lò rảnh (`status=0`), energy `18798`, `common=true`, `curSceSwitchState=3`, `owner=null`, nhưng `isInMission=true` → `svipContext()` trả false, không bao giờ gọi `makeItem`.
- Fix tối thiểu: mở rộng hàm hiện có `svipContext(allowCommonMission)`; riêng `runXianfu(78)` truyền `true`. Điều kiện nới chỉ áp khi đã ở common scene, switch state 3 và không có combat owner; các handler Tiên Phủ khác giữ nguyên.
- Validate: `node --check`, `npm run build`, Android rebuild, harness **45/45**. Build ID `55705b6362d7`.
- Live verify: **chưa xong**. Sau khi reload 2 tab để nhận bundle, cả 2 vẫn ở màn hình "Game đang khởi động"; một extension worker chưa reconnect native. Không tuyên bố đã chạy thực tế. Nếu cần tiếp tục: đợi game load, xác nhận `String(KVPV_RED_DOT_MODULE.sync)` chứa `redId===78`, rồi so sánh `furnace.energy/status` trước/sau 10 giây.

---

## 17. Bộ skill TH300 — BUG-14, build `9e2c0dd69847`

- Root cause: `fastCast()` đặt `KVPV_SKILL_SWEEP_CAST=true`; hookcombat trả sớm tại `08-range-evidence.mjs:3077-3078`, không chạy khối `ST.casts.push()` ở `:3131`. `onHit()` tại `:2780-2788` vì thế reject `no_matching_pending_cast`.
- Hệ quả: `stats().hits`, `proofs`, `tuyetHocCalibration` và adaptive pacing luôn 0 dù boss vẫn mất HP. Thứ tự skill mặc định đã damage-descending `1008→1001`, nên chỉ cần khôi phục confirmation để auto-lock/adaptive hoạt động.
- Fix tối thiểu: ghi pending record ngay trong nhánh sweep (`expire`, `stats().attempts++`, `ambiguousTH`, `ST.casts.push`, `metrics.cast`); không đổi cooldown/range/target/RPC/thứ tự.
- Build `9e2c0dd69847`, harness **45/45**, rebuild FULL/ESM/MANIFEST/Edge/Android. Dọn verify.lock/2 verify.cjs treo trước khi sync.
- Live verify **chưa xong**: sau reload để nhận build, 2 tab dừng ở màn "Chọn SV". Khi vào lại game, kiểm tra `KVPV_TH300.status(false)`: `castAttempts`, `confirmedCastHitPairs`, `tuyetHocCalibration.rows[].hits` phải tăng; `adaptivePacing.acceptedSamples` không còn 0.
- Bản kế `9a26d3c11a73`: bật `KVPV_TQ_SINGLE_STRONGEST_TH=true` (`11:29`) và hạ `minHitsPerSkill=2` (`08:884`) để calibration lock skill có damage trung bình cao nhất sau 2 hit verified. Khi tab load xong, kỳ vọng `tuyetHocCalibration.best` có ID, `locked=true`, `operation=STRICT`. Nếu boss/wave đổi thì reset về SCAN là thiết kế.

---

## 18. `37-reborn-goals.js` pending — BUG-15, build `a03a506de639`

- Triệu chứng: cả 2 acc báo `desktopControl.reason='waiting_module_api'`, `pendingModules=['37-reborn-goals.js']`.
- Nguyên nhân: `W.KVPV_REBORN_GOALS` chỉ có `status()`; `72-desktop-control.mjs:280/290` yêu cầu API có `stop()`.
- Fix: thêm `start()` có guard `timer!==null`, public `start/stop/sync/inspect/levelGoal/status`, dùng `start()` để arm timer thay vì gán trực tiếp. Không đổi `allowKNB:false` hay logic nhiệm vụ.
- Build `a03a506de639`, harness **45/45**, rebuild FULL/ESM/MANIFEST/Edge/Android.
- Live verify chưa xong. Khi tab load xong: `pendingModules` không còn `37-reborn-goals.js`, `Object.keys(KVPV_REBORN_GOALS)` có `start/stop`. Lỗi `TypeError ... length` của red-dot handler 37 ("Yêu Vương") là vấn đề riêng, chưa sửa.

---

## 19. BUG-16 — Fast-cast sweep chưa dùng skill đã lock, build `6020668d8fdb`

- Auto-lock ở D-31 (`ST.mode='STRICT'`, `thCalibration.skillId`) chỉ ảnh hưởng hook `selectSkill()`/`allowed()` tại `08:2325`. Sender chính ở far ring là `fastCast()` (`08:2694`), gọi `W.KVPV_MAP_SKILL_SWEEP()` → `mapSkillSweep()` (`08:2084`) vốn xoay `thIds` theo catalog, nên skill được tính là mạnh nhất vẫn chỉ chiếm một lượt trong 8.
- Fix tối thiểu trong cùng hàm: khi `ST.mode==='STRICT' && thCalibration.autoLocked && skillId>0 && tianQuanThMode()`, đặt `lockedTh`, đưa skill đó lên đầu `sweepIds`, và mỗi lần sweep bắt đầu từ phần tử 0. Các skill native-ready còn lại vẫn là fallback, nên cooldown không tạo lượt cast trống; `pace.cursor` chỉ bị giữ ở 0 trong trạng thái lock.
- Không đổi cooldown/range/target/RPC/thứ tự catalog, không thêm module/helper/config. `node --check` OK; `npm run build` → `6020668d8fdb`; Android rebuild; MANIFEST hash khớp FULL/ESM; bundle chứa `lockedTh`.
- **Live verify build `6020668d8fdb` (CDP, actor `10228867268946`)**: 15.3s có `fastCasts 331→554`, `castAttempts 332→558`, nhưng `confirmed 1→2`, `tuyetHocCalibration.locked=false`, `best=null`, `complete=false`, `unconfirmed` mỗi skill chỉ 0-1, HP boss reset 3 lần. Nguyên nhân BUG-17: boss đổi wave nhanh hơn TTL unconfirmed 3500ms và ngưỡng 2 hit/skill, nên nhánh lock không bao giờ chạy.
- Bản kế `6c7ea99a0efa`: đổi `lockedTh` thành `preferredTh`; khi chưa lock, quét `stats(occ,id)` trên `thIds` để chọn skill có mean damage confirmed cao nhất (`hits>=1`) làm first choice. Vẫn fallback native-ready, không sửa ngưỡng `verified`/proof, không giảm DPS do idle. Rollback: bỏ `preferredTh`, trả `sweepIds=thIds` và `start=pace.cursor`.
- Khi đo lại: không so sánh HP qua lần đổi boss; so phân bổ `cosmic.lastNativeSkill` trong cùng cửa sổ và HP loss trên cùng một target. Build mới đang được native host inject.
- **Live final `6c7ea99a0efa`**: CDP xác nhận tab chạy đúng build. Trong cửa sổ một boss liên tục: HP `376.32B→48.35B` trong 7.5s (~43.7B/s), `fastCasts 1884→2052`, `castAttempts 1900→2069`, `confirmed 5`. Skill `1006` có mean `62.68B` là observed-best và được thử trước (`attempts 1→2`), nhưng native cooldown khiến các skill khác vẫn nhận fallback; calibration vẫn `locked=false` (BUG-17 chưa sửa gốc). Không có so sánh A/B cùng target nên không khẳng định tăng DPS tuyệt đối.



---

## 20. Mở acc phụ trên Edge CDP 9222 — 2026-11-30 16:45 GMT+7

- Profile mapping **CONFIRMED** qua `Preferences` + History: `Default` = actor `10228867268946`, gg_id `3495fd15a0a1f981`; `Profile 3` (tên "Hồ sơ 1") = actor `10228867268941`, gg_id `3495fdcf53b37981`; `Profile 4` là hồ sơ khác, không dùng cho 2 acc hiện tại.
- Lệnh mở tab acc phụ (Edge đã chạy với `--remote-debugging-port=9222`):
  `Start-Process 'C:/Program Files (x86)\Microsoft\Edge\Application\msedge.exe' -ArgumentList '--user-data-dir=C:/Users/admin/.kvpv-edge-link','--profile-directory="Profile 3"','--remote-debugging-port=9222','https://play.choingay.vn/1046?platform=pc&gg_id=3495fdcf53b37981&mode=google'`
- Tab mới **không tự attach**: extension chỉ restore `desiredTabs` cũ. Cách tự động: trong service worker KVPV tương ứng (CDP `/json/list`, `type==='service_worker'`, id `oijpfibnbgjiegokmkncaeaoablehnbp`), dùng `chrome.tabs.query({})` để tìm tab có `gg_id=3495fdcf`, rồi gọi trực tiếp `attach(tabId)` — hàm `attach` là global của `background.js`. Đã chạy thành công: `LOADED 6c7ea99a0efa actor 10228867268941`.
- Trạng thái cuối: cả 2 tab có `__KVPV_OWN_ACTOR_ID` `...946` và `...941`, cùng build `6c7ea99a0efa`, `KVPV.core.scene.combat` sẵn. Không đổi source/build.

---

## 21. BUG-17 — Calibration TH300 qua đổi wave, builds `9d96c61d5e05` / `0110695d0fc8`

- Vấn đề: `tuyetHocCalibration()` đọc `stats(occ,id)`; mỗi boss wave đổi `occ` làm stats/proofs về 0, trong khi boss đổi mỗi vài giây. Kết quả live trước fix: hàng trăm cast nhưng `hits<=1/skill`, `unconfirmed 0-1`, `complete=false`, `best=null`, auto-lock vô hiệu.
- Fix: `thCalibrationWave` (map theo `scene()`, TTL 10 phút, tối đa 16 id) cập nhật tại `expire()`, `onHit()` (cả nhánh ambiguous: chỉ damage/hits, không proof) và 2 điểm ghi sweep attempt. `tuyetHocCalibration()` đọc aggregate; `verified()`/`supportedDistance()`/`stats()` per-occ giữ nguyên cho mọi gate khác. Lock không reset khi đổi occ cùng map, chỉ reset khi đổi map. `preferredTh` observed-best cũng đọc aggregate.
- Ngưỡng không đổi: `minHitsPerSkill=2`, `maxUnconfirmedPerSkill=3`, `minCastConfirmations=2`. Không đổi cooldown/range/target/RPC/profile; không thêm module/helper ngoài hàm trong cùng file.
- Validate: `node --check`, `npm run build`, `node build-android.cjs`, MANIFEST hash khớp FULL/ESM. Live build `9d96…`: `attempts/unconfirmed` cộng dồn rõ ràng qua wave (acc `946`: `1005 0/2→0/3`, `1003 0/2`, `1008 0/1→0/3` …). Build `011…` đã nạp cả 2 acc nhưng cả hai chuyển `outside_tianquan_native_combat` nên chưa quan sát được `complete/locked`.
- Bước tiếp theo: khi game vào lại TQ ổn định, snapshot `KVPV_TH300.status(false).tuyetHocCalibration`; kỳ vọng `complete=true`, `best`/`selectedSkillId` có ID và `locked=true`. Nếu vẫn không lock dù aggregate đủ ngưỡng, mới xét hạ ngưỡng riêng — chưa làm lúc này.
- Rollback: revert `cee41a5` + `5b91daa`; trả `tuyetHocCalibration()` về `stats()/verified()/supportedDistance()`, bỏ lock persistence và đưa `preferredTh` về `stats(occ,id)`.

---

## 22. BUG-18 — Thiên Quan áp sát, build `44a4ea995cd7`

- Live trước fix: acc `946` trong `THIEN_QUAN`, `goal=310`, `d=303.58`, `clientRange=320`, `reason=casting_native_skill`, `positioning=false`. Vì `TQ_CAST_BAND=8`, mọi `d` từ 302 đến 318 đều được coi là `castBand`, nhánh `standing_still` dừng path và cast — không có bước đẩy ra ngoài.
- Fix tối thiểu trong `tqStandStill()`: nếu `goal-d>4`, `mover.running()!==true` và đã >=1500ms từ lần move trước, claim movement lane, `moveTo` một waypoint radial ra đúng `goal`, ghi `ST.lastReason='radial_outward_nudge'`, rồi vẫn gọi `fastCast()` trong cùng lượt. Không thu hẹp cast band (từng gây kẹt `d=304`), không đổi goal/profile/cooldown/RPC/target.
- `node --check` OK; `npm run build` → `44a4ea995cd7`; Android rebuild; MANIFEST hash khớp FULL/ESM. Commit `c03e464`.
- Live verify **chưa xong**: build đã nạp cả 2 acc nhưng game chuyển sang `LINH_LUNG` / `EXPEDITION`. Khi vào lại TQ, kiểm tra `KVPV_TH300.status(false).currentDistance` không đứng dưới ~306 quá một chu kỳ nudge, `fastCasts` vẫn tăng và không có `mover.running()===true` conflict.
- Rollback: bỏ khối `nudge` trong nhánh `castBand`, giữ nguyên `standing_still` + `fastCast()` cũ.

---

## 23. Tăng tần suất cast player + pet, build `d00717f8522f`

- Đổi trong 2 module hiện có, không thêm option/profile/module: `00-skill-pacing.mjs` far ask gap `30→20ms` (sàn disconnect `8ms` giữ nguyên); `50-companion-combat.mjs` budget companion chính `12→18/s`, `castsPerPoll 2→3`, thần thú `4→6/s`. Cập nhật cả runtime `tempo`/`rate` để package status không drift.
- Clone-safe **cố tình giữ** `5/s`, `1 cast/poll`, thần thú `2/s`: ghi chú cũ xác nhận acc phụ từng rớt kết nối khi bắn quá many. Ai muốn nới clone cần quyết định riêng.
- Không đổi cooldown/animation/range/target/RPC/kNB/holy proc. Native cooldown và server vẫn là gate cuối; `rateObserve()` vẫn backoff khi kết quả false.
- `node --check` 2 file OK; `npm run build` → `d00717f8522f`; Android rebuild; MANIFEST hash khớp. Commit `07f0cce`.
- Live CDP: cả 2 tab nhận `farGap=20`; main `rate=18/tempo=3`, clone `rate=5/tempo=1`. Acc `941` trong TQ đạt `fastCasts +225/10.1s = 22.4/s` (trước đó ~15/s), companion `+50/10s = 5/s` đúng cap clone. Acc `946` đang `OUTSIDE` nên `1.2/s` — do không target, không phải budget.
- Rollback: trả far gap 30 và companion 12/2/4; clone giữ nguyên. Nếu thấy disconnect tăng, revert ngay.

---

## 24. Ask gap 20ms toàn map, build `50aa8d92ad75`

- Sau D-36 (chỉ far ring hưởng 20ms), user yêu cầu "cho toàn map": đổi `window.KVPV_ASK_GAP_MS` 50→20 trong `00-skill-pacing.mjs`. `KVPV_FAR_ASK_GAP_MS` vẫn 20; sàn disconnect 8ms và native cooldown/animation/server gate giữ nguyên.
- Companion không đổi: main 18/s + 3 cast/poll, clone-safe 5/s + 1 cast/poll, thần thú 6/2. Không đụng cooldown/range/target/RPC/profile/kNB.
- `node --check` OK; `npm run build` → `50aa8d92ad75`; Android rebuild; MANIFEST hash khớp FULL/ESM. Commit `87e64a3`.
- Live CDP: cả 2 tab `ask=20, far=20`, build mới; acc `941` đang `LINH_LUNG`, acc `946` `OUTSIDE`. Chưa có A/B DPS cùng map, nhưng cấu hình được xác nhận đã nạp.
- Rollback: trả `window.KVPV_ASK_GAP_MS=50`; giữ nguyên các budget companion.

---

## 25. Siết TH policy, build `dac9e0c8a819`

- Sau D-37, profile gate đo được còn lại là `KVPV_TH_POLICY`: acc `941` trong TQ có `skippedTh 127→134`/10s nhưng chỉ `2` TH cast, `basicSince=24` dù streak yêu cầu 4 — nghẽn ở `minGapMs=1500`, không phải ask gap.
- Đổi `00-skill-pacing.mjs` base + tower `1500ms/4 basic → 800ms/3 basic`; cập nhật drift check trong `50-companion-combat.mjs:1043` để package không báo sai. Vẫn basic-first, native cooldown/animation/server là gate cuối; không force cast, không đổi ask gap/companion budget/cooldown/range/target/RPC.
- `node --check` 2 file OK; `npm run build` → `dac9e0c8a819`; Android rebuild; MANIFEST hash khớp. Commit `ce188a3`.
- Live: cả 2 tab `gap=800/streak=3`; acc `941` TQ `skipped +1/10s` (trước +7), `thCasts +2`; acc `946` **đang OUTSIDE** — `thCasts +7` là bộ đếm policy chung, **không** phải cast TH300 trong TQ. Mọi kết luận về Thiên Quan chỉ lấy acc `941`. Chưa có A/B cùng boss nên không khẳng định DPS tăng.
- Rollback: trả `1500/4` trong `00-skill-pacing.mjs` và drift check `50-companion-combat.mjs`.

---

## 26. Độ chính xác khi tung gói skill, build `2833e498cd36`

- User hỏi cách tăng độ chính xác. Đo trước khi sửa: `KVPV_SKILL_CAST_VERIFY.status()` cho `emissionAccuracyPct=100`, `mismatch=0`, `ambiguous=0` ở lớp emission — tức native đã nhận đúng skill ID. Vấn đề là `serverAmbiguous=214` (acc `941`) / `68` (acc `946`): nhiều pending cùng skill+target khớp chung một marker 1012, code cũ đánh dấu ambiguous rồi `return`, vứt toàn bộ damage nên `serverDamageRatePct` chỉ `2.99%/0.6%` và `KVPV_MOVE_ATTACK.recordDamage()` không bao giờ chạy cho các hit đó.
- Fix tối thiểu: trong `onServerDamage()`, vẫn đếm `serverAmbiguous`, nhưng gán hit cho pending cũ nhất (`matches[0]`), đánh dấu các pending còn lại `serverAmbiguous`, thêm `serverAttributedAmbiguous` trong status, và luôn gọi `recordDamage()`. Chỉ đổi telemetry/attribution; không đổi cast, hit, target, marker, cooldown, ask gap hay companion budget.
- `node --check` OK; `npm run build` → `2833e498cd36`; Android rebuild; MANIFEST hash khớp. Commit `b72a314`.
- Live 10s sau nạp: acc `941` `attributed +4 = ambiguous +4`, `serverConfirmed +11`; acc `946` `attributed +14 = ambiguous +14`, `serverConfirmed +16`. Chưa có A/B DPS cùng boss, không khẳng định damage tăng.
- Nếu muốn giảm hẳn số ambiguous thay vì chỉ gán lại, phải bật strict chain hoặc giảm pending trùng — cả hai làm giảm tần suất cast, trái yêu cầu hiện tại. Cần quyết định riêng.
- Rollback: bỏ nhánh attribute, trả `return` khi `matches.length!==1` và bỏ counter mới.

---

## 27. Supersede pending trùng skill/target, build `83f08da5e3f3`

- Tiếp D-39: attribute ambiguous giúp không vứt damage, nhưng vẫn có 4-6 pending cùng basic skill/target trong TTL 1500ms. User bảo "làm đi" để giảm hẳn ambiguous.
- `expectCast()` giờ đánh dấu `canceled/superseded` các token cùng `id` + `targetKey` đã có 1039 emission proof, chưa `serverHandled`, cũ hơn `100ms`. Thêm counter `superseded` vào status. Không đổi TTL, số cast, cooldown, target hay marker.
- Bản đầu `9c9a09e735ba` (`895a968`) có điều kiện `prev.confirmed` loại nhầm token đã chứng minh emission → live `supersededDelta=0`. Bản sửa `83f08da5e3f3` (`2de656f`) đổi thành `!prev.confirmed` loại; live `superseded +25/+291`, `emissionAccuracyPct=100` cả 2 acc. Chưa có cửa sổ server damage đủ lớn để khẳng định ambiguous giảm.
- `node --check`, build + Android, hash MANIFEST khớp. Không push.
- Rủi ro đã chấp nhận: damage của cast cũ có thể gán cho cast mới cùng skill/target — chỉ ảnh hưởng telemetry/damage map, không đổi hit thật. Nếu emission accuracy tụt hoặc damage map sai lệch, revert `2de656f` + `895a968`, giữ D-39.

---

## 28. Companion cap 22/s, build `a7bbb297cea0`

- Sau D-40, ambiguous về 0 và emission vẫn 100%; player gần chạy native-ready. Nút thắt còn lại đo được là companion acc chính: `castRate.laneCounts` chạm `18/18`, reason `safe_rate_wait`, `backoff=0` — không phải cooldown hay target.
- Đổi `50-companion-combat.mjs` SKILL_PACKAGE + runtime: main `maxPerSec/pet/fuwa/ride 18→22`, `castsPerPoll 3→4`, `thanThuMaxPerSec 6→8`. `CLONE_SAFE` vẫn `5/s`, `1 cast/poll`, thần thú `2/s` (bản cũ ghi rõ tăng budget clone gây rớt acc phụ).
- Không đổi ask gap 20ms, TH policy 800/3, cooldown/animation/range/target/RPC/verify.
- `node --check` OK; `npm run build` → `a7bbb297cea0`; Android rebuild; MANIFEST hash khớp. Commit `587cca0`.
- Live 10s: acc chính `220 casts/10s = 21.9/s`, `window=22`, lanes `pet16/fuwa5/ride0/thần thú1`; acc phụ `50/10s = 5/s` đúng clone-safe. Chưa có A/B DPS cùng boss.
- Rollback: trả 18/3/6 trong `50-companion-combat.mjs`. Nếu disconnect tăng, revert ngay.

---

## 29. TH policy 500ms/2 basic, build `ae11bfd22fe3`

- Turn trước bị ngắt giữa chừng: đã đổi `00-skill-pacing.mjs` 800→500/3→2 và `SKILL_PACKAGE.thPolicy.towers` nhưng chưa đổi drift check, chưa build/commit. Resume: sửa `50-companion-combat.mjs:1043` thành `500/2`, syntax-check, build `ae11bfd22fe3`, Android rebuild, hash khớp, commit `56f9c68`.
- Vẫn basic-first; native cooldown/animation/server là gate cuối. Không đổi ask gap 20ms, companion main 22/4, clone 5/1, cooldown/range/target/RPC.
- Live 10s: cả 2 tab `gap=500/streak=2`; acc `941` `fastCasts +300`, `thCasts +13`; acc `946` `fastCasts +349`, `thCasts +14`. `skipTh` vẫn tăng nhưng native readiness là lý do chính. Chưa A/B cùng boss, không khẳng định DPS tăng.
- Rollback: trả `800/3` trong `00-skill-pacing.mjs` và drift check `50-companion-combat.mjs`.

---

## 30. A/B runtime cấu hình cast

- User yêu cầu "bật A/B xem thử có mạnh hơn không". Chạy qua CDP `Runtime.evaluate` trên cùng 2 tab, không rebuild: A = cấu hình hiện tại (`TH 500/2`, ask `20/20`, companion main `22/4`, clone `5/1`); B = cấu hình trước (`TH 800/3`, ask `50/30`, companion main `18/3`, clone `5/1`).
- 4 phase A→B→A→B, mỗi phase warmup 1.8s + 12s sample 250ms. Chỉ cộng HP giảm khi `lastBossKey` giữ nguyên giữa 2 sample; bỏ qua đổi wave.
- Acc `941` (clone, TQ): A `6.44B/s` vs B `5.81B/s` → **+10.8%**, cả 4 window đủ 11.8s — bằng chứng ủng hộ cấu hình A.
- Acc `946` (main): đang **LINH_LUNG tháp**, không phải TQ. A `62.9B/s` vs B `72.4B/s` (−13.2%) nhưng window B chỉ `6.3s`/`9.5s` do đổi wave/boss tháp — **không đủ để kết luận main yếu đi**. Cần lặp bằng metric damage/wave nếu muốn so riêng trên tháp, hoặc chờ TQ ổn định.
- Đã restore A trong `finally` và verify: `ask=20, far=20, gap=500, streak=2, ccMain=22/4, ccClone=5/1`. Không đổi source/build, không commit production.
- Quyết định D-43: giữ A. Nếu muốn khẳng định trên acc chính, chạy lại A/B với điều kiện cùng boss ID và thời gian bằng nhau.

---

## 31. Tiên Tôn ghép chậm lần đầu, build `dff0f918c2dd`

- User hỏi tại sao vào được Tiên Tôn nhưng ghép lần đầu lâu, còn tắt/bật tay thì vài giây tìm thấy người. Live CDP lúc 19:4x: acc `941` `autoNative=true`, `ownedAuto=false`, `queueAttempts=0`, reason `native_matching_in_progress`, `matState` dao động `0/1`; acc `946` đã hết lượt.
- Inspect hàm gốc: `_U4i()` là `atMatch = !atMatch`; `_G4i()` là `checkEnterScene(2171) && _n_i() && rqBeginMatch()`. Vậy thao tác tay thực chất reset auto rồi gửi lại lệnh ghép.
- Module cũ: `atMatch=true` → bỏ qua `_U4i()`; `matState=0/1` → return sớm, không bao giờ gửi lại `rqBeginMatch()`. Fix: watchdog khi `matState=1` >=20s → `_U4i()`×2 + `_G4i()`, tối đa 3 lần/lượt, cooldown 20s, reset theo key ngày/lượt, chỉ sau các gate giờ mở/lượt/common/job/combat/UI/reservation. Thêm `matchRestarts`, `matchStuckRetries`, `matchStuckMs` vào status và `_handoff`.
- `node --check` OK; `npm run build` → `dff0f918c2dd`; Android rebuild; MANIFEST hash khớp. Commit `2758a8e`. Không push.
- **Chưa live-test**: sau khi nạp build, event báo `daily_or_event_disabled` và `challengeLeft=0` cả 2 acc. Phiên sau, nếu ghép kẹt >20s kỳ vọng `matchRestarts` tăng và vào trận nhanh hơn. Rollback: bỏ nhánh watchdog, trả early-return `native_matching_in_progress`.

---

## 32. Tranh thủ cast trong giờ event, builds `02898053b686` / `344252a5e5c0`

- User: "trong giờ event Linh Lung, Phù Văn, Thiên Quan không cast được" → "vẫn phải tranh thủ cho cast chứ". Live tìm thấy 3 gate chồng nhau:
  1. `62-event-priority.mjs` hold reservation 5 phút trước event: acc `946` `yield_to_vinh_du`, `stageEnabled=false`, `paused=1`, `exitRequests=1`.
  2. `02-scene.mjs` `acquire('combat','hitrun')` bị chặn bởi `upcoming event vinh_du` → `KVPV_HITRUN1.running=false`, TH300 mất combat owner.
  3. acc `941` dù event defer vẫn kẹt `centre_tap_native_move_in_flight` do `mover.running()` không có tiến triển.
- Fix: `62-event-priority.mjs` thêm `farBossInside()` và defer hold khi `phase==='upcoming'` trên 3 map far-ring; `02-scene.mjs` cho phép combat lease khi `farScope.inside===true` dù có reservation; `08-range-evidence.mjs::centreTapTick()` watchdog dừng native path sau 1.2s không tiến triển (`centre_tap_stalled_native_move_stopped`). Event vẫn `yieldStage()` lúc mở.
- `node --check` 3 file OK; build `02898053b686` rồi `344252a5e5c0`; Android rebuild; MANIFEST hash khớp. Commits `6b15c1c`, `4bdda5b`. Không push.
- Chưa live verify vì sau khi nạp build event đóng và cả 2 acc `OUTSIDE`. Kỳ sau: kỳ vọng upcoming không làm HitRun `OFF`, `fastCasts` tăng trong lead, event vẫn vào đúng giờ mở, centre-tap không kẹt quá 1.2s.
- Rollback: revert `4bdda5b` và `6b15c1c`.

---

## 33. Gói skill Tiên Duyên boss 2812, builds `fa3cbacce08b` / `add921abd019` / `f9113cb19548`

- User: "gói skill trong tiên duyên tác chiến hình như không chạy" → chọn "mở gói skill cho cả 2". Live trước fix: `KVPV_TIEN_DUYEN_DAI_CHIEN.reason=main_boss_8001`, `mainSkill=8001`, `filtered=2927/6826`; `KVPV.marryBattle.nativeOnly=true`; scene arbiter giữ 2812 cho team-boss/chest. `KVPV_SKILL_PACKAGE` có apply/drift sạch nhưng không có đường vào main.
- Fix trong `86-tien-duyen-dai-chien.mjs`: `mainBoss()` chấp nhận `role()!=='none'`; bỏ hook selector/combat khóa 8001; mỗi lượt native attack hỏi `KVPV_MAP_SKILL_SWEEP(sel,S.sweep,sel._f7t)`, commit rồi gọi native với skill được chọn; sweep rỗng thì fallback đúng skill native. Thêm `packageCasts`, `packageFallback` vào status; reason `boss_skill_package`.
- Verify phát hiện 2 lỗi: truyền `combat.combat` làm picker → sweep `-1` (gọi tay với `_f7t` chọn `8005`); rồi ask-gap dùng chung 20ms làm lượt native ~1.3s luôn bị chặn. Đã cấp slot ask riêng rồi restore `KVPV_PLAYER_ASK_AT` ngay sau sweep.
- `node --check`, build + Android, hash MANIFEST khớp. Commits `686d1c4`, `a8d214b`, `69d79a4`. Không push.
- **Chưa verify trọn vẹn**: bản giữa acc `946` có `packageCasts +1/10s`; bản cuối nạp xong event đã đóng (cả 2 map 2021). Kỳ sau: kỳ vọng `packageCasts` tăng trên cả 2, `fallback` giảm, không mất rương/reward. Rollback revert 3 commit.

---

## 34. `_h._mvt is not a function`, build `b0f603d0c442`

- User báo lỗi; CDP thu được `Uncaught TypeError: _h._mvt is not a function` tại `_f.combat (yuenan_main__7442.min.js:31294)`, stack `KVPV_LIVE_FULL.js:34654 → trackCast → 35899/35888 → guardedNative → sweepPick`.
- Nguyên nhân: bản `fa3cbacce08b` gọi sweep trong hook `combat`; bản `34364323d055` (`485fade`) chuyển sang hook `selector` nhưng `installMain8001()` vẫn chạy mỗi `reconcile()` 250ms nên wrapper selector bị bọc chồng. Native picker lúc đó là chính wrapper → gọi lại `combat()` với rows của selector → native `_f.combat` nhận đối số sai và nổ `_h._mvt`.
- Fix cuối (`6b6bd6f`, build `b0f603d0c442`): `86-tien-duyen-dai-chien.mjs` bỏ hoàn toàn hook `_f7t`/`combat`; hàm `castPackage()` chạy từ timer 250ms, hỏi `KVPV_MAP_SKILL_SWEEP` bằng selector thật, commit, rồi `KVPV_SKILL_CAST_VERIFY.cast()`. `marryBattle` giữ nguyên rương/auto-attack native; có cooldown 300ms riêng và fallback native khi sweep rỗng.
- `node --check`, build + Android, hash MANIFEST khớp. Live 6s sau nạp: `mvtExceptions=0`, `td.error=''`; event đã đóng (`map=2992`, `event_entry_retry_limit`) nên chưa đo package cast trên boss. Không push.
- Rollback: revert `6b6bd6f` rồi `485fade`. Nếu tái phát, đừng wrap native method trong module này nữa.

---

## 35. Full skill package mọi map, build `1a804432521e`

- User: "áp dụng gói skill cho tất cả map kể cả map event". Trước đây `applyToScope()` chỉ nằm ở module 11/16/17 (3 far-ring); các map khác chỉ có `applySkillPackage()` định kỳ cho companion/tuyệt học, không có profile basic/TH của TH300 theo map.
- Fix: `50-companion-combat.mjs` thêm `packageScopeCheck()` gọi từ `sync()`: key `map/kind`, đổi thì `applyToScope(kind, KVPV_FAR_STANDOFF.goalFor(kind))`. Thêm `appliedScopeKey` vào status. `packageAutoCheck()` giữ nguyên. `TRU_TIEN` vẫn basic-only; tower 305/map khác 310; clone-safe/farSupport/cooldown/RPC không đổi; không wrap native method.
- `node --check` OK; `npm run build` → `1a804432521e`; Android rebuild; MANIFEST hash khớp. Commit `80a77b4`. Không push.
- Live acc `946`: build mới, `appliedScopeKey='2994/OUTSIDE'`, `drift=0`, `lastError=''`. Chưa có A/B DPS từng map. Rollback: bỏ `packageScopeCheck()` và status field.

---

## 36. Hồng Hoang vào rồi out, build `d1c82e6d0480`

- User: "vì sao hồng hoang acc chính vào mà lại out ra". Live lúc kiểm tra: acc chính đang `map=2181`, `sceneType=17`, `common=false`, `KVPV_DAILY.quickState.job=honghoang`, `step=collecting`, tiến độ `10/20` (acc phụ `16/20`). `KVPV.actions.history()` chỉ có `hong-enter` (acc phụ 2 lần 20:45:02/20:45:17) và `hong-target` tăng counter, **không có `hong-exit`**. `exitRequests=1` của acc chính là từ đợt Tiên Duyên trước, không phải Hồng Hoang. Kết luận: lần out không phải lệnh exit có chủ đích của bot.
- Fix theo lựa chọn của user: `followHong()` trong `03-daily-core.mjs` và `04-engine.mjs` — khi job hồng hoang mà `!h.isInside` nhưng đã về common scene, event còn mở/chưa full/không team/mission/blocked, gửi lại `rqEtScene(h.map)`, tối đa 2 lần/lượt, gap 3s, reset `step='entering'`/`j.at`; quá limit giữ `finish(false, 'Rời Hồng Hoang trước khi hoàn tất')`.
- `node --check` 2 file OK; `npm run build` → `d1c82e6d0480`; Android rebuild; MANIFEST hash khớp. Commit `56be115`. Không push.
- Sau nạp build event đã đóng (`job=rảnh`, map 2021/2997) nên chưa kích hoạt được watchdog. Kỳ sau: kỳ vọng có `hong-enter` mới khi bị đẩy ra, không quá 2 lần/lượt; rollback revert `56be115`.

---

## 37. Profile 24/7 thận trọng, build `c0cb3b2313d1`

- Sau audit treo 24/7: source/build sạch, live 10s không exception, nhưng 3 knob tải cao chưa có soak dài và nhiều fix event chưa gặp lại cửa sổ. User duyệt ("uk") chuyển profile thận trọng.
- Hạ trong `00-skill-pacing.mjs`: `KVPV_ASK_GAP_MS=50`, `KVPV_FAR_ASK_GAP_MS=30`, TH base/tower `800ms/3 basic`. Trong `50-companion-combat.mjs`: main `18/s`, `castsPerPoll=3`, thần thú `6/s`, drift check cập nhật. Clone-safe vẫn `5/1/2`.
- **Giữ nguyên mọi fix**: far-ring event casting, Tiên Tôn watchdog, Tiên Duyên package không wrap native, Hồng Hoang re-entry, damage attribution/supersede, all-map `applyToScope`.
- `node --check` 2 file OK; `npm run build` → `c0cb3b2313d1`; Android rebuild; MANIFEST hash khớp. Commit `bd67a30`. Không push.
- Live acc `946`: `ask=50/far=30/gap=800/streak=3/ccMax=18/tempo=3`, `appliedScopeKey=2152/OUTSIDE`, `drift=0`, `KVPV_INIT_ERRORS={}`, 0 exception/5s.
- DPS thấp hơn profile aggressive. Nếu bật lại, làm từng knob một sau một chu kỳ event ổn định. Rollback profile aggressive: `20/20 + 500/2 + 22/4`.

---

## 38. Far-ring nhanh, map khác thận trọng, build `0b6396bbda66`

- User chấp nhận profile 24/7 thận trọng nhưng yêu cầu "linh lung, phù văn, thiên quan vẫn phải cast nhanh".
- `00-skill-pacing.mjs`: `KVPV_ASK_GAP_MS=50` (map thường), `KVPV_FAR_ASK_GAP_MS=20`; TH base `800/3`, `thTower=500/2`; thêm `FAST_TH_SCOPES=['THIEN_QUAN','LINH_LUNG','PHU_VAN']` cho `thParams()` — bản cũ dùng `NO_ENTRY_ARC_SCOPES` chỉ có 2 tower map nên TQ không được nhanh.
- `50-companion-combat.mjs`: `SKILL_PACKAGE.thPolicy.towers=500/2`; thêm `FAR_FAST` (`22/s`, `4 cast/poll`, thần thú `8`) chỉ áp trong `effectivePackage()` khi `farRingScope()` và `actorRole==='main'`. Map thường vẫn `18/3`, clone vẫn `5/1/2`. `packageScopeCheck()` re-apply theo map nên đổi vào/ra far ring tự đúng.
- `node --check` 2 file OK; `npm run build` → `0b6396bbda66`; Android rebuild; MANIFEST hash khớp. Commit `2d0d16d`. Không push.
- Live acc `946` đang map thường `2152`: `ask=50/far=20/gap=800/streak=3/tower=500-2/cc=18/3`, `drift=0`, `KVPV_INIT_ERRORS={}`, 0 exception/5s. Chưa đứng trong far map để đo `22/4`.
- Rollback về D-50 (`50/30 + 800/3 + 18/3` toàn map) nếu tải tăng khi farm boss.

---

## 39. Tăng nhịp cast toàn map, build `0c8183c9677a`

- User: "tôi muốn cast nhiều hơn", chọn **cả 2 acc + cả player lẫn companion**. Trước khi đổi đo 10s: acc phụ cap clone `5/s` nên companion chỉ ~1.4/s, acc chính player ~27/s nhưng companion bị `combat_dispatch_wait`/native cooldown ~1.5/s.
- `00-skill-pacing.mjs`: `KVPV_ASK_GAP_MS=20`, `KVPV_FAR_ASK_GAP_MS=12`; giữ nguyên sàn disconnect lịch sử 8ms và TH base `800/3` + tower `500/2` (không đụng drift check hardcode). `08-range-evidence.mjs` chỉ sửa comment ask-gap.
- `50-companion-combat.mjs`: runtime + `SKILL_PACKAGE` main `22/s, 4/poll, thần thú 8`; `FAR_FAST` `26/s, 5/poll, thần thú 10`; `CLONE_SAFE` `12/s, 2/poll, thần thú 4` (vẫn thấp hơn main). Không đụng cooldown/target/RPC/dispatch/event gates.
- `npm run build` → `0c8183c9677a`; `node build-android.cjs`; MANIFEST hash khớp; generate bundle có `KVPV_ASK_GAP_MS=20`, `far=12`, `maxPerSec 12/22/26`. Không test suite theo lệnh dự án.
- Live CDP: cả 2 tab tự nạp build mới; `ask=20/far=12`, `cc=12` clone / `cc=26` main, `KVPV_SKILL_PACKAGE.status().healthy=true`. Đo 10s: acc `941` companion +108, player +372; acc `946` companion +13 (vẫn `native_companion_cooldown`, không phải cap), player +375. Không có A/B DPS cùng boss nên **không khẳng định DPS tăng tuyệt đối**.
- Build reload làm mất console guard Lãnh Địa; đã inject lại `KVPV_CHAN_NHAY_TANG_LANH_DIA.js`, `installed=true` cả 2. Mỗi lần rebuild sau này phải inject lại nếu muốn giữ tầng.
- Rollback: revert commit này → về `0b6396bbda66`; nếu chỉ muốn hạ tải, hạ clone `12→8` hoặc ask `20→30/far 12→20` trước.

---

## 40. Profile thử nghiệm 1ms, animation native — build `b01d4ca3288a`

- User: "để tất cả 1ms thử xem sao, miễn sao để animation native là được". Áp runtime trước nhưng gói skill tự re-apply mỗi 2s nên phải đổi source + build.
- `00-skill-pacing.mjs`: `KVPV_ASK_GAP_MS=1`, `KVPV_FAR_ASK_GAP_MS=1`, TH base/tower `1ms/1 basic`. `08-range-evidence.mjs`: clamp far `>=8` → `>=1` (8ms giờ là giá trị cũ, không còn chặn override).
- `50-companion-combat.mjs`: runtime + `SKILL_PACKAGE` + `CLONE_SAFE` + `FAR_FAST` đều `120/s`, `minGapMs=1`, `castsPerPoll=16`, thần thú `120/s` gap `1ms`. Thêm `thPolicy.base` và đổi drift/apply để configure cả base lẫn tower (bỏ hardcode `800/3`).
- Animation: `SKILL_PACKAGE.animation` từ `{instant:true}` → `{factor:1,governor:false}`; apply dùng `configure({enabled:true,factor:1,governor:false})`. Lưu ý `unlimited:false` tự map `factor=99`, nên phải truyền explicit `factor:1`. Giữ `enabled:true` vì module khác (`08-range-evidence`, `71`, `76`, `81`) dựa vào `KVPV_COMBAT_VISUAL.enabled()` để route cast; tắt hẳn có thể gây đệ quy.
- `npm run build` → `b01d4ca3288a`; Android rebuild; live cả 2 tab `ask=1/far=1`, TH `[1,1,1,1]`, visual `[factor=1,unlimited=false,governor=false]`, cc `[120,1,16]`, `healthy=true`, floor guard `installed=true`.
- Đo 10s: player acc chính `+453` (~45/s), acc phụ đang transition map nên chỉ 35; companion `+18` mỗi acc. Soak 30s: actorAlive=true, không disconnect, companion vẫn ~1/s do `native_companion_cooldown` — cap 120 không tự đẩy được khi native cooldown chặn. **Không có A/B DPS.**
- Rollback: revert commit này về `0c8183c9677a` (profile 20/12 + 22/26 + clone 12). Chưa coi là profile 24/7; cần soak dài/kỳ event thật.

---

## 41. Thần Thú cast ở 1ms, pose vẫn native — build `15ad5f807fee`

- User: "thần thú không cast kìa", rồi chọn "1ms luôn" khi được hỏi về đánh đổi animation. Chẩn đoán: acc `941` chỉ +10/10s, acc `946` 0/10s; lý do `native_companion_cooldown` = `combat._jh.isPlaying` (pose native chiếm chỗ) cộng `no_ready_native_skill` (cooldown native 30-60s).
- Sửa một điểm trong `50-companion-combat.mjs::follow()`: gate `_jh.isPlaying` chỉ còn áp khi `key!=='than_thu'`; Thần Thú được bắt đầu skill native-ready tiếp theo dù pose trước còn chạy. Thêm `thanThuAnimationBypass:true` vào status để quan sát. `factor=1`, `unlimited=false`, client cooldown `0.05×cd`, server cooldown/target/range không đổi.
- `npm run build` → `15ad5f807fee`; Android rebuild; live config `ask=1/far=1`, visual `[1,false]`, `bypass=true`, `healthy=true`, floor guard inject lại.
- Đo 10s: thần thú +19 (acc `941`) và +15 (acc `946`) so với +10/0 trước; soak 30s +61/+48 (~2/s), `stackBlocked=false`, actorAlive=true, không disconnect. `no_ready_native_skill` vẫn xuất hiện — đó là cooldown native 30-60s, không phải lỗi client.
- Rollback: revert commit này về `b01d4ca3288a` nếu thấy pose chồng khó nhìn hoặc stack error.

---

## 42. Ngự thú cast 1ms — build `981d2d73f5fb`

- User: "ngự thú cũng phải 1ms cho tao". Đo trước: ride ~1/s, lý do `native_companion_cooldown` (pose native) + `companion_cooldown_half` (client gate `0.05×cd`≈65ms) + `no_ready_native_skill`.
- `50-companion-combat.mjs`: gate `_jh.isPlaying` bỏ cho cả `key==='ride'`; thêm state `rideNoCooldown`, config validation, `cooldownWaitMs()` trả 0 cho `MOUNT_SKILL_IDS`, package field `rideNoCooldown:true`, drift/apply/status (`rideNoCooldown`, `rideAnimationBypass`). Không đụng native/server cooldown, target, range, pose factor `1`.
- `npm run build` → `981d2d73f5fb`; Android rebuild; live `rideNoCooldown=true`, `rideAnimationBypass=true`, `healthy=true`, guard inject lại.
- Đo 20s: ride acc `941` +460 (~23/s), acc `946` +1239 (~62/s). Soak 30s: acc `941` +1616, stack sạch, actorAlive; acc `946` bị CDP timeout transient nhưng probe ngay sau vẫn `actor=946`, build đúng, `ride=9158`, `stack=false`, `healthy=true`. Không khẳng định không disconnect trong chu kỳ dài.
- Rollback: revert commit này về `15ad5f807fee` nếu tải gửi gây rớt kết nối.

---

## 43. Nhịp 10ms, giữ bypass — build `28361b336fa1`

- User: "chỉnh lại 10ms" — chỉ đổi thời gian nhịp, **giữ nguyên** mọi gate/bypass đã thêm (ride/Thần Thú bỏ animation gate, `rideNoCooldown`, pose native).
- `00-skill-pacing.mjs`: `KVPV_ASK_GAP_MS=10`, `KVPV_FAR_ASK_GAP_MS=10`, TH base/tower `10ms/1 basic`. `08-range-evidence.mjs` chỉ sửa comment. `50-companion-combat.mjs`: runtime + preset + clone + far, mọi `minGapMs` (global/pet/fuwa/ride/thần thú) `1→10`; cap 120/s và 16 cast/poll giữ nguyên.
- `npm run build` → `28361b336fa1`; Android rebuild. Live cả 2 tab: `ask=10/far=10`, TH `[10,1,10]`, gaps `[10,10,10,10]`, flags `[true,true,true]`, `healthy=true`, `stack=false`, guard inject lại.
- Đo 10s: acc `946` cùng boss HP giảm 282,22B (~28,2B/s), ride +344; acc `941` đổi boss trong cửa sổ nên HP delta n/a, ride +88. Vẫn là damage thật, không phải cast giả.
- Rollback: revert commit này về `981d2d73f5fb` nếu muốn lại 1ms. Đây không phải quay về profile 20/12 thận trọng — chỉ là hạ từ 1ms xuống 10ms.

---

## 44. Phúc Oa tự di chuyển ra vào trong Thiên Quan — build `79c8c40635c4`

- User: "sửa lỗi phúc oa trong thiên quan nó tự di chuyển liên tục ra vào bot".
- Nguyên nhân: `50-companion-combat.mjs` có comment policy "pet/fuwa must not walk into the boss" ở 3 map far-ring, nhưng `approachTarget()` vẫn tính `d>240` rồi `moveTo` tới `stopDistance=30`. Khi follower kéo fuwa về phía player ở vòng 310, khoảng cách lại vượt 240 và lặp — dao động ra/vào.
- Fix: thêm early return ngay sau kiểm tra target: nếu `farRingScope()` thì `S.approachReason[key]='far_ring_hold'`, reset `approachSince`, không `moveTo`. Cast vẫn đi qua farSupport (`blocked()` vốn đã false ở far-ring). Map thường giữ nguyên approach cũ.
- `npm run build` → `79c8c40635c4`; Android rebuild; FULL bundle có `far_ring_hold`. Live cả 2 tab nạp build, `healthy=true`, floor guard inject lại.
- **Chưa live verify**: thời điểm kiểm tra cả 2 tab đang map `2101/OUTSIDE`. Cần vào Thiên Quan rồi đọc `KVPV_COMPANION_COMBAT.status().approachReason.fuwa` phải là `far_ring_hold` và `approachMoves.fuwa` không tăng; nếu fuwa vẫn chạy thì nguồn move không phải module này.
- Rollback: revert commit này về `28361b336fa1`.

---

## 45. Ngự thú 200ms — build `113d8c3b5cfd`

- User: "chỉnh lại ngự thú 200ms" — chỉ riêng lane ride, giữ nhịp 10ms của player/pet/fuwa/thần thú và mọi bypass hiện có.
- `50-companion-combat.mjs`: `rideMinGapMs 10→200` ở runtime + preset main/clone/far. Bản đầu (`35de23786c6c`) vẫn chạy ~15/s vì `followBurst()` gọi `follow(..., burst=true)` cho cast thứ 2 trở đi và `rateAllow()` đặt gap=0 khi burst. Bản cuối sửa `const gap=(burst&&key!=='ride'?0:baseGap)+...` — riêng ride không được bỏ gap. Các lane khác vẫn burst bình thường.
- `npm run build` cuối → `113d8c3b5cfd`; Android rebuild. Live: `ask=10/10`, gaps `[10,200]`, flags `[true,true,true]`, `healthy=true`, stack sạch, guard inject lại.
- Đo 5s: ride +8 (~1,6/s) acc `941`, +21 (~4,2/s) acc `946` — khớp trần 5/s của 200ms (trước ~15/s do burst). Thần thú vẫn +7/+11 lượt/5s.
- Rollback: revert commit này về `79c8c40635c4`; nếu chỉ muốn ride nhanh lại mà vẫn giữ burst, dùng console `KVPV_COMPANION_COMBAT.configure({rate:{rideMinGapMs:10}})` — nhưng burst path sẽ vẫn bỏ gap.

---

## 46. "Đơ cast" khi tab bị ẩn — throttle timer của trình duyệt (không phải lỗi module)

- User: "lâu lâu vẫn còn lỗi đơ cast nhân vật". Đo live (CDP 9222, build `113d8c3b5cfd`, THIEN_QUAN map 1006):
  - Tab **visible**: `KVPV_TH300.status(false).castAttempts` tăng ~25–37 lượt/giây, 75 s không có cửa sổ nào > 1,8 s mà không cast (`stalls=0`).
  - Tab **hidden** (`document.hidden=true`): `castAttempts` đứng yên, `tickAgeMs` leo 43 s → 89 s, `timerRepairs` kẹt ở 8, trong khi đó interval 1 s tự tạo trong cùng frame vẫn chạy 1/s.
  - Test phân biệt: cài 3 interval 10 ms / 100 ms / 1000 ms trong chính game-frame. Khi ẩn: **0,17 lần/giây cho cả ba**. Khi hiện lại: 65/s · 6,9/s · 0,79/s. Kết luận: không phải timer bị clear, mà Chromium/Edge hạ toàn bộ timer của tab ẩn xuống ~1 lần/6 giây (và 1 lần/phút khi bị intensive throttling). Vòng quét combat gần như dừng → nhìn như "đơ cast" cho tới khi bấm lại tab.
  - `08-range-evidence.mjs::repairPolling()` cố ý `return false` khi `document.hidden===true`, nên không có đường tự cứu trong lúc tab ẩn; hễ hiện lại tab là watchdog sửa trong < 1 s — khớp đúng hiện tượng "lâu lâu".
- Cách xử lý: tắt throttle ở tầng trình duyệt, không sửa code. Thêm `MO_EDGE_CHONG_THROTTLE.bat` chạy Edge với `--disable-background-timer-throttling --disable-backgrounding-occluded-windows --disable-renderer-backgrounding --disable-features=IntensiveWakeUpThrottling,CalculateNativeWinOcclusion` trên junction `C:/Users/admin/.kvpv-edge-link` + cổng 9222 (mở cả 2 acc Default/Profile 3). **Phải đóng hết Edge trước khi chạy**, nếu không tab game nằm trong process cũ và vẫn bị throttle.
- Sau khi mở lại Edge: extension nạp FULL cho tab mới, cần `attach(tabId)` nếu tab chưa tự gắn, và **inject lại** `KVPV_CHAN_NHAY_TANG_LANH_DIA.js` (script console không sống qua lần mở trình duyệt).
- Ghi chú phụ: trong cửa sổ 75 s lúc tab hiện, 22 % số lần quét trả `combat_dispatch_wait` — đó là cửa sổ settle 250 ms của `createCombatDispatcher` sau khi đổi owner, không phải module khác giữ lane (đã kiểm tra `09-combat-engine`/`84`/`71`/`86` đều `outside_*`). Không phải nguyên nhân đơ.
- Không đổi source/build trong lần này.

### 46b. Linh Lung — không mở melee band (chốt bằng số live)

- User: "không được đâu, HP tụt nhanh lắm, chỉ dính 1 đòn là sắp đi rồi" khi được đề nghị `KVPV_FAR_STANDOFF.configure({enabled:false})` (band 220–260) để vào tầm boss.
- Đo cùng lúc ở map 922 (`far.kind=LINH_LUNG, inside=true`): HP **93.147.965.602 / 93.147.965.602 (đầy)**, `KVPV_TH300` chạy `ring_recovery_to_goal`, `currentDistance 351` → `goal 305`. Tức ở ring 305–310 boss không với tới; vào 240 là ăn đòn.
- `KVPV_BOSS_DODGE` (default ON, `activeScope=LINH_LUNG`, `hooked=true`) có **0 cast / 0 impact / 0 dodge** — chưa từng thấy boss cast trong LL, nên khả năng cao boss chỉ có đòn melee ⇒ dodge trong LL hiện không có gì để né.
- Chốt: **giữ `KVPV_FAR_STANDOFF.enabled=true` (305/310)** cho LL và Phù Văn; không bật lại `centreTap`, không orbit. Damage lấy từ uptime cast, không từ việc đứng gần.
- Lưới an toàn nếu cần (runtime, không build): `KVPV_SELF_INVINCIBILITY.configure({hpPct:60})` — hiện `hpPct:35` là quá muộn khi 1 đòn gần chết.

### 46c. Linh Lung — số đo 3 mức khoảng cách (chốt: không melee, không orbit)

Đo live trên acc `10228867268946`, scope `LINH_LUNG`, boss Bắc Minh Kỳ Lân (occ `321543`, config `_tY`: range **225**, 3 skill `10340001`(10) / `10420001`(52) / `90530001`(1560000)).

| Đứng ở | Thời gian | Hit nhận | Damage/hit | HP còn | Cast của mình |
|---|---|---|---|---|---|
| **304** (vành hiện tại) | 150 s | 85 | **0,111** | ~100 % | bình thường (~25/s) |
| **245** | 5 s | 1 | **75.136.945.133** (80,7 % max) | 22,7 % | — |
| **240 + orbit** (`arcDeg 20`, `orbitActive=true`) | 4,5 s | 1 (tại t=0,53 s) | **58.381.567.374** (62,7 %) | 37,3 % | **11 cast (~2,4/s)** |

- Ở 304 boss **vẫn đánh tới** nhưng chỉ chip 0,111/hit, nhịp không đều (gap 245–2.535 ms, median 1.180 ms) ⇒ không có chu kỳ để né theo nhịp.
- Vào 240: đòn nặng land trong **0,5 s**, orbit đang chạy (`orbitActive=true`) mà **không né được** ⇒ đòn của boss là targeted, không phải theo vị trí. Đồng thời cast rate tụt còn **~2,4/s** (so ~25/s ở vành) vì vừa chạy vừa cast.
- Kết luận: melee/orbit **vừa ít cast hơn, vừa ăn 63–81 % HP mỗi đòn** ⇒ không có cấu hình nào tốt hơn vành 305. Đã tự trả về `standoff enabled` (goal 305) + `hpPct 35` sau mỗi lần thử.
- Dữ kiện phụ: damage **của mình** lên boss phẳng theo khoảng cách (skill 3003 = 1.062.000 ở cả 305 và 145) ⇒ lại gần không tăng DPS, chỉ tăng damage nhận vào.

### 46d. `orbitFarRing` (opt-in) — cơ chế chạy được, nhưng vành an toàn chỉ rộng ~5 đơn vị

- User: "làm, mà nhớ là vừa di chuyển vừa cast". Đã thêm cờ opt-in `orbitFarRing` (mặc định **false**) vào `00-skill-pacing.mjs`:
  - `maStandStillScope()` bỏ qua khi `orbitFarRing===true`;
  - trong `orbitTickUnsafe()`: `const still = ma.orbitFarRing===true && far ? '' : maStillScope(scope)`;
  - `orbitActive()` trả true khi `orbitFarRing` bật;
  - `configure({orbitFarRing:boolean})` + `status().orbitFarRing`.
  Build `44346988eab6` (extension `415aedd386bd`), commit `68da6f1`. Đã F5 tab game, extension tự nạp build mới, guard Lãnh Địa inject lại.
- Live xác nhận `orbitActive=true` trong `LINH_LUNG` khi bật cờ (trước đó luôn false vì `maStillScope()` trả kind).
- **Nhưng đo được ranh giới an toàn rất hẹp** (cùng acc, boss LL, max HP 97,21B):

| Khoảng cách | Damage 1 đòn | % HP |
|---|---|---|
| 304 | 0,027 – 0,111 | ~0 % |
| **299** | **55.064.804.482** | **56,6 %** |
| 245 | 75.136.945.133 | 80,7 % |
| 240 (orbit) | 58.381.567.374 | 62,7 % |

- Tức chỉ cần cung orbit lấn vào **5 đơn vị** (304 → 299) là ăn 56 % HP. Orbit ở vành chắc chắn lấn: cung `arcDeg 15°` tại bán kính 305 cắt vào `305·cos7,5° = 302,4`, còn `45°` cắt vào 282.
- Muốn orbit mà không lấn thì phải đặt `goal 309` + `arcDeg 1–2°` → biên độ ~0,1 đơn vị, thực chất là đứng yên. Không có cấu hình orbit nào vừa an toàn vừa khác biệt so với đứng yên.
- Kết luận: giữ `orbitFarRing:false` (mặc định). Cờ để lại cho thử nghiệm, không bật trong vận hành.

#### A/B cuối: đứng 310 vs orbit 45° @310 (cùng scope LINH_LUNG, cùng vành 302, mỗi pha 15 s)

| Pha | Cast | Cast/s | Hit nhận | HP |
|---|---|---|---|---|
| Đứng yên (`orbitFarRing:false`) | 450 | **30,0** | 2 (0,027/hit) | 100 % |
| Orbit 45° (`orbitFarRing:true`, goal 310) | 233 | **15,4** | 0 | 100 % |

- Orbit chạy thật (`orbitActive=true`, `distMin 302`), nhưng **cast rate còn một nửa** vì mỗi waypoint làm `atPosition()` sai → nhịp sweep bị ngắt.
- Đổi lại chỉ tránh được 2 hit chip 0,027 trong 15 s — không đáng. ⇒ Giữ đứng yên; `orbitFarRing` để `false`.

#### 46e. Range xa hơn + orbit: 315 hỏng cast, 310 vẫn ăn đòn nặng

- Thêm `KVPV_FAR_STANDOFF.configure({goal:250..320})` (00-far-scope) để đổi vành ngoài; `goal:null` trả về mặc định. Bỏ chênh −5 của LL/PV ⇒ mọi far-ring dùng chung goal 310.
- Đo với orbit `arcDeg 8`:
  - `goal 310`: 33,9 – 35,7 cast/s ở d≈302, HP 100 % (map/boss cũ).
  - `goal 315`: actor bị đẩy ra **320 = trần client**, cast sụp còn **0,4/s** ⇒ không dùng được.
  - `goal 312`: dao động 29 – 58 cast/s, nhiễu.
- Lần đo cuối ở map 2021 (boss occ `321549`) với `goal 310`: orbit chạy nhưng ăn **1 đòn 55.483.078.709 (59 % HP) tại d=315**, trong khi profile đứng yên chỉ ăn chip 0,006–0,336. ⇒ Vành không an toàn tuyệt đối với mọi boss, và orbit làm khoảng cách dao động 299–319 nên dễ lấn.
- Chốt: `orbitFarRing` trả về **false** mặc định (build `aae77ec10fbe`). Cờ vẫn dùng được theo scope: `KVPV_MOVE_ATTACK.configure({orbitFarRing:true})`, và vành ngoài chỉnh bằng `KVPV_FAR_STANDOFF.configure({goal:...})`.

#### 46f. Revert toàn bộ orbit — quay về `113d8c3b5cfd`

- User: "thôi bỏ đi, về cái cũ" + "không xài orbit nữa".
- Đã `git checkout 68da6f1^` cho 3 file: `00-skill-pacing.mjs`, `00-far-scope.mjs`, `08-range-evidence.mjs` ⇒ mất `orbitFarRing`, `maOrbitFar`, bypass `castReady` khi orbit, `configure({goal})` của far-scope, và `arcDeg 8`.
- Build trả về đúng **`113d8c3b5cfd`** (extension `da05fffb62db`) — trùng byte với bản trước khi thử orbit, xác nhận revert sạch. Commit `a511672`.
- Live: build `113d8c3b5cfd`, `arcDeg 12`, `orbitFarRing` **không còn tồn tại**, `standStillScope=true`, `orbitActive=false`, vành 300–310 (LL goal 305). Guard Lãnh Địa đã inject lại.
- Từ giờ chỉ dùng profile đứng yên ở vành; mọi thử nghiệm orbit coi như đã đóng.

### 47. Mở rộng basic 8006–8013

- User: "thêm skill 8006-8013".
- `SKILL_CATALOG_BASIC_ORDER` / `BASIC_IDS` (generated từ `configs_yuenan.mpacks`) **đã có sẵn** 8001–8013; chỉ có các cap hard-code chặn lại:
  - `08-range-evidence`: `isBasic()` 8001–8009 → **8001–8013**; `thGap` (`id>8005` → `>8013`); `dungeonFinishBasic` (`<=8005` → `<=8013`); nhánh `id<=8005` của thGap; scale animation basic TQ/tower (`<=8005` → `<=8013`); filter candidate loại basic (`<=8009` → `<=8013`).
  - `07-tuyet-hoc`: đếm `blockedBasics` (`<=8009` → `<=8013`).
  - `12-basic-outside`: danh sách fallback road/basic-force thêm 8010–8013.
- Không đổi `confirmedTailSkill` (`[8001,8005]`): cắt đuôi animation chỉ áp cho 2 chiêu đó theo thiết kế.
- Build `accaf2e4d91c`. Dòng trên nói acc chỉ có 8001–8005 là **sai**: probe `_Ba._rJ._O$.ins.skills` thấy acc đã học `8001–8006` + `8012`. Lý do rotation vẫn 5 chiêu: `8006` bị `farRingJump=false`/`jumpInBasic=false` chặn trên 2 tháp, `8012` là basic của Linh Thú do lane companion cast. `8007–8011`, `8013` chưa học.

### 48. Gói skill 2 tháp: chỉ 1 basic mạnh nhất (8005) + Tuyệt Học

- User: "bật lên, lưu ý skill nào mạnh nhất thì mới nhảy và đánh" → chọn `8005` làm skill mạnh nhất, rồi đổi ý: "chỉnh lại gói skill chỉ cast mỗi 1 skill thường mạnh nhất", cuối cùng "bật tuyệt học chứ, kèm theo 8005". Bỏ hẳn ý định bật jump 8006; chốt lại = `8005` + Tuyệt Học.
- Metric live (`KVPV_TH300.dps()`) trên acc 946: `8005` = 34,5B damage/hit trung bình, cao nhất (8003 18,7B, 8002 13,3B, 8001 8,8B, 8004 5,9B). Config client `damageOf` không có 1,3 cho basic; chiêu 130% user nhớ là `4001 Mãng Chàng` (Linh Thú, 130%/5s, do lane `thanThu` cast) — không phải basic player.
- Sửa `08-range-evidence.mjs` (chỉ scope `LINH_LUNG`/`PHU_VAN`, không đụng Thiên Quan):
  - `ensureTianQuanRotation()`: ids = `[8005]`, `tqFive.setTuyetHoc(true)`; early-return so sánh thêm `tuyetHocEnabled===wantTh` và `ids.length===p.ids.length` để không reconfigure mỗi tick.
  - `mapSkillSweep()`: `thuongId` chỉ nhận `8005` khi `towerSingleBasicScope()`; `tuyet` giữ nguyên 1001–1008.
  - `tqTowerSkillScope()` giữ nguyên (không chặn live-token), để Tuyệt Học đi qua `allowed()` và `combat()` hook như cũ.
- Build cuối **`b07bb2f8873b`** (extension `2359f7c34f17`) — bản trung gian `6f68ed9ec109` chỉ có 8005, đã bị thay thế. F5 tab, `KVPV_INIT_ERRORS=0`, inject lại guard Lãnh Địa.
- **Verify live trong `LINH_LUNG` (map 2021)**: `playerSkillIds=[8005,1008..1001]`, `basicRotation=[8005]`, `tianQuanFiveBasics={ids:[8005],tuyetHocEnabled:true,tuyetHocActive:true}`, dist 304. `dps()` 30s: `8005` 228 cast / 20 hit, `1001–1008` có cast; các id `3832/3914/4001` là companion lane, không phải basic player. Thiên Quan / map thường giữ nguyên 5 basic + Tuyệt Học.

### 49. Giảm cast rate + animation factor 10

- User: "nếu 228 cast mà có 20 hit thì nên giảm cast lại", rồi "cho factor animation lên x10 đi".
- Phát hiện `askGap()` dùng `Math.min(KVPV_ASK_GAP_MS, KVPV_FAR_ASK_GAP_MS)` ⇒ `setFarAskGap(120)` **vô tác dụng** vì global vẫn 10. Đổi thành `far` authoritative trong `08-range-evidence.mjs`.
- A/B live trong `THIEN_QUAN` (12s/pha, cùng boss): gap `10` → 561 cast, ~31,1B/s; `40` → 191 cast, ~24,4B/s; `80` → 101 cast, ~30,5B/s; `120` → 65 cast, ~38,1B/s. Chọn **80ms** làm cân bằng: cast giảm ~80%, matched damage không giảm. Đổi `00-skill-pacing.mjs`: `KVPV_FAR_ASK_GAP_MS=10 → 80`; `KVPV_ASK_GAP_MS` ngoài far-ring vẫn 10.
- `50-companion-combat.mjs`: preset `SKILL_PACKAGE.animation.factor 1 → 10` (governor vẫn false). Live `KVPV_COMBAT_VISUAL.status()`: `factor=10`, `requestedFactor=10`, `unlimited=false`, `enabled=true`; `KVPV_SKILL_PACKAGE.status().animation={factor:10,governor:false}`.
- Lưu ý: `reason='visual_owner_KVPV_MOVE_VISUAL99'` nên hook pose của **nhân vật** vẫn thuộc move-visual; factor 10 áp cho pose pet/fuwa/ride (2 companion hook). Không đổi cooldown/damage/RPC.
- Build cuối **`408151b10503`** (extension `3c99d81627f0`), reload, `KVPV_INIT_ERRORS=0`, guard inject lại. Live `LINH_LUNG`: `ask=80`, `effectiveScanMs=80`, `visual.factor=10`. Bản trung gian: `189bf9159f8b` (askGap authoritative), `8f7072924deb` (factor 10).

### 50. Thiên Quan treo cast ở mép 320: radial waypoint rơi vào ranh giới không đi được

- User: "lâu lâu bị treo thiên quan, nhân vật bị đơ không cast". Sample live 24s: `THIEN_QUAN`, `document.hidden=false`, engine chạy (`tick 12–79ms`, `timerActive=true`), nhưng `currentDistance=320` cố định, `castAttempts=23143` không đổi, `lastReason=ring_recovery_in_progress`, mover `ringRecovery=true`, lease `leased_to_range_controller`. Không phải throttle như lần trước.
- Trace `mover.moveTo`: TH300 vẫn gọi radial waypoint về `310` (tọa độ đúng), `KVPV_RANGE_KEEP310` đếm `ringRecoveryPasses`, nhưng client không tạo path (`_fut=1`, `running=true`, path rỗng, vị trí không đổi). Gọi thẳng prototype `moveTo` cũng không đi ⇒ điểm radial `0°` nằm trên ranh giới/khu cấm của map 1006. Thử cùng vòng 310 với lệch góc: `±5°/±10°/±20°` đều đi được, `dist` về 306–318 và cast tự chạy lại (`23143 → 23248`).
- Sửa tối thiểu trong `08-range-evidence.mjs` nhánh ring recovery: giữ cách retry 15/30/45° cho `LINH_LUNG`/`PHU_VAN`; riêng `THIEN_QUAN` chỉ dùng radial `0°` lần đầu, các lần stall sau dùng sóng `±5°, ±10°, ±15°` trên cùng vòng `goal`. Khi vượt 3 retry, TQ quay vòng lại ở retry 1 thay vì `resetRingRecovery()` (reset đưa về radial 0 bị chặn), còn 2 tháp giữ logic cũ. Không bật orbit, không đổi goal/tolerance/far-scope, không thêm module.
- Build **`ee5b33c6ff4c`** (extension `a58e36a91812`), reload cả 2 tab, `KVPV_INIT_ERRORS=0`, inject lại guard Lãnh Địa. Live sau reload: acc `941` vào `THIEN_QUAN`, `casting_native_skill`, dist `315.57`, casts 121, ask 80/eff 80; acc `946` đang `OUTSIDE`. Helper mới: `.kvpv-live/watch-tq-stall.cjs` (sample 1s actor/lý do/tick/cast/mover).

### 51. Vô hạn Thần Thú ưu tiên cao nhất + lịch hồi 2h của tầng 2

- User: "vô hạn thần thú lên ưu tiên cao nhất ... tầng 2 làm đủ 2 Long Phách, 20 Phượng Huyết, 3 boss 900 ... sau boss 900 cần 2 tiếng chờ hồi, Long Phách cũng thế, tạm thời thoát ra rồi đợi có lại thì vào lại".
- `23-beast-island.mjs`:
  - **Ưu tiên**: `hold()` sự kiện không còn ép Beast thoát map/trì hoãn entry khi vẫn còn việc Beast (trong 48/49, quota chưa xong, hoặc chu kỳ 48 sẵn sàng). Bỏ gate `KVPV_QUEST_PRIORITY.blocks('beast_island')`, bỏ gate red-dot ở entry scene 48 và floor 2. Vẫn giữ popup xác nhận, common-scene, death, scene lease và manual entry policy. Status phơi `priority={highest,overEvent,overQuest,overRedDot,redDotWouldBlock}`.
  - **Scene 48**: giữ nguyên chu kỳ 3h, đúng 3 boss rồi tự thoát (code cũ đã đúng, chỉ đổi phần ưu tiên).
  - **Tầng 2**: `bossOrder` đổi từ `800/850/900` (main) và `700/750/750` (clone) thành **`[900,900,900]`** cho cả 3 lần đếm hạn mức. Native chỉ có 1 dòng boss lv900 (`5160005`), nên mỗi lần hạ xong đánh dấu `KVPV_BEAST_BOSS900_RESPAWN_AT_<actor>` = now+2h, chờ collection cùng lượt xong rồi `rqEtScene(0)`; khi hết hạn mới vào lại để hạ tiếp. Không fallback xuống 700/750/800/850.
  - **Long Phách**: tách `LONG_PHACH_TRIAL_MS=60000` (chỉ thời gian thử trong map trước khi thoát) khỏi `LONG_PHACH_RESPAWN_MS=2h` (thời gian chờ vào lại). `markLongPhachWait()` giờ ghi 2h; `longPhachWindow().retryMs=7200000`.
  - Entry tầng 2 chờ cả 2 cửa sổ `longPhachWindow` + `boss900RespawnWait`; lúc vào hợp lệ thì xóa wait boss để lượt mới có thể hạ lv900. Khi đủ 3/3 boss + hết quota thì xóa wait, chuyển `DONE`.
- Build **`f4f7c5f9f399`** (extension `5c1aaff27fef`), reload cả 2 tab, `KVPV_INIT_ERRORS=0`, inject guard Lãnh Địa. Live ngay sau reload: acc `941` đã vào map `2616` (tầng 2), `bossLevel=900`, `bossOrder=[900,900,900]`, `priority.overEvent/overQuest/overRedDot=true`, quota `phoenix 13/20`, `dragon 2/2`, `boss 3/3` còn lại, `retryMs=7200000` cho cả Long Phách lẫn boss 900; acc `946` đang LINH_LUNG nên Beast chờ `scene_reserved` đúng thiết kế.

### 52. Acc phụ áp sát quái khi tự vượt / sau khi thoát far-ring

- User: "actor phụ vượt thiên quan sao cứ áp sát quái để nó đánh chết vậy".
- Sample trực tiếp bằng `.kvpv-live/watch-tq-wave.cjs` bắt đúng khoảnh khắc: `LINH_LUNG → OUTSIDE`, `stage.auto=true`, target mob `occ 110013` ở `dist 68 → 0`, HP `100% → 0%`, `castAttempts` đứng im. Sau đó vào `THIEN_QUAN` với HP 0. Ba nguyên nhân chồng nhau:
  1. Hàng rào giữ 310 trong `08-range-evidence.guardMovement()` và `09-modes.guardEntryMove()` chỉ áp khi `eligible(target)`. Mob wave / mob ngoài cảnh không phải boss được chấp nhận nên native auto được phép chạy vào.
  2. `11-auto-tianquan.autoVuotTick()` chỉ `deny('native_auto_on')` khi ngoài stage, không tắt cờ auto tồn đọng sau khi rời far-ring ⇒ native client tự chase mob. Giờ clear `stage.auto` khi ngoài stage, đã quá 30s từ lần bấm entry gần nhất và `KVPV_DAILY.tuVuotStatus().inStage!==true`; entry còn tươi hoặc đã vào stage thì vẫn giữ.
  3. Ring recovery ở TQ không thoát được `dist=320`: điều kiện phát hiện stall đòi `mover.running()===true`, nhưng native từ chối path nên `running=false`, `ringRecoveryAt` bị reset mỗi tick ⇒ sóng retry góc `±5/10/15°` ở mục 50 không bao giờ chạy. Bỏ điều kiện `running()`, chỉ dùng tiến triển khoảng cách thật so với `moveGoal`.
- Bổ sung: `08-range-evidence.castReady()` cho phép cast vào mob wave trong `THIEN_QUAN` bằng native `isValidRange()` thay vì bắt mob cũng phải nằm ở vòng 310; vẫn không giả tầm, actor vẫn đứng yên.
- Build cuối **`6162bc3e2025`** (extension `35caef0e5961`), reload, `KVPV_INIT_ERRORS=0`, inject guard. Verify 24s trong `THIEN_QUAN`: HP 100% suốt, `dist=307` ổn định, casts `115 → 298`, boss HP giảm, `blockedNativeSteering` chỉ 76→83 (không còn native chase dồn dập). Bản trung gian `f79c6c8686de` (standoff theo stage), `a26b349c4136` (clear auto stale), `c8d1f885e7c9` (clear theo `inStage`).

### 53. Hồi lỗi actor chính ở wave Thiên Quan: chặn chase nhưng quên mở đường cast

- User: "thiên quan actor chính bị lỗi". Sample 16s acc `946`: `THIEN_QUAN`, `wave=3`, `target=null`, `reason=not_tianquan_boss`, `castAttempts=444` đứng im, `blockedNativeSteering` tăng 2230→2425. HP vẫn 100% nhưng wave không tiến triển. Đây là hệ quả của mục 52: mình chặn native chase mob nhưng luồng scan vẫn trả sớm khi `eligible(target)===false`, nên `castReady()` sửa ở mục 52 không bao giờ được gọi.
- Sửa `08-range-evidence.mjs`: tính `stageWave` ngay trước cổng `eligible()` (scope `THIEN_QUAN` inside + target type 1 + không phải boss hợp lệ). Nếu là mob wave thì không `return 'not_tianquan_boss'`; sau khi qua `canFight()` thì dừng path cũ, `resetRingRecovery()`, gọi `fastCast(r)` ngay tại chỗ rồi return. Không chạy radial recovery theo mob, không đẩy actor vào gần; `KVPV_MAP_SKILL_SWEEP` soát lại **không có gate `eligible()`** ở khâu cuối, native `_f7t` + `isValidRange()` vẫn là authority.
- Build **`58f94aad27d0`** (extension `4719d21bfc87`), reload cả 2 tab, `KVPV_INIT_ERRORS=0`, inject guard. Lúc verify acc `946` đã chuyển sang `LINH_LUNG` nên không còn wave để sample; kiểm chứng bằng source + bundle + 20s cast log bình thường ở `LINH_LUNG` (dist 304, casts 56→217, boss HP giảm). Acc `941` cũng bình thường ở `LINH_LUNG`.

### 54. Chốt dứt điểm áp sát quái ở Thiên Quan cho cả 2 actor

- User: "cả 2 actor đều bị áp sát trong thiên quan, tao không muốn bị lỗi này nữa." Có 3 đường vào melee chồng nhau, không chỉ là wave mob như mục 52:
  1. Guard ngoài cảnh chỉ chạy khi `scopedMode` còn sống; watcher map 250 ms lại clear `scopedMode` đúng lúc đổi map/tầng/internal stop. Acc chính từng bị `OUTSIDE` + `mv=user_ui`, target type-1 `dist 36`, HP 98%.
  2. Acc phụ bị dừng ngay tại `dist 0` trong `OUTSIDE` mà **không có moveTo mới** (`blockedNativeSteering` đứng im 267 trong 60s): mob đứng ngay tại chỗ actor / map-exit spawn, nên hàng rào chỉ chặn path mới không cứu được. Target chết rồi hồi lại ở `dist 215`.
  3. Sample cuối của acc chính thấy `reason=centre_tap_out_progress`, `dist 0`: một centre-tap core waypoint cũ được thừa kế khi vào lại `THIEN_QUAN`, đưa actor vào melee trước khi radial exit kịp chạy. Đường này đã lỗi thời dưới policy đứng yên hiện tại.
- Sửa tối thiểu, không thêm module:
  - `08-range-evidence.mjs`: thêm `outsideHold` = `OUTSIDE` + TQ profile `requested` + không có scene owner, đưa vào cổng `guardMovement()` (cùng `stageHold`). `centreTapAllowed()` giờ loại cả `STAGE_KIND` (Thiên Quan) bên cạnh `LINH_LUNG`/`PHU_VAN`; `centreTapTick()` retire ngay waypoint thừa kế và ghi `lastReason='centre_tap_gated'`.
  - `09-modes.mjs`: cùng `outsideHold` trong `guardEntryMove()` nhưng **bỏ dependency `scopedMode`**, chặn native chase mob type-1 mọi lúc ở outside transit. Nhánh close-range gọi chung `retreatOutsideMob()`. Hàm mới này nằm trong module cũ, chạy từ `syncMap()` 250 ms có sẵn: nếu vẫn `dist<120`, `m.stop()` rồi dùng native `moveTo` (bypass hook) đi radial về `goalFor(scope)` = 310; cooldown 1s; bỏ qua khi user UI, actor chết, có scene owner hoặc KVPV movement đang owning. Status phơi `outsideRetreats`.
- Build trung gian `b7d735df659a` → `78f1d1ae6b7f`/`985f3bd4515e` → chốt **`ae2cba6430d7`** (extension `ed4aa477f8f7`). Reload cả 2 tab, `KVPV_INIT_ERRORS=0`, inject lại guard Lãnh Địa. Không chạy unit test theo lệnh cũ; validate bằng build + source + sample live.
- Verify live dưới `tq.reason=event_hold` (`tiền tuyến 12:00–12:30`), tức đang ở ngoài far-ring nên là ca stress cho outsideHold:
  - Acc `941` (`3495fdcf53b37981`): 60s liên tục `dist=304`, target occ `1420018` type 1 bị hạ HP đến chết rồi hồi `dist=215`; HP dao động 96–100%, `blocked=0`, `outsideRetreats=1`, `centreTap=false`. Không còn đoạn `dist=0`.
  - Acc `946` (`3495fd15a0a1f981`): 60s liên tục `dist=215` cùng target, HP 100%, `blocked=11`, `outsideRetreats=0`, `centreTap=false`; các native chase path bị chặn ghi `TQ-STAND: blocked outside native mob chase`.
  - Cả 2 build `ae2cba6430d7`, `document.hidden=false`, `tq.requested=true`, `KVPV_INIT_ERRORS=0`. Khi TQ mở lại, centre-tap đã bị gate nên không còn đường vào melee từ waypoint cũ; wave mob vẫn cast tại chỗ theo mục 53.

### 55. Hồi cast ngoài cảnh sau khi chặn chase ở mục 54

- User: "nhân vật bị đơ không cast nữa kìa". Không phải timer/throttle: cả 2 tab `hidden=false`, TH300 `timerActive=true`, `tickAge 7–20 ms`, build `ae2cba6430d7`, scene owner null, `tq.reason=event_hold`. TH300 đứng ở `dist=215` với `lastReason=outside_tianquan_native_combat`; bộ cast ngoài cảnh `KVPV_BASIC10` đứng ở `waiting_native_range`, `attempts` không đổi (acc 946 = 210, acc 941 = 0). Companion vẫn đánh nên boss HP vẫn giảm, che dấu việc player không cast.
- Probe: gọi thẳng native prototype `moveTo` về cùng vòng `190` thì `combat.isValidRange()` đổi `false → true`, `basicAttempts 210 → 920` trong 8s, HP 100%. ⇒ Nguyên nhân là `outsideHold` ở mục 54 chặn **mọi** `moveTo` tới mob type-1, kể cả bước radial có giới hạn vào tầm; đồng thời đích lùi 310 đặt actor ngoài tầm native.
- Sửa tối thiểu:
  - `00-skill-pacing.mjs`: 3 hằng dùng chung `KVPV_TQ_OUTSIDE_RANGE_GOAL=190`, `KVPV_TQ_OUTSIDE_RANGE_MAX=230`, `KVPV_TQ_OUTSIDE_MELEE_MIN=120`.
  - `08-range-evidence.mjs` + `09-modes.mjs`: outsideHold chỉ chặn chase dài. Một bước radial được phép khi `d<=230` và (`d<120` hoặc `isValidRange()!==true`), với waypoint bắt buộc nằm trong `[119,231]` từ target. `retreatOutsideMob()` giờ dùng đích 190 cho cả 2 trường hợp (quá gần hoặc ngoài tầm), cooldown 1s. Status thêm `outsideRangeSteps`. Không đổi far-ring 300–310, centre-tap gate, wave-mob cast, cooldown/range/target.
- Build chốt **`7c1ca2c3feb6`** (extension `29bcff0b7494`), reload cả 2 tab, `KVPV_INIT_ERRORS=0`, inject guard Lãnh Địa.
- Verify 30s/acc dưới `event_hold`: cả 2 đứng ổn định `dist=193` qua cả chu kỳ target chết/hồi, HP 96–100%, `basicReason=basic_native_called`, không đoạn nào về melee. Kết quả cuối: acc 946 `basicAttempts=4640`, `steps=5`, `retreats=1`; acc 941 `basicAttempts=3208`, `steps=4`, `retreats=1`; HP boss occ `1420018` giảm từ ~2,0T về ~68B/155B. `KVPV_TH300.castAttempts` vẫn 0/235 vì ngoài cảnh do `12-basic-outside` phát lệnh, không phải TH300 — counter TH300 không còn là thước đo cast ở đây.

### 56. Nới trần bước tầm ngoài map: 230 → 320

- User: "lỗi nhân vật không cast ngoài map". Vẫn build `7c1ca2c3feb6`, không phải throttle (`hidden=false`, timer chạy). Acc `946` map `2101` đang cast bình thường (`basicAttempts=5762`, `basic_native_called`). Acc `941` map `2996` kẹt `dist=268`, `basicReason=waiting_native_range`, player lane `null`, `outsideRangeSteps=1`, `outsideRetreats=9`.
- Nguyên nhân: trần bước ở mục 55 chỉ `230`; target đứng ở `268` — ngoài tầm native nhưng cũng ngoài trần guard — nên `retreatOutsideMob()` không bước vào `190`, còn `approachNormalMap` bị outsideHold chặn. Actor bị kẹt giữa hai cổng, không tiến không lùi nên không cast.
- Probe live: gán `KVPV_TQ_OUTSIDE_RANGE_MAX=320` trên acc `941` ⇒ `dist 268 → 238`, `isValidRange()=true`, `basicAttempts 3604 → 3669` trong 8s, HP 100%. Đổi hằng trong `00-skill-pacing.mjs` từ `230` thành **`320`** (trần far-ring của client); comment cập nhật là "không đuổi target ngoài trần client". `08`/`09` vẫn đọc giá trị chung; không sửa logic hai guard.
- Build chốt **`331bd886d31d`** (extension `757afc5ec793`), reload cả 2 tab, `KVPV_INIT_ERRORS=0`, inject guard Lãnh Địa.
- Verify 20s/acc: acc `946` đi `LINH_LUNG → OUTSIDE → LINH_LUNG`, kết thúc `OUTSIDE dist=145`, `basicAttempts=469`, `basicReason=basic_native_called`, `thCasts=496`; acc `941` giữ `THIEN_QUAN dist=315`, cast `180 → 343`, HP 100%. Cả 2 có band `[120,190,320]`. Có vài sample `OUTSIDE dist=23/112` nhưng `mv=user_ui` (người dùng đang thao tác) — guard cố ý bỏ qua user UI; automation không tự chạy vào đó và khi tự điều khiển thì giữ `dist=309/145`.

### 57. Chốt "vẫn kẹt": move-attack self-lease giành lại vòng 310 trong OUTSIDE

- User vẫn báo kẹt sau build `ac425e697c38`. Sample 120s/2 acc với bộ lọc `OUTSIDE + TQ requested + không scene owner + isValidRange()===false + KVPV_BASIC10.reason=waiting_native_range` bắt **BAD** ở cả 2 acc: map `2990` và `1001`, `dist 314 → 304 → 309`, `basicAttempts` đứng im (`554→563`, `586`), `outsideRangeSteps` tăng đều, `mv` lần lượt `reanchor`, `spot_sampling`, `spot_approach_best`, `normal_map_approaching`, `owner` bật/tắt.
- Nguyên nhân cuối không phải góc waypoint (đã sửa ở bản trung gian `27b19cfcf4f7`) cũng không phải `12-basic-outside` kéo về 310 (đã sửa ở `ac425e697c38`): **`KVPV_MOVE_ATTACK` vẫn self-lease ở scope OUTSIDE** (không phải far-ring, nên `maStillScope=''`), chạy smart-spot về `ma.goal=310`. Guard `09-modes` bước về 190 → move-attack reanchor về 310 → guard bước lại → `isValidRange()` không kịp thành true, `attempts` đứng yên.
- Sửa tối thiểu, không thêm module, không bật orbit:
  - `00-skill-pacing.mjs`: `maGate()` nhận cùng điều kiện outsideHold (`OUTSIDE` + `KVPV_TQ_AUTO_CONTROL.requested` + không scene owner), gọi `maOwner(false)`, tắt `spots.holding`, trả `tq_transit_hold`. Thêm counter `skips.tq_transit_hold` + diagnosis tiếng Việt.
  - `12-basic-outside.mjs`: khi `tqTransit`, bỏ không gọi `KVPV_MOVE_ATTACK.owner(true,ring)` ở `approachNormalMap()` — controller ngoài cảnh không được tự nhận lease nữa.
  - Giữ nguyên sóng góc `[0,20,-20,10,-10]` và goal chung `190` của 2 bản trước.
- Build chốt **`ff6f878ae776`** (extension `7fb09eba3733`). Reload 2 tab; vì tab mới không tự attach, gọi `attach(<tabId>)` trong đúng service worker của từng profile (`457185249` / `457185177`, **tabId phải là số**), rồi inject lại `KVPV_CHAN_NHAY_TANG_LANH_DIA.js`. `KVPV_INIT_ERRORS=0` cả 2 acc.
- Verify 120s/2 acc sau build chốt: `TOTAL_BAD=0`. Acc `946` có đoạn `OUTSIDE dist=195`, `isValidRange=true`, `basicReason=basic_native_called`, `basicAttempts 105 → 473`, `mv=tq_transit_hold`, `owner=false`; rồi về `LINH_LUNG`, `thCasts 975 → 1074`. Acc `941` giữ `THIEN_QUAN`, `thCasts 387 → 1298`. Không còn dao động `190 ↔ 309`, không còn `waiting_native_range` kéo dài. Helper sample tạm chạy inline qua CDP (không thêm file mới).

### 58. Chốt hẳn: tầm cast ngoài map lấy theo từng mob, không dùng 190 cố định

- User: "thế quái nào vẫn bị kẹt, sửa 1 lần đừng bao giờ sửa lại nữa". Lần này bắt đúng trạng thái đang kẹt thay vì thêm retry: acc `946`, build `ff6f878ae776`, map `1009`, `OUTSIDE`, `tq.requested=true`, không scene owner, target mob `occ 110012`, `dist 181–182`, `isValidRange()=false`, `basicAttempts=1143` đứng im, `outsideRangeSteps=107`, log `TQ-STAND stepped into outside native range:d=181:a=±...` mỗi giây, `mv=tq_transit_hold`. Acc `941` lúc đó đánh `THIEN_QUAN` bình thường.
- Bóc 2 hook range đang chồng nhau (`KVPV_BOSS_POSITION.stop()` rồi `KVPV_RANGE281.stop()`, reload ngay sau) để đọc hàm native thật: `isValidRange()` dùng `_UH.ins.getCfgById(target.occ)[3]` rồi `_XH.testDistance(..., radius)`. `occ 110012` có **radius = 100**, trong khi `combat.validRadius` chỉ là 250 của player. Sweep thực tế `100/120/150/180/210/240/260/280/300/320` đều `false` (sample gần nhất `101` — vừa lệch khỏi radius 100). Vậy goal cố định `190` là sai thiết kế, không phải lỗi góc hay owner. Các mob khác (`110001/110008/110009/110010`) cũng radius 100; boss tháp radius 200–250 nên mới dùng được 190.
- Sửa gốc, một nguồn duy nhất:
  - `00-skill-pacing.mjs` thêm `KVPV_TQ_OUTSIDE_BAND(target)` đọc trực tiếp `_UH` config: `goal = min(190, max(50, radius-12))`, `min = min(120, max(40, goal-25))`, `max = 320`; fallback khi không đọc được config vẫn là `[120,190,320]`.
  - `08-range-evidence.mjs` (guard movement), `09-modes.mjs` (`retreatOutsideMob` + entry hook), `12-basic-outside.mjs` (`approachNormalMap`) cùng đọc helper đó. Bỏ hẳn giả định 190 cố định; không thêm góc retry, không thêm module, không đụng standoff 300–310 trong `THIEN_QUAN`/`LINH_LUNG`/`PHU_VAN`.
- Build chốt **`77b3a7f232ef`** (extension `a1cce7940c09`). Reload cả 2 tab, attach lại đúng tabId số, inject guard Lãnh Địa, `KVPV_INIT_ERRORS=0`. Hook range đã tự cài lại sau reload (không giữ thao tác bóc hook lúc chẩn đoán).
- Acceptance 180s/2 acc: `outsideSamples = 35 / 37`, `stallRuns = 0`. Sample OUTSIDE: `occ 110008 d=80 goal=88 min=63 ok=true reason=skill_native_called`; `occ 110009 d=86 ok=true basic_native_called`; `occ 110001 d=82`, `occ 110010 d=91` đều cast được. Cùng lúc `LINH_LUNG` boss vẫn `goal=190 min=120 dist=304`, không thay đổi. Kết luận: đây là sửa theo dữ liệu config của game, không phải chắp vá thêm điều chỉnh.

### 59. Thiên Quan lỗi do lời mời private boss bị kẹt vĩnh viễn

- User: "thiên quan vẫn đang bị lỗi. check thử xem". Không phải range band như mục 58.
- Acc `941`: `KVPV_TH300.timerActive=false`, `lastReason=priority_private_boss_invitation`, `KVPV_MODE.mode=OFF/autoMaintain=false` từ 14:02. `KVPV_BOSS_TEAM.status().pending` giữ `leader=10228867268946`, `map=2711 level=703 line=1`, `joinSent=true`, `joinAt=1796194961316` (~48 phút trước), dù `getInvitedList(657/307)` đã **rỗng** và leader đang ở `THIEN_QUAN 2996`, không phải map 2711.
- Sample 20s trước sửa: acc `941` OUTSIDE, target mob `occ 110007` ở `dist=0`, HP `99 → 96 → 100 → 0%`, `castAttempts=3463` đứng im, `mv=no_movement_lease`; rồi vào `THIEN_QUAN` lúc HP 0. `KVPV_MODE.stop()` của private-boss đã làm tắt timer `09-modes`, nên `retreatOutsideMob()` không còn chạy để đẩy actor ra khỏi melee.
- Acc `946`: lúc đầu `target=null`, `not_tianquan_boss`, `FAR-TARGET-SEARCH` mỗi giây. Kiểm tra `getRoles()` thấy boss thật `occ 228900` hp đầy tại `dist=318`, radius 280. `selectTar(1,-1)` sau đó chọn được; casts `10066 → 10690`, HP 100% — đây là đoạn chờ boss spawn, không phải lỗi cần sửa.
- Gốc: `47-boss-team.mjs` tạo `S.pending` nhưng **không có TTL**. `restore()` return ngay khi `S.pending` còn, nên lời mời bị bỏ rơi vẫn giữ `KVPV_MODE` OFF vô hạn; `S.locks` cũng chặn key accept đó.
- Sửa tối thiểu trong module cũ: `PENDING_TTL_MS=120000`; lúc tạo pending ghi `at:Date.now()`; đầu `tick()` nếu `max(at,joinAt,inviteAt)` cũ quá 2 phút thì xóa lock `accept/<map>/<level>/<line>/<team>`, xóa pending, release lease `boss-private-invite`, gọi `restore()`, rồi nếu TQ profile vẫn `requested` và không có event hold thì bật lại `stage.auto` + `KVPV_MODE.armTianQuan()`.
- Build chốt **`a660b11b775a`** (extension `1581e8de5db5`). Reload 2 tab, attach, inject guard, `KVPV_INIT_ERRORS=0`. Sau reload: pending `null`, reason `waiting_verified_main_clone_invitation`, `mode=BOSS_TH300_SCAN`, `autoMaintain=true`, TH timer chạy.
- Verify 30s/acc: acc `941` `LINH_LUNG dist=304`, HP 100%, casts `201 → 377`; acc `946` `THIEN_QUAN dist=306`, HP 84 → 100%, casts `390 → 629`. Không còn `dist=0`, không còn `priority_private_boss_invitation` kẹt. Standoff 300–310 và target logic giữ nguyên.

### 60. Bấm tự vượt quá sớm làm mất boss Thiên Quan

- User: "khi đánh xong 3 bãi quái thì bấm tự vượt, nhưng vì tool bấm quá nhanh nên không hiện boss ra làm kẹt nhân vật, cái tao nói đang ở thiên quan".
- Đọc native client `client-files-game/a4ddb0f4-...js`: `_pwh.ins.auto` setter và `curWare` setter đều gọi `_Eit()`; hàm này `challenge(cfg[0])` ngay khi `auto===true && curWare===cfg[2]`. Tool cũ trong `11-auto-tianquan.mjs` ghi `m.auto=true` ngay khi `tuVuotWaveReady(wave,needed)` (3 wave) ⇒ challenge chạy cùng tick boss chưa kịp spawn, server không tạo mục tiêu → nhân vật đứng im (`wave=3`, `target=null`, `not_tianquan_boss`).
- Sửa trong module có sẵn, không thêm module: `11-auto-tianquan.mjs` dùng `stageGate(owner,true)` cho đường in-stage với cửa chờ `AUTO_VUOT_SETTLE_MS=5000` (override live `window.__KVPV_TQ_AUTO_VUOT_SETTLE_MS`), khởi động lại bộ đếm khi đổi `curLv`/`curWare`. **Không phân loại boss theo occ**: user yêu cầu áp cho toàn bộ boss và quái, nên bỏ hẳn cờ `bossPresent()` thử nghiệm; chỉ delay thuần trước mỗi lần bấm. Đường vào stage từ common map vẫn bấm ngay như cũ; cờ auto chỉ dùng để vào map được disarm ngay sau khi vào (`entryArmed`) để không cháy nhầm ở wave cuối.
- `00-thienquan-scope.mjs`: không đổi (bản thử `bossPresent()` đã gỡ bỏ hoàn toàn: quét theo type nhầm mob wave thành boss, quét theo occ thì bỏ sót boss đổi occ). Không thêm API mới.
- `KVPV_TQ_AUTO_CONTROL.status()` bổ sung `settleMs`, `settleInMs`; reason mới `waiting_target_spawn`, `entry_auto_disarmed`. `stop()`/rời stage reset bộ đếm. Build trung gian **`9d25b80f87fd`** (extension `0cd7fe3ab951`), 127 module, syntax OK; chưa verify live vì user không yêu cầu mở game.
- User bổ sung "các map khác cũng bị" ⇒ đưa cửa chờ thành **dùng chung cho mọi map**: `03-daily-core.mjs` export `TU_VUOT_SETTLE_MS=5000`, `tuVuotSettleElapsed(level,wave)` và `tuVuotSettleClear()`; `tuVuotIdle()` của `03-daily-core` và `04-engine` đều gọi trước khi ghi `m.auto=true`; `11-auto-tianquan` dùng cùng helper cho cả entry lẫn in-stage và mở rộng in-stage sang cả 3 far-ring (`THIEN_QUAN`/`LINH_LUNG`/`PHU_VAN`, dùng chung `FAR_SCOPES` với rearm). Stamp nằm ở `window.__KVPV_AUTO_VUOT_READY_KEY/_AT`, reset sau mỗi lần bấm và khi `stop()`.
- Nếu spawn chậm hơn 5s, đặt `window.__KVPV_TQ_AUTO_VUOT_SETTLE_MS=8000` trên từng tab, không rebuild.
- Build chốt **`143be17351de`** (extension `257cadbd4147`), 127 module, syntax OK; vẫn chưa verify live.

### 61. Kẹt nhân vật ở mọi map: chặn bước đi vì giới hạn khoảng cách hiện tại

- User: "sửa lỗi mắc kẹt nhân vật ở mọi map". Sample live acc `946`: map `2518`, `scope=OUTSIDE`, target `occ 4241027` type 1 hp đầy, `dist=471`, `isValidRange=false`, `positioning=true`, `blockedNativeSteering` tăng, `castAttempts` đứng. `KVPV_TQ_OUTSIDE_BAND` trả `goal=188 min=120 max=320` (radius native 200).
- Gốc: cả `08-range-evidence.guardMovement` lẫn `09-modes.guardEntryMove/retreatOutsideMob` chỉ cho phép bước vào band khi **khoảng cách hiện tại** `d<=band.max (320)`. Mục tiêu spawn ở 471 ⇒ mọi `moveTo` về đích hợp lệ 188 bị chặn, actor đứng yên. Đây không phải lỗi cast/range mà là lỗi guard.
- Sửa tối thiểu trong 2 module cũ: bỏ điều kiện `d<=max` ở cả 3 chỗ; **waypoint vẫn bị kẹp trong `[min-1,max+1]`**, nên chỉ cho phép tiến có giới hạn tới goal của chính target, không phải native chase. Mở rộng `outsideHold` và `retreatOutsideMob()` từ riêng TQ profile sang `(tq.requested===true || KVPV_TH300_RUNNING===true)` để áp cho mọi map có combat đang chạy. Không đổi standoff 300–310, band goal/min theo radius, cooldown 1s hay góc retry.
- Build trung gian **`0963f00ae9e1`** (extension `57da0a84d6f6`), commit `42a7fcf`: reload 2 tab, acc `946` `LINH_LUNG dist=304` và `941 OUTSIDE` casts tăng — hết kẹt path.
- **User chốt lại phạm vi**: "chỉ giữ khoảng cách đối với 3 map Thiên Quan, Linh Lung, Phù Văn. Các map khác thì áp sát đánh vẫn oke." Vì vậy gỡ hẳn `outsideHold`/`outsideStep`/`retreatOutsideMob()` khỏi `08`/`09`: map ngoài far-ring không còn bị chặn steering, native tự áp sát. `stageHold` ở `08` đổi từ riêng `THIEN_QUAN` sang cả 3 far-ring; `09` dùng `farStandStill` cho cùng 3 map. `12-basic-outside.approachNormalMap()` dùng goal `188`/radius của target cho mọi map không far-ring (bỏ điều kiện `tqTransit`); far-ring vẫn 310. Status `09` giữ shape cũ với counter outside = 0.
- Build chốt **`97c3c6294c33`** (extension `c045a7a0f5f0`), commit `debf00c`. Reload 2 tab, build khớp; chờ target để verify xa hơn.
