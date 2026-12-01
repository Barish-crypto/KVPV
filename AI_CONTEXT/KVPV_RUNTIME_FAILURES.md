# KVPV — Runtime Failures and Root Cause Entries

> Chế độ: READ-ONLY. Không fix nào được áp dụng. Mỗi entry có đủ: Problem ID, Severity, affected file/function, execution path, evidence, root cause, reproduction, expected, actual, minimal correction, regression risk, classification.

Phân loại bắt buộc:

- `CONFIRMED`: có static evidence trực tiếp trong source hiện tại; đường chạy rõ ràng. Không có nghĩa là đã reproduce trong game-frame thật.
- `STRONGLY SUSPECTED`: code cho phép rõ ràng nhưng cần fixture runtime để chứng minh tần suất/điều kiện.
- `HYPOTHESIS`: code smell hoặc điều kiện biên; chưa có evidence đủ.

---

## F-01 — Stale TH300 running flag after failed start

1. **Problem ID:** F-01
2. **Severity:** HIGH
3. **Affected file/function:** `esm/modules/08-range-evidence.mjs:3700-3712`, `start(mode='STRICT')`
4. **Exact execution path:** `KVPV_MODE.start('BOSS_TH300_SCAN')` → `KVPV_TH300.start('SCAN')` → actor check `:3702` → `W.KVPV_TH300_RUNNING=true` `:3703` → `CFG.goal>600` throw `:3705` (hoặc throw từ `setTrialRange` `:3707`) → function kết thúc trước `ST.running=true` `:3709`.
5. **Evidence:** Chỉ có một chỗ gán true (`:3703`) và một chỗ gán false (`:3972` trong `stop()`). Consumer đọc boolean: `71-kiem-khieu-basic.mjs:231`, `84-basic310-universal.mjs:80`. Blame: `82eba4e` (2026-11-24), là ancestor của checkpoint `2d6f60d`; không do optimization tạo ra.
6. **Probable root cause:** Publish side-effect trước validation; global flag và internal state `ST.running` không được cập nhật nguyên tử.
7. **Reproduction conditions:** Actor đúng, game state hợp lệ, nhưng `CFG.goal>600` (bounds fixture) hoặc `setTrialRange` throw.
8. **Expected behavior:** Failed start không làm sibling controller yield.
9. **Actual behavior:** `W.KVPV_TH300_RUNNING===true`, `ST.running===false`, timer/mode chưa authorize; sibling `84-basic310`/`71-kiem-khieu` trả `mode_owner` và không chạy.
10. **Minimal proposed correction:** Chuyển `W.KVPV_TH300_RUNNING=true` xuống ngay trước `ST.running=true` tại `:3709`, sau mọi lệnh có thể throw. Không thêm manager hay helper.
11. **Regression risks:** Thấp. Cần fixture failed-start để verify flag vẫn false và successful start vẫn true. Không đổi semantics successful path.
12. **Classification:** `CONFIRMED`.

---

## F-02 — Async scan gate is stale across awaits

1. **Problem ID:** F-02
2. **Severity:** HIGH
3. **Affected file/function:** `esm/modules/31-four-async-scans.mjs:145-193`, `scan(key)`
4. **Exact execution path:** timer → `scan()` → compute `interrupted` `:152-154` → `await adapter.inspect()` `:164` → `await adapter.confirm()` `:171` → check `interrupted` `:179` → `await adapter.execute()` `:188`.
5. **Evidence:** `interrupted` là const chụp tại thời điểm trước hai await; điều kiện dùng sau hai await vẫn là biến cũ. Các gate nguồn là mutable: `KVPV_V1.manual`, `KVPV_ENTRY_POLICY.hold()`, `W.__KVPV_USER_UI_UNTIL`.
6. **Probable root cause:** Non-atomic check-then-act qua await boundary.
7. **Reproduction conditions:** User click/UI gate hoặc entry policy hold trở thành active trong lúc `inspect()`/`confirm()` đang chờ.
8. **Expected behavior:** Mọi native action phải yield nếu gate active ngay trước execute.
9. **Actual behavior:** Task vẫn được execute dù gate đã active; có thể gửi lệnh trong lúc user thao tác hoặc event ownership đổi.
10. **Minimal proposed correction:** Tính lại gate ngay trước `adapter.execute()` bằng cùng expression hiện có; không tách helper/module mới.
11. **Regression risks:** Thấp-trung bình; tăng vài getter read mỗi scan. Không đổi adapter/game protocol. Cần fixture với delayed adapter để chứng minh.
12. **Classification:** `CONFIRMED`.

