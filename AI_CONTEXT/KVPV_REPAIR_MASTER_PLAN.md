# KVPV — FORENSIC CONSOLIDATION & REPAIR MASTER PLAN

> **Trạng thái: READ-ONLY / CHƯA ĐƯỢC PHÊ DUYỆT.**
>
> File này là bản tổng hợp duy nhất từ 4 báo cáo gốc (`KVPV_SHARED_STATE_AUDIT.md`, `KVPV_SCHEDULER_AUDIT.md`, `KVPV_RACE_CONDITION_REPORT.md`, `KVPV_DISPATCHER_TRACE.md`) đã đọc toàn bộ, đối chiếu với source hiện tại và các bản forensic bổ sung (`KVPV_ROOT_CAUSE_MASTER_REPORT.md`, `KVPV_CROSS_MODULE_INTERACTION_MAP.md`, `KVPV_LIFECYCLE_FAILURE_MATRIX.md`, `KVPV_REPRODUCTION_TEST_RESULTS.md`, `KVPV_MINIMAL_FIX_PLAN.md`).
>
> Không sửa source production, không refactor, không xoá module, không đổi API, không chạy patch, không chạy automation trong game. Harness cô lập `tests/forensic/kvpv-forensic-tests.mjs` đã chạy: **28/28 PASS**, không phát lệnh gameplay.
>
> Ngôn ngữ chứng cứ: `NN:` = `esm/modules/NN-*.mjs`. Mọi dòng được kiểm tra ở HEAD `1d4e12b`; `git diff HEAD -- esm build.cjs live runtime-v1.js package.json src` trống.

---

## 1. Executive summary

Không có bằng chứng runtime cho một "nguyên nhân duy nhất". Ở mức source có ba nhóm nguyên nhân độc lập, trong đó **lifecycle/live-patch là ứng viên mạnh nhất cho hiện tượng nhiều chức năng sai cùng lúc**:

1. **Live-patch asymmetry (CONFIRMED source).** `build.cjs:179-187` dừng một danh sách tay; runtime block nạp lại tại `:197/201` và `:211/215`. Chỉ module nằm trong `bootstrap` (`live/runtime-bundles.cjs:24-25/85/102`) được `initialize()` lại. Trong 5 module từng bị nghi vấn, **chỉ `43-context-brain` là bootstrap**; 4 module kia selectable nên `72-desktop-control.mjs:280-288` chỉ install khi API global bị thiếu.
   - `43-context-brain`: timer mới arm ở `:323 → :154-157 → :128` mà timer cũ không bị dừng → **duplicate timer/callback CONFIRMED source**.
   - `11/17/31/00`: instance cũ tiếp tục chạy, code mới không áp dụng → **stale instance CONFIRMED source**, không phải orphan-loop do patch.
2. **Dispatcher cleanup/arbitration (CONFIRMED mechanism, runtime CHƯA XÁC ĐỊNH).** `02-scene.mjs:74-162` là admission gate: candidate ghi trước verdict (`:110-112`, `:125-127`), `firstSeen` sống qua TTL, 14 sender không `withdraw`, `forceClaim` backdate settle `:128`. Reproduce được starvation, stale `firstSeen`, nhiều forceClaim cùng true, context wipe sau admit. **Không có caller production giữ boolean admit qua `await`**, nên command-after-loss chỉ là nguy cơ lý thuyết.
3. **Latch/stuck state (CONFIRMED structural).** `ST.busy` kẹt nếu getter native ném trước `try` (`04-engine.mjs:32992/32994/32996/33012/33034`); `KVPV_TH300_RUNNING` gán `true` trước throw (`08:3703/3705`) làm `71:231`/`84:80` self-yield; `R.key` radar latch dù không có executor (`31-map-radar:278→316→299-300`).

**Thứ tự sửa bắt buộc:** lifecycle/shared-state/cleanup (P0-P1) → dispatcher arbitration (P2) → dedupe hook (P3). Không sửa dispatcher trước khi xử lý lifecycle.

---

## 2. Root cause ranking (Giai đoạn 1)

### 2.1 Bảng xếp hạng

