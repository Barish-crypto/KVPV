# KVPV — MINIMAL FIX PLAN (PROPOSAL ONLY — NOT IMPLEMENTED)

> Trạng thái: **CHƯA ĐƯỢC PHÊ DUYỆT**. Không source production, bundle, priority, lane, API hay timer nào bị thay đổi trong giai đoạn điều tra.
>
> Nguyên tắc: một guard / một cleanup / một lifecycle check tại đúng chỗ. Không thêm module, manager, token system, retry layer hay scheduler mới. Không đổi sender name, priority, TTL, settle, event contract, thứ tự manifest hay hành vi gameplay.
>
> Sau khi người dùng phê duyệt từng hạng mục: sửa → `npm run build` → review source/bundle → **commit ngay** (theo rule dự án), không push.

---

## 1. Thứ tự triển khai đề xuất

| Ưu tiên | ID | File:line | Lỗi | Rủi ro regression |
|---|---|---|---|---|
| **P0** | F-01 | `04-engine.mjs:32992-33012` | `ST.busy` kẹt vĩnh viễn nếu getter native ném trước `try` | THẤP |
| **P0** | F-02 | `08-range-evidence.mjs:3703/3705` | `KVPV_TH300_RUNNING=true` trước khi throw | THẤP-TRUNG BÌNH |
| **P0** | F-03 | `43-context-brain.mjs:20-24` | Timer/profile instance thứ hai sau live patch | TRUNG BÌNH |
| **P1** | F-04 | `31-map-task-radar.mjs:316` | `R.key` latch dù `no_verified_executor` | THẤP |
| **P1** | F-05 | `11-auto-tianquan.mjs:18-30`, `17-linh-lung-th.mjs:36-44` | `initialize()` lặp không dừng instance cũ | TRUNG BÌNH |
| **P1** | F-06 | `08-range-evidence.mjs:3811/3915/3935` | Nhả movement lane trước khi `moveTo` native kết thúc | CAO — cần trace |
| **P2** | F-07 | `02-scene.mjs:110/125` | `previous` đọc trước prune → `firstSeen` stale | TRUNG BÌNH |
| **P2** | F-08 | `02-scene.mjs:112/127` | Claim thất bại vẫn để candidate | TRUNG BÌNH |
| **P2** | F-09 | `09-range-keeper310.mjs:93` | Withdraw chết, sender không tồn tại | THẤP |
| **P2** | F-10 | `81-tranh-ba-tu-phuong-pvp.mjs:147/163-165/188` | Cleanup priority-100 không unconditional | TRUNG BÌNH |
| **P2** | F-11 | `84-basic310-universal.mjs:92`, `71-kiem-khieu-basic.mjs:210` | `scheduleTick()` có thể mất re-arm | TRUNG BÌNH |
| **P3** | F-12 | `16-phu-van-th.mjs:49-50`, `25-rune-boss.mjs:133-134`, `17:51-59` | Hook array push không dedupe | THẤP |
| **P3** | F-13 | `31-four-async-scans.mjs:186/191-193` | `pending` sống sau execute error | CAO nếu clear nhầm |

Không đưa vào plan: token dispatcher, đổi `forceClaim()` backdate, đổi priority, route movement của `23/85/86` qua lane mới, đổi `PLAYER_ASK_*`, đổi `KVPV_MODE`, xoá module.

---

## 2. Chi tiết từng hạng mục

### F-01 — P0 — Đưa toàn bộ pre-`try` vào `try`