---

## F-03 — Pending latch survives execute error and generation change

1. **Problem ID:** F-03
2. **Severity:** HIGH
3. **Affected file/function:** `esm/modules/31-four-async-scans.mjs:185-193` `scan()`, `:244-253` `stop()/start()`
4. **Exact execution path:** `lane.pending={key,action,at}` `:186` → `lane.requests++` → `await adapter.execute()` `:188` → throw hoặc `token!==generation` → `catch/finally` `:191-193`; `stop()` chỉ `generation++`, không clear pending.
5. **Evidence:** `catch` `:191-192` chỉ gán `lane.error/lane.reason` khi `enabled&&token===generation`; `stop()` `:244-245` không đụng `lanes[k].pending`; `start()` `:248-253` không reset; `_handoff` `:258-261` vẫn expose pending cũ.
6. **Probable root cause:** Latch được viết trước hành động nhưng không có đối trọng trên failure/cancel path.
7. **Reproduction conditions:** `adapter.execute()` throw; hoặc `stop()/start()` xảy ra trong lúc execute đang chờ.
8. **Expected behavior:** Pending task bị hủy khi execute lỗi hoặc generation đổi; scan sau đó có thể chọn task khác.
9. **Actual behavior:** `lane.pending` còn lại; mọi scan sau đó đi nhánh `pending_waiting_verified_confirmation` `:170` hoặc `pending_waiting_confirmation` `:174`, block task mới cho đến khi confirm trả true cho key cũ.
10. **Minimal proposed correction:** Ở `catch`, nếu `lane.pending?.key===task?.key` thì clear; trong `stop()` clear pending của mọi lane vì generation đã đổi. Không thêm registry.
11. **Regression risks:** Trung bình thấp; có thể bỏ một confirmation đến muộn sau stop, nhưng stop đã invalidate generation nên không nên áp dụng kết quả cũ. Cần fixture execute-throw và stop-during-execute.
12. **Classification:** `CONFIRMED`.

---

## F-04 — Radar marks no-executor dispatch as already entered

1. **Problem ID:** F-04
2. **Severity:** HIGH
3. **Affected file/function:** `esm/modules/31-map-task-radar.mjs:287-321`, `dispatch(options)`
4. **Exact execution path:** radar tick → `dispatch()` → `runGeneric()` trả `{action:'none',reason:'no_verified_executor'}` `:278` → `:316` gán `R.key=key` → tick sau `key===R.key` → `needsSameKeyRecovery(key)` false → `:300` return `already_entered`.
5. **Evidence:** `runGeneric()` `:265-279` trả `no_verified_executor` khi không có handler/adapter; `needsSameKeyRecovery()` `:250-264` chỉ xử lý FAR scope có controller, không xử lý generic map key; `R.key` được gán bất kể `result.action`.
6. **Probable root cause:** "Acknowledged map key" được lưu ngay cả khi không có acknowledgement thực tế.
7. **Reproduction conditions:** Map generic chưa có handler hoặc four-scans adapter chưa sẵn sàng; sau đó adapter xuất hiện nhưng map không đổi.
8. **Expected behavior:** Radar retry trong tick sau khi executor sẵn sàng.
9. **Actual behavior:** Radar im lặng với reason `already_entered` cho đến khi đổi map hoặc gọi `force:true`.
10. **Minimal proposed correction:** Chỉ gán `R.key=key` khi `result?.action!=='none'`; giữ nguyên logic `runTower()` và `already_active`.
11. **Regression risks:** Thấp; có thể dispatch nhiều hơn trong lúc controller unavailable, nhưng mọi controller vẫn tự gate. Cần fixture generic-map + delayed executor.
12. **Classification:** `CONFIRMED`.

---

## F-05 — HitRun invalid-session stop leaves controller running