| Rank | ID | Vấn đề | Nhóm phân loại | Confidence | Severity | Bằng chứng runtime |
|---:|---|---|---|---|---|---|
| 1 | RC-A | Live patch tạo timer `43-context-brain` thứ hai, callback cũ ghi state chung | **Root cause** (nguồn) | CONFIRMED | HIGH | CHƯA XÁC ĐỊNH |
| 2 | RC-B | Selectable module giữ instance cũ sau patch; code mới không chạy | **Root cause** (nguồn) | CONFIRMED | HIGH | CHƯA XÁC ĐỊNH |
| 3 | RC-G | Stale `KVPV_TH300_RUNNING` sau start thất bại → 71/84 tự yield | **Root cause** (nguồn) | CONFIRMED | HIGH | CHƯA XÁC ĐỊNH |
| 4 | RC-H | `ST.busy` kẹt vĩnh viễn do throw trước `try` | **Root cause** (cấu trúc) | CONFIRMED | HIGH | CHƯA XÁC ĐỊNH (native throw LIKELY) |
| 5 | RC-I | Radar `R.key` latch sau `no_verified_executor` | **Root cause** (nguồn) | CONFIRMED | MEDIUM | CHƯA XÁC ĐỊNH |
| 6 | RC-C | Dispatcher candidate write-before-verdict + stale `firstSeen` | **Nguyên nhân góp phần** | CONFIRMED đã reproduce | MEDIUM-HIGH | CHƯA XÁC ĐỊNH |
| 7 | RC-D | 14 sender không withdraw → starvation tới TTL | **Nguyên nhân góp phần** | CONFIRMED code | MEDIUM | LIKELY |
| 8 | RC-E | `forceClaim` nhiều sender cùng true, backdate settle | **Nguyên nhân góp phần** | CONFIRMED mechanism | MEDIUM | LIKELY |
| 9 | RC-F | Movement lane nhả trước khi `moveTo` native kết thúc | **Nguyên nhân góp phần** | CONFIRMED source | MEDIUM-HIGH | LIKELY |
| 10 | RC-J | `interrupted`/`pending`/`busy` sống qua await/cancel | **Yếu tố làm nặng** | CONFIRMED mechanism | LOW-MEDIUM | CHƯA XÁC ĐỊNH |
| 11 | CF-1 | `__KVPV_TQ_FOCUS_ON_HOOKS` push không dedupe | **Độc lập** | LIKELY | MEDIUM | CHƯA XÁC ĐỊNH |
| 12 | CF-3 | `scheduleTick()` mất re-arm sau cancel | **Độc lập** | LIKELY | MEDIUM | CHƯA XÁC ĐỊNH |

### 2.2 Phân nhóm theo yêu cầu

**Có quan hệ nhân quả (chain):** RC-C/D (candidate tồn tại → `combat_dispatch_wait`) → `09-modes.mjs:679-695` watchdog withdraw owner thấp + `forceClaim` prio80 → context/target đã đổi (`02-scene:89-92`, `09-modes:413-525`) → RC-B/A lặp lại với closure cũ. Chuỗi này **LIKELY**, chưa có trace sequence number.

**Lỗi độc lập:** RC-H (`04-engine` ST.busy), RC-G (flag TH300), RC-I (radar key), CF-1 (hook array), CF-3 (re-arm). Chúng không cần dispatcher để xảy ra.

**Chỉ nguy cơ lý thuyết (KHÔNG coi là root cause):**
- D-01 command sau ownership loss: không có `await` giữa claim và native command trong mọi path đã trace; chỉ reproduce khi inject await.
- S-04 async overlap trong unified scheduler: `04-engine.mjs:6244` không await callback, nhưng hiện không có callback `.every()` async.
- RC-07 `sendAndWait` ACK không correlate: `04-engine.mjs:31487` bỏ payload; cần event code trùng để khai thác.
- RC-01 stale `interrupted` với adapter async: built-in `31:118-143` đồng bộ; chỉ `registerAdapter:103-107` có thể async.
- Local boost/path sống sau mất lane (`09-combat:186-200`, `71:176-185`, `09-range-keeper:55/94`): source cho phép, chưa có quan sát.
- Stale `combat.target` gây damage sai: `09-combat:273` setTarget không restore, nhưng recheck live tại `:309/314/341`.