- **File/line:** `esm/modules/04-engine.mjs:32992-33012`. Caller `tick()` `:33108` dùng `void execute(op)`.
- **Vấn đề:** `ST.busy=true :32992`; `bag() :32994` và `b.getItemCountById?.(op.result) :32996` nằm trước `try :33012`. Một throw tại `:32994/:32996` bỏ qua `finally :33034`, `ST.busy` giữ `true`, mọi tick sau return tại `:32990`.
- **Thay đổi nhỏ nhất:** chuyển dấu `try{` từ `:33012` lên ngay sau `ST.busy=true;` ở `:32992`; giữ nguyên `catch(e){halt(k,e);}` và `finally{ST.pending=null;ST.busy=false;}`. Thứ tự câu lệnh không đổi.
- **Module bị ảnh hưởng:** chỉ controller item/holy/pet trong `04-engine`; không đụng dispatcher/combat.
- **Regression:** THẤP. `halt()` được gọi thêm cho lỗi getter thay vì promise reject không được xử lý; đây là hành vi mong đợi.
- **Test trước/sau:** trước: `RC-08-STATIC` + `T-01` PASS mô tả lỗi. Sau: `RC-08-STATIC` phải **FAIL** (vì `try` đã được chuyển lên trước `bag()`), `T-01` vẫn PASS như baseline kiểm soát; review `04-engine:32986-33036`; `npm run build`.
- **Rollback:** trả `try{` về vị trí cũ `:33012`.

### F-02 — P0 — Gán flag TH300 sau khi validate

- **File/line:** `esm/modules/08-range-evidence.mjs:3703` và `:3705`.
- **Vấn đề:** `W.KVPV_TH300_RUNNING=true` gán trước `if(CFG.goal>600)throw`. Reader `71:231` và `84:80` tự yield theo flag → hai module tưởng owner còn sống dù start thất bại.
- **Thay đổi nhỏ nhất:** đổi chỗ hai dòng: kiểm tra `CFG.goal>600` trước, gán `true` sau.
- **Module bị ảnh hưởng:** `71-kiem-khieu-basic`, `84-basic310-universal`, watchdog `09-modes`.
- **Regression:** THẤP-TRUNG BÌNH. Một caller đọc flag ngay trong lúc `start()` throw sẽ thấy `false` thay vì `true` — đúng với thực tế.
- **Test trước/sau:** trước: `T-08` PASS. Sau: `T-08` vẫn PASS như baseline (model cố tình giữ cấu trúc cũ); thêm source assertion mới cho thứ tự `throw` trước `flag=true`; review `08:3700-3711`; build.
- **Rollback:** đảo lại hai dòng.

### F-03 — P0 — Dừng instance `43-context-brain` cũ trong `initialize()`

- **File/line:** `esm/modules/43-context-brain.mjs:20-24` (trước IIFE tại `:24`), timer `:128`, global `:320-323`.
- **Vấn đề:** `43` là bootstrap (`esm/manifest.json:31`, `live/runtime-bundles.cjs:24-25/85/102`) nên live patch chạy `initialize()` lại; state `autoPve` mới `:33`, timer mới `:128` nhưng timer cũ không bị clear. Callback cũ ghi profile/state chung.
- **Thay đổi nhỏ nhất:** ngay trong `initialize()`, trước IIFE, thêm `const old=globalThis.KVPV_CONTEXT_BRAIN; old?.stopAutoPve?.();` (dùng API đã có tại `:321`, không tạo helper/handler mới).
- **Module bị ảnh hưởng:** `43-context-brain`; gián tiếp `KVPV_DAILY.tuVuotStart/Stop` qua `stopAutoPve():139-152`.
- **Regression:** TRUNG BÌNH. `stopAutoPve()` có thể gọi `tuVuotStop()` nếu `ownedStage=true` (`:145-149`); patch sẽ tắt PvE một nhịp rồi `initializeAutoPve():323` bật lại. Cần xác nhận đây là hành vi mong muốn trước khi apply.
- **Test trước/sau:** trước: `LIFE-STATIC-1/3/4` + `T-06` PASS. Sau: `LIFE-STATIC-1` phải **FAIL** (đã có `old.stopAutoPve`), `T-06` vẫn PASS như control; review source + build.
- **Rollback:** xoá hai dòng vừa thêm.

### F-04 — P1 — Chỉ latch `R.key` khi có executor thật