1. **Problem ID:** F-05
2. **Severity:** MEDIUM
3. **Affected file/function:** `esm/modules/04-engine.mjs:39173-39181` `scanImpl()`, `:39331-39347` `stop(stopController=true)`
4. **Exact execution path:** HitRun auto timer → `scanImpl()` → `ownerValid()===false` → `stop(false)` `:39179` → scanner `enabled=false`, timer clear, nhưng `controller().stop()` chỉ chạy khi `stopController=true` `:39337-39343`.
5. **Evidence:** `controller()` tại `:39067` binding `getKVPV_HITRUN1`; `stop(false)` caller duy nhất nằm ở branch invalid-session. `W.KVPV_HITRUN_AUTO=Object.freeze({...,stop,rearm,start:rearm,...})` `:39427`.
6. **Probable root cause:** Hai lifecycle (auto scanner và native controller) nhưng branch invalid-session dùng chế độ stop một nửa.
7. **Reproduction conditions:** Nhân vật chết, actor đổi, hoặc game-frame mất trong lúc HitRun auto đang arm.
8. **Expected behavior:** Khi session không còn chủ, cả scanner lẫn controller dừng.
9. **Actual behavior:** Scanner tắt; controller có thể vẫn `running` và tiếp tục Subscribe/spawn.
10. **Minimal proposed correction:** Đổi branch `:39179` sang `stop(true)`, hoặc gọi explicit `controller().stop(...)` ngay trong branch đó. Không thêm retry/timer.
11. **Regression risks:** Trung bình; cần fixture death/relogin để đảm bảo không stop controller của actor mới. Không dùng forceClaim để che.
12. **Classification:** `CONFIRMED`.

---

## F-06 — Live patch can duplicate listeners and timers

1. **Problem ID:** F-06
2. **Severity:** HIGH
3. **Affected file/function:** `build.cjs:179-187` `prepareUpdate`; `04-engine.mjs:6383-6389`; `05-event-manager.mjs:1070,1548`; `31-four-async-scans.mjs:248-253`
4. **Exact execution path:** paste patch → `prepareUpdate` stop fixed list → runtime block được thay/re-import → `initialize()` chạy lại → listener/timer mới được tạo trong cùng document.
5. **Evidence:** stop list không chứa `KVPV_FOUR_SCANS`, `KVPV_MAP_TASK_ROUTER`, `KVPV_UNIFIED29`, `KVPV_EVENTS13/24/25`. `04-engine.mjs` add `visibilitychange`/`focus` trong `initialize()` không remove. `05-event-manager.mjs:1266` comment xác nhận hooks giữ tới unload. `31-four-async-scans.mjs` `start()` guard chỉ theo `timers` local mới, không biết timer của instance cũ.
6. **Probable root cause:** Reload cleanup là danh sách thủ công, không theo ownership thực tế của mọi scheduler/listener.
7. **Reproduction conditions:** Apply cùng live patch nhiều lần trong một tab mà không F5.
8. **Expected behavior:** Số timer/listener/ACK không tăng sau mỗi reload.
9. **Actual behavior (suspected):** Duplicate scan/ACK, CPU tăng dần, event callback chạy nhiều lần. Chưa đo bằng fixture trong forensic phase.
10. **Minimal proposed correction:** Mở rộng `prepareUpdate` bằng các API `stop()` đã tồn tại cho các global đó; không tạo manager mới, không đổi module internals.
11. **Regression risks:** Trung bình; phải chọn stop-level đúng để không tắt controller cần thiết ngay trước boot lại. Cần fixture đếm timer/listener trước/sau 2 lần patch.
12. **Classification:** `STRONGLY SUSPECTED`.

---

## F-07 — Shared sweep reset can invalidate PvP strict-chain token

1. **Problem ID:** F-07
2. **Severity:** MEDIUM
3. **Affected file/function:** `08-range-evidence.mjs:2212-2221` `mapSkillSweepCommit()`; PvP `76-trutien-pvp.mjs:376`, `77-strongest-team-pvp.mjs:167`, `78-tula-pvp.mjs:223`, `80-tienma-quyetchien-pvp.mjs:216`, `81-tranh-ba-tu-phuong-pvp.mjs:187`
4. **Exact execution path:** PvP caller `chainArm(skill)` → `chain.pending` được tạo trong `00-skill-async-observer.mjs:313-328` → PvE `KVPV_MAP_SKILL_SWEEP_COMMIT` chạy → `resetChain()` `:2220` → `chain.pending=null` `:350`.
5. **Evidence:** Comment `:2216-2219` xác nhận reset có chủ đích cho PvE basic cycle; PvP modules rõ ràng dùng `chainArm`. Hai policy dùng chung một global token.
6. **Probable root cause:** Token không có owner/source; reset global không phân biệt ai arm.
7. **Reproduction conditions:** Cùng tab, PvP token còn pending và shared sweep commit chạy trước server ACK — khả dĩ nhất lúc chuyển scene/scope hoặc hai controller cùng active.
8. **Expected behavior:** Reset chỉ ảnh hưởng token do sweep/arm cùng chủ sở hữu.
9. **Actual behavior (suspected):** Token PvP bị xóa, `chainGate()` mở sớm, strict-chain bypass.
10. **Minimal proposed correction:** Reuse field `meta` đã có trên token để ghi source, rồi chỉ reset khi source là shared sweep; hoặc skip reset khi `chainStatus().pending` thuộc PvP. Không thêm registry.
11. **Regression risks:** Trung bình; nếu reset bị bỏ quá rộng, PvE basic cycle có thể stall 500ms/1500ms như comment đã cảnh báo. Cần fixture arm/commit/ACK.
12. **Classification:** `STRONGLY SUSPECTED`.