**Có thể làm nhiều module sai đồng thời:** RC-A + RC-B + RC-C/D + context invalidation (`02-scene:89-92`, `09-modes:460`). Đây là tổ hợp được xếp cao nhất nhưng vẫn **CHƯA XÁC ĐỊNH ở runtime**.

**Có thể kẹt trạng thái:** RC-H (`ST.busy` vĩnh viễn), RC-G (flag TH300 đến `TH300.stop()`), RC-I (`R.key` đến đổi map/`force:true`), RC-J (`lane.pending` chờ confirm, có hồi).

**Tạo nhiều instance/callback trùng:** RC-A (`43` timer), F-05 rủi ro cho `11/17` khi `initialize()` lặp, CF-1 (hook `16/17/25`), `05-event-manager.mjs:1070/1548` callback chạy sau stop (**cố ý**, `:1265`, không phải duplicate subscription).

**Đã loại bỏ (REJECTED):** orphan loop của `31-map-task-radar` (`31:50` có `old.stop()`), `00-skill-async-observer` (`00:44-45` có `old.stop()`); RC-06 `09-combat-engine` stale snapshot (0 `await`); `KVPV_MODE` multi-writer (single writer, reset `syncMap:460`); "mọi patch chạy lại mọi initializer".

---

## 3. Evidence và source line (Giai đoạn 1)

| Claim | Source (file:line) | Caller → Callee | Class |
|---|---|---|---|
| Dispatcher admission-only, không token/revoke | `02-scene.mjs:74-162`, freeze `:161` | mọi caller → `claim/forceClaim/withdraw/status` | CONFIRMED |
| Context đổi clear mọi lane | `02-scene.mjs:89-92` | `refreshContext()` ← `claim/:109`, `withdraw/:135`, `status/:144` | CONFIRMED |
| Candidate ghi trước verdict | `02-scene.mjs:110-112`, `:125-127` | `claim/forceClaim` → `select:94-102` | CONFIRMED (reproduce D-02/D-05) |
| `forceClaim` backdate settle | `02-scene.mjs:119-130`, đặc biệt `:128` | `08:3785/3909/3925`, `09-modes:694` → dispatcher | CONFIRMED |
| Movement nhả lane sớm | `08:3785→3797→3811`, `:3909→3914→3915`, `:3925→3932→3935`; duration `:3824` | `08.recoverFarRing/centreTap` → `scene.combat.withdraw` → `84:125`/`71:222` claim lại | CONFIRMED source |
| `ST.busy` trước `try` | `04-engine.mjs:32992/32994/32996/33012/33034`, caller `:33108` | `tick()` → `void execute(op)` → native `bag()` | CONFIRMED structural |
| TH300 flag stale | `08:3703` rồi `:3705` throw; reader `71:231`, `84:80` | `TH300.start()` → flag → 71/84 yield | CONFIRMED |
| Radar key latch | `31-map-radar.mjs:278→316→299-300` | `runGeneric()` → `dispatch()` → tick sau | CONFIRMED |
| Four-scans latch | `31-four-async-scans.mjs:152-154/164/179/186/188/191-193/244-245` | `scan()`/`stop()` → `_handoff:258-261` | CONFIRMED mechanism |
| `43` duplicate timer | `build.cjs:179-187/197/201/211/215`; `runtime-bundles.cjs:24-25/85/102`; `43:33/115-128/139-152/320-323`; `manifest.json:31` | patch → `initialize()` → `startAutoPve()` → `setInterval` | CONFIRMED source |
| 4 module không re-init | `72-desktop-control.mjs:280-288/291-317`; `runtime-bundles.cjs:26-29` | `receive()` → `tick()` → `install()` chỉ khi API thiếu | CONFIRMED source |
| Radar/observer đã stop instance cũ | `31:50`, `00:44-45` | `initialize()` → `old.stop()` | REJECTED old claim |
| `09-combat-engine` không có await | `09-combat-engine.mjs:236-381`, grep `await` = 0 | `schedule()` → `void tick()` | REJECTED RC-06 |
| `KVPV_MODE` single writer | `09-modes.mjs:113/390/429/447/460/943/1039/1081/1097`, API freeze `:1113-1115` | `syncMap()` → writer | REJECTED multi-writer |
| 5 writer `PLAYER_ASK_*` | `08:1638/2182/2206/2739`, `09-combat:364/367`, `09-modes:676`, `71:246`, `78:220` | skill pacing modules | CONFIRMED multi-writer, **có chủ đích** |