- **File/line:** `esm/modules/31-map-task-radar.mjs:314-318`, đặc biệt `:316`; nguồn kết quả `runGeneric :265-280`, reason `no_verified_executor :278`.
- **Vấn đề:** `R.key=key` vô điều kiện, kể cả `result.action==='none'`; tick sau gặp `:299-300` → `already_entered` đến đổi map/force.
- **Thay đổi nhỏ nhất:** tại `:316`, chỉ gán `R.key=key` khi `result?.action!=='none'` (giữ nguyên `R.route`, `R.lastAt`, `R.reason`, `routerNote`). Không thêm timer/retry.
- **Module bị ảnh hưởng:** `31-map-task-radar`; `31-four-async-scans.refreshOpportunities` vẫn được gọi bình thường từ `:275-276`.
- **Regression:** THẤP. Radar sẽ thử lại `generic_sync` trên cùng map cho đến khi có executor — đúng ý định của `no_verified_executor`.
- **Test trước/sau:** trước: `RC-04-STATIC` + `T-05` PASS. Sau: `RC-04-STATIC` phải **FAIL**; `T-05` vẫn PASS như control; review `:265-322`; build.
- **Rollback:** trả `:316` về gán vô điều kiện.

### F-05 — P1 — `old.stop()` cho 11/17 (chỉ khi init lặp có thật)

- **File/line:** `esm/modules/11-auto-tianquan.mjs:18-30/164-165`; `esm/modules/17-linh-lung-th.mjs:36-44/158`.
- **Vấn đề:** `initialize()` lặp tạo state closure mới và arm timer/hook mới; closure cũ vẫn chạy. **Lưu ý quan trọng:** live patch thường **không** gọi lại `initialize()` của 2 module này (selectable, `72:280-288`), nên đây không phải nguyên nhân patch bị orphan; chỉ áp dụng nếu có bằng chứng installer được gọi lại.
- **Thay đổi nhỏ nhất:** trong mỗi `initialize()`, trước IIFE, capture API global hiện có và gọi `stop()` của nó (`W.KVPV_TQ_AUTO_CONTROL?.stop?.()`, `W.KVPV_LINHLUNG_TH?.stop?.()`). Không thêm stop-list mới vào `build.cjs`.
- **Module bị ảnh hưởng:** `11` rearm logic `:145-162`; `17` focus hook `:49-66`.
- **Regression:** TRUNG BÌNH. `17.stop()` gọi `syncMap()` `:105` có thể dừng owner khác; cần xác nhận profile `Chỉ TQ` không bị ảnh hưởng.
- **Test trước/sau:** trước: `LIFE-STATIC-4/5` + `T-06` PASS. Sau: source assertion mới cho `old.stop`; `T-06` control; review; build.
- **Rollback:** xoá capture + call trong từng module.

### F-06 — P1 (có điều kiện) — Movement lane nhả sớm

- **File/line:** `esm/modules/08-range-evidence.mjs:3785→3797→3811`, `:3909→3914→3915`, `:3925→3932→3935`; thời lượng native `:3824` (1800/2200ms); guard hiện có `KVPV_MOVE_ATTACK` tại `00-skill-pacing.mjs:799-802` (`ringRecovery/centerTap/owning`).
- **Vấn đề:** lane movement rảnh trong khi `moveTo` native vẫn chạy; sender khác (`84:125`, `71:222`, `09-combat:261`) có thể chiếm sau 250ms (test `D-07` PASS).
- **Thay đổi nhỏ nhất KHÔNG ĐỀ XUẤT NGAY:** giữ lane tới khi move kết thúc cần poll/timer mới hoặc callback native chưa tồn tại; thêm guard ở 3 caller khác phá nguyên tắc minimal và có thể làm stall far-ring recovery. Cần trace runtime (thời điểm `moveTo` callback/arrival) trước khi chọn một trong hai.
- **Regression:** CAO nếu làm sai: far-ring recovery bị chặn, actor đứng ngoài band 300..310.
- **Test trước/sau:** trước: `D-07` PASS. Sau (nếu được authorize): `D-07` phải đổi kỳ vọng theo contract move-completion mới; review `08:3780-3835`; build.
- **Rollback:** khôi phục `withdraw` ngay như hiện tại.

### F-07 — P2 — Prune trước khi đọc `previous`