---

## H-01 — Profile cache key omits requested module array

1. **Problem ID:** H-01
2. **Severity:** LOW
3. **Affected file/function:** `live/runtime-bundles.cjs:129-149` `profileRuntime()`
4. **Exact execution path:** `createProfileResolver()` → `modulesForProfile()` → `profileRuntime(root,base,requestedArray)` → `cacheKey=\`${base.build}:${moduleSet}\`` → `bundleCache.get(cacheKey)`.
5. **Evidence:** `moduleSet=JSON.stringify(selectableOrder)`, không chứa `requested`. `compileModuleRuntime()` chỉ dùng `selectedModules` cho default-full block khi `requested===null`; `profileRuntime()` thực tế luôn nhận array.
6. **Probable root cause:** Cache key mô tả catalog thay vì profile resolver input.
7. **Reproduction conditions:** Gọi `profileRuntime()` trực tiếp với hai array khác nhau trong cùng process/build. Ứng dụng hiện tại chỉ gọi qua `modulesForProfile()`.
8. **Expected behavior:** Cache key phản ánh mọi input ảnh hưởng output.
9. **Actual behavior:** Cached result được reuse; hiện chưa có evidence output khác nhau giữa các array profile hợp lệ.
10. **Minimal proposed correction:** Nếu muốn hardening, thêm `JSON.stringify(requested)` vào `cacheKey`. Không bắt buộc để fix instability.
11. **Regression risks:** Rất thấp; chỉ làm cache miss nhiều hơn.
12. **Classification:** `HYPOTHESIS`.

---

## H-02 — Pending cast queue eviction can be misread as expiry

1. **Problem ID:** H-02
2. **Severity:** LOW
3. **Affected file/function:** `esm/modules/00-skill-async-observer.mjs:389-400`, `expectCast()`
4. **Exact execution path:** `castWithVerify()` → `trackCast()` → `expectCast()` → `verify.pending.push(token)` → `while(length>64) shift()`.
5. **Evidence:** `maxPending=64`, `ttlMs=1500`; eviction tăng `verify.expired` dù token chưa hết TTL. `observeCast()` `:427-436` sau đó có thể đếm mismatch/unexpected.
6. **Probable root cause:** Bounded queue dùng chung cho TTL expiry và overflow eviction, không tách metric.
7. **Reproduction conditions:** >64 cast chưa confirm trong <1500ms (hơn ~43 cast/s).
8. **Expected behavior:** Overflow được ghi nhận riêng, không làm sai metric expiry.
9. **Actual behavior:** Chưa có evidence overflow trong runtime thực; metric có thể bị nhiễu nếu xảy ra.
10. **Minimal proposed counter:** Không fix ngay; nếu telemetry cho thấy `expired` tăng bất thường, tách counter `evicted` mà không đổi queue.
11. **Regression risks:** Rất thấp.
12. **Classification:** `HYPOTHESIS`.

---

## Ruled out (không phải finding)

| ID | Lý do loại |
|---|---|
| R-01 | `cooldownFinal` không dùng ở nhánh non-transform của `09-combat-engine.mjs` nhưng skill đã được lọc ready qua `KVPV_MAP_SKILL_SWEEP`; blame trước checkpoint. Không phải regression. |
| R-02 | Scope snapshot trong combat tick vẫn có final fresh `ring(target)` trước cast. |
| R-03 | `src/07-skill-system.js` stale `KVPV_THAC_AN_CD0` không nằm trong generated runtime hiện tại. |
| R-04 | `notify.on` không có `off` trong `05-event-manager` là intentional cho ACK counting; chỉ thành vấn đề khi re-init (F-06). |
| R-05 | `profileRuntime` cache key H-01 chưa chứng minh ảnh hưởng output. |

---

## Tóm tắt trạng thái fix

- `094fed9` đã sửa regression validator `72-desktop-control` (mất `!`) và verify bằng VM smoke.
- `8cc83fb`, `0a1f8a7`, `8e0046c` là P0 fixes đã apply; không tạo ra finding mới.
- **F-01..H-02 chưa bị sửa trong forensic phase.** Chờ authorization theo `KVPV_RECOVERY_PLAN.md`.