Kiểm chứng độc lập: `node tests/forensic/kvpv-forensic-tests.mjs` → `TOTAL=28 PASS=28 FAIL=0`. Harness import dispatcher thật với `now/context` mock; phần còn lại là source assertion và model có nhãn `MODEL`/`REAL-SOURCE`.

---

## 4. Cross-module impact (Giai đoạn 1)

```text
build.cjs:179-217 ──re-init chỉ bootstrap──> 43-context-brain (timer cũ + mới)
                 └──giữ API cũ────────────> 11 / 17 / 31 / 00 (stale instance)

09-modes.syncMap:413-525 ──> stopOwners:429/447/460/483 ──> TH300/COMBAT/MODE
02-scene.refreshContext:89-92 ──> lanes.clear() ──> mọi claim settle lại
08-range-evidence:3703 ──> KVPV_TH300_RUNNING ──> 71:231 / 84:80 yield

02-scene.dispatcher ──> 08(80), 09-combat(70), 12(30), 23(85), 50(10),
                        71(100), 76(100), 77/78/80/81(100), 84(60), 85/86(85-90)
09-modes.watchdog:679-695 ──> withdraw(<80) + forceClaim('08-range-evidence',80)
08:3785/3909/3925 ──forceClaim movement(90)──> moveTo ──withdraw ngay──> 84/71/09-combat claim lại

31-map-radar:278→316→299-300 ──> already_entered, chặn route đến đổi map
31-four-scans:186/191-193/244-245 ──> pending/busy sống qua generation
```

**Cặp xung đột cao:** watchdog ↔ claim-only sender (lane), `08` recovery ↔ `84/71/09-combat` (movement), `09-modes.syncMap` ↔ `43` autoPve (stage), `17` focus hook ↔ `00-far-scope`/`16`/`25` (hook array), `31-map-radar` ↔ `31-four-scans` (refreshOpportunities/pending).

---

## 5. Danh sách file cần sửa (Giai đoạn 2)

> Ưu tiên theo yêu cầu: lifecycle/orphan/stale callback/shared state/cleanup **trước** dispatcher.