- **File/line:** `02-scene.mjs:94-102` (`select` prune `:95-96`), `:110-111`, `:125-126`.
- **Vấn đề:** `previous` đọc trước `select()`؛ candidate hết hạn vẫn tồn tại và `firstSeen` cũ thắng sender đang sống (`D-02` PASS).
- **Thay đổi nhỏ nhất:** gọi prune của `select()` trước dòng `const previous=...` trong `claim()` và `forceClaim()` (dùng lại logic prune hiện có, không util mới).
- **Module bị ảnh hưởng:** mọi sender; watchdog `09-modes:679-695`.
- **Regression:** TRUNG BÌNH. Sender reconnect mất ưu tiên lịch sử và phải settle lại — có thể là thay đổi hành vi arbitration, cần phê duyệt riêng.
- **Test trước/sau:** trước: `D-02` PASS, control PASS. Sau: `D-02` phải **FAIL** trên nhánh stale; review `02-scene:74-162`; build.
- **Rollback:** trả lại thứ tự `previous → set → select`.

### F-08 — P2 — Xoá candidate khi verdict `false` và candidate vừa được tạo

- **File/line:** `02-scene.mjs:112`, `:127`.
- **Vấn đề:** failed claim vẫn để lại candidate (`D-05` PASS), góp phần starvation.
- **Thay đổi nhỏ nhất:** khi verdict `false`, xoá candidate **chỉ nếu** trước lời gọi không có candidate sống của cùng sender (phân biệt "mới tạo" vs "refresh lease"). Dùng biến local đã có, không thêm registry.
- **Module bị ảnh hưởng:** tất cả claim-only sender.
- **Regression:** TRUNG BÌNH. Điều kiện "mới vs refresh" sai có thể xoá lease hợp lệ. Không apply cùng lúc F-07 nếu chưa tách được hai hiệu ứng.
- **Test trước/sau:** `D-05` trước PASS / sau phải FAIL; `D-01/D-03` làm control; review; build.
- **Rollback:** bỏ conditional delete.

### F-09 — P2 — Bỏ withdraw chết

- **File/line:** `esm/modules/09-range-keeper310.mjs:93` (10 call sites theo audit trước).
- **Vấn đề:** không có `claim()/forceClaim()` nào dùng sender `09-range-keeper310`; `withdraw` trả `false` (`D-06` PASS).
- **Thay đổi nhỏ nhất:** xoá hàm `withdrawDispatch()` và các lời gọi; **cần chứng minh lại** bằng grep sender trong toàn `esm/` trước khi xoá (theo strict minimal code policy).
- **Module bị ảnh hưởng:** chỉ `09-range-keeper310`.
- **Regression:** THẤP; hàm chỉ ghi `S.error` khi thất bại.
- **Test:** `D-06` control; source review; build.
- **Rollback:** khôi phục hàm và call sites từ commit trước.

### F-10 — P2 — Hoàn tất cleanup của `81`

- **File/line:** `esm/modules/81-tranh-ba-tu-phuong-pvp.mjs:147` (`releaseDispatch`), path `:163-165` (claim-fail) và `:188` (cast thành công).
- **Vấn đề:** sender prio 100 giữ candidate qua hai path trên.
- **Thay đổi nhỏ nhất:** gọi helper `releaseDispatch()` hiện có ở đúng hai exit; không helper mới.
- **Regression:** TRUNG BÌNH: nhả lane ngay sau cast có thể cho sender khác vào cùng tick; kiểm tra `KVPV_PLAYER_ASK_AT` trước khi apply.
- **Test:** `D-01/D-05` control; source review; build. Rollback: xoá 2 call.

### F-11 — P2 — Re-arm `scheduleTick`

- **File/line:** `84-basic310-universal.mjs:92`, `71-kiem-khieu-basic.mjs:210`.
- **Vấn đề:** `if(S.timer===null||S.pollMs===ms)return` khiến timer bị cancel rồi không được tạo lại nếu `pollMs` vẫn bằng `ms`.
- **Thay đổi nhỏ nhất:** trong nhánh `S.timer===null`, không return sớm do `S.pollMs===ms` (tách điều kiện thành 2 nhánh trong cùng dòng/hàm hiện có).
- **Regression:** TRUNG BÌNH: có thể đổi tần suất poll trong một số transition; cần review các caller `scheduleTick()`.
- **Test:** source assertion mới + review; build. Rollback: khôi phục điều kiện.