| Priority | File | Vấn đề | Cách fix tóm tắt | Affected modules | Test | Rollback |
|---|---|---|---|---|---|---|
| **P0-1** | `esm/modules/04-engine.mjs` | `ST.busy` kẹt do throw trước `try` | Chuyển `try{` từ `:33012` lên sau `:32992` | item/holy/pet controller trong 04-engine | `RC-08-STATIC` trước PASS → sau FAIL; `T-01` control; build | Trả `try{` về `:33012` |
| **P0-2** | `esm/modules/08-range-evidence.mjs` | Flag TH300 gán trước validate | Đổi chỗ `:3703` và `:3705` | `71`, `84`, `09-modes` | `T-08` control + assertion thứ tự mới | Đảo lại 2 dòng |
| **P0-3** | `esm/modules/43-context-brain.mjs` | Timer/profile instance thứ 2 sau patch | Trước IIFE `:24`, `const old=globalThis.KVPV_CONTEXT_BRAIN; old?.stopAutoPve?.();` | `43`, `KVPV_DAILY.tuVuotStart/Stop` | `LIFE-STATIC-1/3/4`, `T-06`; sau `LIFE-STATIC-1` FAIL | Xoá 2 dòng |
| **P1-4** | `esm/modules/31-map-task-radar.mjs` | `R.key` latch dù no executor | `:316` chỉ gán key khi `result?.action!=='none'` | radar, `31-four-scans` | `RC-04-STATIC` trước PASS → sau FAIL; `T-05` control | Trả gán vô điều kiện |
| **P1-5** | `esm/modules/11-auto-tianquan.mjs`, `17-linh-lung-th.mjs` | Init lặp không dừng instance cũ | Capture API global rồi `old.stop()` trước IIFE (`:18-30`, `:36-44`) | TQ auto, LL focus hook, `syncMap` | `LIFE-STATIC-4/5`, `T-06`, assertion `old.stop` | Xoá capture/call |
| **P1-6** | `esm/modules/08-range-evidence.mjs` | Movement lane nhả trước move kết thúc | **Chưa sửa**: cần trace arrival/move-complete; không sửa trước khi có bằng chứng | `84:125`, `71:222`, `09-combat:261` | `D-07` làm baseline; sau có contract mới | Giữ `withdraw` ngay |
| **P2-7** | `esm/modules/02-scene.mjs` | `previous` đọc trước prune → stale `firstSeen` | Gọi prune trước `const previous` ở `:110/:125` | tất cả sender, watchdog | `D-02` stale branch trước PASS → sau FAIL | Trả thứ tự |
| **P2-8** | `esm/modules/02-scene.mjs` | Claim thất bại để lại candidate | Xoá candidate khi verdict `false` **và** candidate vừa tạo | tất cả claim-only sender | `D-05` trước PASS → sau FAIL; `D-01/D-03` control | Bỏ conditional delete |
| **P2-9** | `esm/modules/09-range-keeper310.mjs` | Withdraw chết `:93` | Grep chứng minh không sender → xoá hàm + call sites | chỉ keeper | `D-06` control + grep | Khôi phục từ commit |
| **P2-10** | `esm/modules/81-tranh-ba-tu-phuong-pvp.mjs` | Cleanup priority-100 không unconditional | Gọi `releaseDispatch():147` ở `:163-165` và `:188` | PVP lane | `D-01/D-05` control + review | Xoá 2 call |
| **P2-11** | `esm/modules/84-basic310-universal.mjs`, `71-kiem-khieu-basic.mjs` | `scheduleTick()` mất re-arm | Tách điều kiện `S.timer===null` khỏi `S.pollMs===ms` (`:92`, `:210`) | 84/71 poll loops | assertion re-arm mới + review | Khôi phục điều kiện |
| **P3-12** | `esm/modules/16-phu-van-th.mjs`, `25-rune-boss.mjs`, `17-linh-lung-th.mjs` | Hook array đẩy trùng | Kiểm tra `indexOf(hook)===-1` trước `push` | `00-far-scope:347`, focus hooks | `T-06` control + assertion dedupe | Bỏ điều kiện |
| **Không đổi** | `31-four-async-scans.mjs` | `lane.pending` sau execute error | Giữ nguyên: comment `:185` "never replay unknown result" | four-scans | `T-03` control | — |

---

## 6. Minimal patch proposal (chi tiết)

### P0-1 — `04-engine.mjs:32992-33012`
- **Nguyên nhân:** `ST.busy=true :32992`; `bag() :32994` và `b.getItemCountById?.(op.result) :32996` nằm trước `try :33012`; `finally :33034` bị bỏ qua nếu throw; caller `void execute(op) :33108` không catch.
- **Thay đổi nhỏ nhất:** di chuyển dấu `try{` từ `:33012` lên ngay sau `ST.busy=true;`; giữ nguyên thứ tự câu lệnh, `catch(e){halt(k,e);}` và `finally`.
- **Ảnh hưởng:** chỉ controller item/holy/pet; không đụng dispatcher/combat.
- **Regression:** thấp. Lỗi getter giờ đi vào `halt()` thay vì promise reject không xử lý.
- **Test:** trước `RC-08-STATIC` + `T-01` PASS; sau `RC-08-STATIC` FAIL, `T-01` control PASS; review `:32986-33036`; `npm run build`.
- **Rollback:** đưa `try{` về `:33012`.

### P0-2 — `08-range-evidence.mjs:3700-3706`
- **Nguyên nhân:** `W.KVPV_TH300_RUNNING=true :3703` trước `if(CFG.goal>600)throw :3705`; reader `71:231`, `84:80` yield theo flag.
- **Thay đổi nhỏ nhất:** đổi chỗ hai dòng (validate trước, gán sau).
- **Ảnh hưởng:** `71`, `84`, watchdog; flag phản ánh đúng trạng thái owner.
- **Regression:** thấp-trung bình; caller đọc flag trong lúc throw thấy `false` thay vì `true`.
- **Test:** `T-08` control PASS + assertion thứ tự mới; review; build.
- **Rollback:** đảo lại 2 dòng.

### P0-3 — `43-context-brain.mjs:20-24`
- **Nguyên nhân:** bootstrap re-init (`runtime-bundles.cjs:85/102`) tạo `autoPve` mới `:33` và timer mới `:128`; timer cũ không dừng, callback ghi chung `W.KVPV_CONTEXT_BRAIN :320`.
- **Thay đổi nhỏ nhất:** `const old=globalThis.KVPV_CONTEXT_BRAIN; old?.stopAutoPve?.();` ngay trong `initialize()` trước IIFE; dùng API có sẵn `:321`.
- **Ảnh hưởng:** `stopAutoPve():139-152` có thể gọi `tuVuotStop()` nếu `ownedStage` — patch sẽ tắt PvE một nhịp rồi `initializeAutoPve():323` bật lại. Cần xác nhận hành vi này.
- **Regression:** trung bình.
- **Test:** trước `LIFE-STATIC-1/3/4` + `T-06` PASS; sau `LIFE-STATIC-1` FAIL, `T-06` control; build.
- **Rollback:** xoá 2 dòng.

### P1-4 — `31-map-task-radar.mjs:314-318`
- **Nguyên nhân:** `R.key=key :316` vô điều kiện dù `runGeneric` trả `no_verified_executor :278`; tick sau `already_entered :299-300`.
- **Thay đổi nhỏ nhất:** chỉ gán `R.key` khi `result?.action!=='none'`; giữ `R.route/lastAt/reason/routerNote`.
- **Ảnh hưởng:** radar thử lại `generic_sync` trên cùng map; `31-four-scans.refreshOpportunities` vẫn chạy `:275-276`.
- **Regression:** thấp.
- **Test:** `RC-04-STATIC` trước PASS → sau FAIL; `T-05` control; review `:265-322`; build.
- **Rollback:** trả gán vô điều kiện.

### P1-5 — `11-auto-tianquan.mjs:18-30`, `17-linh-lung-th.mjs:36-44`
- **Nguyên nhân:** init lặp tạo state closure mới, arm timer/hook mới; closure cũ không dừng. **Lưu ý:** live patch thường không gọi lại 2 module này, nên đây là fix phòng khi installer chạy lại, không phải sửa orphan-loop do patch.
- **Thay đổi nhỏ nhất:** capture `W.KVPV_TQ_AUTO_CONTROL` / `W.KVPV_LINHLUNG_TH` rồi gọi `stop()` trước IIFE. Không thêm stop-list mới vào `build.cjs`.
- **Ảnh hưởng:** `11` rearm `:145-162`; `17.stop()` gọi `syncMap()` `:105`.
- **Regression:** trung bình; cần kiểm tra profile `Chỉ TQ`.
- **Test:** `LIFE-STATIC-4/5`, `T-06`, assertion `old.stop`; build.
- **Rollback:** xoá capture/call.

### P1-6 — Movement lane (CHỈ CHUẨN BỊ, CHƯA PATCH)
- `08:3785→3797→3811`, `:3909→3914→3915`, `:3925→3932→3935`; native move `1800/2200ms :3824`. `D-07` chứng minh sender khác chiếm lane sau 500ms. Giữ lane tới lúc move xong cần poll/timer mới hoặc callback native chưa tồn tại; thêm guard ở 3 caller khác phá nguyên tắc minimal. **Cần trace arrival/move-complete trước khi chọn hướng sửa.**