### F-12 — P3 — Dedupe focus hook

- **File/line:** `16-phu-van-th.mjs:49-50`, `25-rune-boss.mjs:133-134`, `17-linh-lung-th.mjs:51-59`; reader `00-far-scope.mjs:347-348`.
- **Vấn đề:** push không kiểm tra identity; init lặp để hook cũ lại trong array.
- **Thay đổi nhỏ nhất:** trước mỗi `push`, kiểm tra `hooks.indexOf(fn)===-1` bằng hook đã tồn tại trong closure; không thêm registry.
- **Regression:** THẤP. Rollback: xoá điều kiện.

### F-13 — P3 — `pending` sau execute error (KHÔNG sửa ngay)

- **File/line:** `31-four-async-scans.mjs:185-193`, comment `:185` "never replay unknown result".
- **Vấn đề:** `lane.pending` sống qua throw (`T-03` PASS), nhưng đó là guard chống lặp action khi không biết RPC đã gửi hay chưa.
- **Quyết định:** **giữ nguyên**. Chỉ xem xét clear nếu có contract executor chứng minh throw xảy ra trước RPC. Không phải root cause; là contributing factor có chủ đích.

---

## 3. Test bắt buộc trước và sau mỗi fix

| Fix | Test trước (baseline hiện tại) | Test sau (kỳ vọng) |
|---|---|---|
| F-01 | `RC-08-STATIC` PASS, `T-01` PASS | `RC-08-STATIC` FAIL, `T-01` control PASS |
| F-02 | `T-08` PASS | `T-08` control PASS + assertion thứ tự mới |
| F-03 | `LIFE-STATIC-1/3/4` PASS, `T-06` PASS | `LIFE-STATIC-1` FAIL, `T-06` control PASS |
| F-04 | `RC-04-STATIC` PASS, `T-05` PASS | `RC-04-STATIC` FAIL, `T-05` control PASS |
| F-05 | `LIFE-STATIC-4/5` PASS, `T-06` PASS | assertion `old.stop` mới PASS |
| F-06 | `D-07` PASS | kỳ vọng đổi theo contract move-completion (chưa có) |
| F-07 | `D-02` PASS + control PASS | `D-02` stale branch FAIL |
| F-08 | `D-05` PASS | `D-05` FAIL, `D-01/D-03` control |
| F-09 | `D-06` PASS | control PASS + grep sender = 0 |
| F-10 | `D-01/D-05` control | control PASS + source review |
| F-11 | source review | assertion re-arm mới |
| F-12 | `T-06` control | control PASS + assertion dedupe |

Sau mỗi fix: `npm run build`, review bundle diff chỉ có thay đổi dự kiến, commit ngay trong cùng turn. Không chạy `npm test` / verify / live mode (project rule).

---

## 4. Loại trừ rõ ràng

| Đề xuất cũ | Lý do loại |
|---|---|
| Thêm token/revoke/generation vào dispatcher | Không có async gap production; vi phạm minimal policy |
| Clear `lane.busy` trong `31-four-async-scans.stop()` | `finally:193` của callback cũ sẽ clear busy của instance mới — làm race nặng hơn |
| Clear `lane.pending` trong catch execute | Có thể replay action khi RPC thật đã gửi |
| Thêm 4 module selectable vào `build.cjs` stop-list | Live patch hiện tại cố tình giữ chúng chạy; thêm vào sẽ tắt automation đang chạy |
| Đổi `forceClaim()` backdate / priority / TTL | Thay đổi recovery semantics đã được xác nhận bởi người dùng |
| Route movement `23/85/86` qua movement lane | Risk cao, cần runtime trace; không phải minimal fix |
| Đổi `PLAYER_ASK_*`, `KVPV_MODE`, target selection | Không phải nguyên nhân; pacer/single-writer có chủ đích |

---

## 5. Trạng thái kết thúc

Đây là **đề xuất**. Không có fix nào được áp. Chờ phê duyệt từng hạng mục (đặc biệt F-03, F-06, F-07 có regression risk trung bình-cao) trước khi sửa source.