### P2-7 / P2-8 — `02-scene.mjs:94-130`
- Prune expired candidate trước khi đọc `previous` trong `claim()`/`forceClaim()`; xoá candidate khi verdict `false` **chỉ nếu** candidate vừa được tạo (không xoá lease đang refresh). Không đổi priority/settle/TTL/forceClaim backdate. Cần phê duyệt riêng vì đổi arbitration timing.

### P2-9 / P2-10 / P2-11 / P3-12
- Xoá withdraw chết sau khi grep chứng minh; hoàn tất `releaseDispatch()` ở 2 exit của `81`; tách điều kiện re-arm trong `84:92`/`71:210`; dedupe hook theo identity. Chi tiết bảng ở mục 5.

### Không làm
- Không clear `lane.busy` trong `31-four-async-scans.stop()`: `finally:193` của callback cũ sẽ clear busy của instance mới.
- Không clear `lane.pending` trong catch execute khi chưa biết RPC đã gửi.
- Không thêm `11/17/31/00` vào `build.cjs` stop-list: live patch hiện tại cố tình giữ chúng chạy.
- Không thêm token/revoke dispatcher, không đổi priority/TTL/settle/forceClaim semantics, không route movement `23/85/86` qua lane mới, không đổi `PLAYER_ASK_*`/target logic.

---

## 7. Regression test plan (Giai đoạn 3)

### 7.1 Hành vi bắt buộc giữ nguyên

| Hệ thống | Invariant phải giữ |
|---|---|
| Boss Scanner | Không RPC/spending/scene exit ngoài luồng đã có; giữ scene gates, `ENTRY_POLICY.manual`, `EVENT_PRIORITY`, host 98 ON, saved `false` wins; boss 48 hold 3h cooldown |
| Target Selection | `selectTar(1,-1)` ≤1/s, không steal target; key `(id,occ)` generation; TQ eligibility theo `(id,occ)`; release HitRun trước khi reselect; watchdog key có `farWatchdogRecoveries` |
| Skill Priority | Giữ `MAP_SKILL_SWEEP(_COMMIT)`, `GAP_SKILL_RETREAT`, `PLAYER_ASK_AT`, `ASK_GAP=50`, TH 12 basics + 5000ms, budgets 12/5/4@15ms, self-invincibility 90/hpPct 35, `allowKNB=false`; không đổi skill id/priority/cooldown |
| Combat Dispatcher | Giữ lanes `player/companion/movement`, priority hiện có, settle 250ms, TTL 1200ms, actorValid immutable owner lock, `scene.combat` API, `forceClaim` emergency semantics; không thêm token |
| Movement & Range Recovery | Band 300..310, TQ 306 / LL-PV 307, stand still; radial recovery 1500ms/eps .001; `09-range-keeper310` không withdraw trong `ringRecovery`; claim movement trước move/boost; `KVPV_TH300.recoverFarRing()` giữ rearm 600ms |
| Companion Combat | Một package `W.KVPV_SKILL_PACKAGE.applyToScope()` từ `50-companion-combat`; lane prio 10; 1039 subscribers (`08:1274`, `50:848`, `00-skill-observer:385`) giữ nguyên contract |
| Mode Watchdog | Guard P0-2 `priority>=80` tại `09-modes:687-688`; `syncMap` reset map/scope/floor `:460`; `thStopping` latch; TH300 start luôn `HITRUN_AUTO.rearm()`; `09-modes` refuse non-TQ |
| Map Task Radar | Read-only, no RPC/spending/scene lease; `suppress/unsuppress`, `needsSameKeyRecovery`, router không giữ timer; `R.key` chỉ latch khi có executor sau fix P1-4 |
| Skill/boss systems hiện có | `91-free-tq-rewards` giữ `_meh` restore, không `pickTpRwd()`; Linh Lung 922 guard 5s; Beast 23 scene 48/49; `KVPV_FOUR_SCANS` allowKNB=false, readOnly policy |

### 7.2 Test bắt buộc

1. Trước mỗi patch: `node tests/forensic/kvpv-forensic-tests.mjs` → 28/28 PASS (baseline).
2. Chạy test đặc thù theo bảng mục 5; kỳ vọng test cũ "phát hiện lỗi" chuyển FAIL sau fix, test control vẫn PASS.
3. `npm run build`; review diff source + bundle chỉ đúng thay đổi dự kiến; không có thay đổi priority/manifest/schema.
4. `git diff --stat -- esm build.cjs live runtime-v1.js package.json src` chỉ chứa file được phê duyệt.
5. Không chạy `npm test`, verify script, live mode hay automation trong game (theo project rule). Không mở browser/game.
6. Commit ngay sau mỗi fix theo rule dự án; message nêu build hash khi có rebuild. Không push.

---

## 8. Rollback plan

- Mỗi fix là một commit riêng, rollback bằng `git revert <hash>` hoặc hoàn nguyên đúng vài dòng theo mục 6. Không rollback hàng loạt.
- Baseline trước fix: HEAD `1d4e12b`, harness 28/28 PASS, `git diff HEAD -- esm build.cjs live runtime-v1.js package.json src` trống.
- Sau rollback: chạy lại harness + `npm run build`; so sánh build hash với commit trước đó; đảm bảo không mất thay đổi của fix khác.
- Với P1-6 (movement) chưa patch nên không có rollback; giữ nguyên `withdraw` ngay tại `08:3811/3915/3935`.
- Với P0-3, nếu `stopAutoPve()` làm tắt PvE ngoài mong muốn: revert 2 dòng, không đổi stop-list `build.cjs`.
- Với P2-7/P2-8, nếu arbitration thay đổi làm `combat_dispatch_wait` tăng: revert từng hạng mục riêng lẻ, không revert dispatcher cùng lúc với fix khác.
- Không xoá module, không xoá global `KVPV_*`, không đổi cấu trúc dữ liệu game khi rollback.

---

## 9. Những điểm chưa đủ bằng chứng

1. **Không có trace game-frame có sequence number** → mọi "CONFIRMED" ở trên là **source-level**, không phải xác nhận đã xảy ra trong session thật.
2. Số timer/listener thực tế sau nhiều lần live patch chưa được đo; chỉ chứng minh được đường source tạo timer thứ hai cho `43`.
3. Không chứng minh được lệnh native được gửi sau khi dispatcher mất ownership; mọi path đã trace đều đồng bộ.
4. Không chứng minh stale `firstSeen` xảy ra trong game; chỉ reproduce bằng dispatcher import thật với clock mock.
5. Không biết getter native trong `04-engine.execute()` có thực sự ném hay không; chỉ chứng minh hậu quả nếu ném.
6. Không có bằng chứng adapter async của `31-four-async-scans.registerAdapter()` đang được dùng trong runtime; RC-01 vẫn POSSIBLE.
7. Không chứng minh ACK event trùng code trong `04-engine.sendAndWait`; RC-07 vẫn POSSIBLE.
8. Không có trace xác nhận hai `moveTo` cùng actor xung đột do `08` nhả movement lane sớm; RC-F vẫn LIKELY.
9. Không đo được duplicate focus hook trong `16/17/25` trong session thật; CF-1 vẫn LIKELY.
10. Không chứng minh `scheduleTick()` mất re-arm trong điều kiện runtime thực; CF-3 vẫn LIKELY.
11. Không có trace target invalidation gây damage sai; `09-combat-engine` recheck live trước cast.

---

## Kết luận bàn giao

Ưu tiên sửa **P0-1 `04-engine.mjs` (ST.busy), P0-2 `08-range-evidence.mjs` (flag TH300), P0-3 `43-context-brain.mjs` (timer trùng)** trước. Tiếp đó P1-4 radar key latch và P1-5 init guard cho `11/17`. **Chưa sửa dispatcher** (`02-scene.mjs`) cho đến khi các bước lifecycle/cleanup được phê duyệt và trace runtime xác nhận starvation. P1-6 movement early-release cần trace move-complete trước khi đụng vào.

Mọi thay đổi ở trên là **đề xuất**. Dừng lại chờ phê duyệt; không fix nào được áp dụng trong giai đoạn này.
