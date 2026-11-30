# BUG_REGISTRY — KVPV

> Mỗi entry: ID, mô tả, mức độ, bằng chứng path:line, trạng thái xác minh, cách tái hiện, hướng xử lý.
>
> Quy ước: **CONFIRMED** ở đây phần lớn là source-level; runtime occurrence ghi riêng. Không ghi bug đã reproduce game nếu chỉ reproduce bằng mock.

---

## BUG-01 — `ST.busy` có thể kẹt vĩnh viễn trong `04-engine.execute()`

- **Mô tả:** `ST.busy=true` được gán trước khi đọc getter native; nếu getter ném, `finally` không chạy, mọi tick sau bị chặn.
- **Mức độ:** HIGH (permanent stuck).
- **Bằng chứng:** `esm/modules/04-engine.mjs:32986-33036` — busy `:32992`, `bag() :32994`, `getItemCountById?.(op.result) :32996`, `try{ :33012`, `catch :33032`, `finally{ST.pending=null;ST.busy=false;} :33034`; caller `tick()` `void execute(op) :33108`; `stop() :33200` không clear busy.
- **Trạng thái:** FIXED in source bởi P0-1 (build `958aa79a1368`); occurrence trong game vẫn UNKNOWN.
- **Tái hiện:** legacy `T-01` vẫn mô phỏng lỗi cũ; `T-10` mô phỏng trạng thái đã sửa; `RC-08-STATIC` nay assert `try` trước `bag()`.
- **Hướng xử lý:** đã áp — `try{` đặt ngay sau `ST.busy=true`; thứ tự lệnh/catch/finally giữ nguyên.
- **Regression test:** harness 29/29 PASS; `T-01` control lỗi cũ, `T-10` PASS trạng thái mới. Rollback: revert 2 dòng `try{`.

## BUG-02 — Stale `KVPV_TH300_RUNNING` sau start thất bại

- **Mô tả:** flag được gán `true` trước validate; `71`/`84` tự yield theo flag dù TH300 không chạy.
- **Mức độ:** HIGH.
- **Bằng chứng:** `08-range-evidence.mjs:3703` gán true; `:3705` `if(CFG.goal>600)throw`; reader `71-kiem-khieu-basic.mjs:231`, `84-basic310-universal.mjs:80`.
- **Trạng thái:** FIXED in source bởi P0-2 (build `ec3d5de3f550`); runtime UNKNOWN vẫn giữ nguyên.
- **Tái hiện:** `T-08` vẫn là legacy model; `TH300-STATIC` assert validate trước flag.
- **Hướng xử lý:** đã áp — đổi chỗ `if(CFG.goal>600)throw` và gán `W.KVPV_TH300_RUNNING=true`.
- **Regression test:** harness 30/30 PASS; `T-08` control lỗi cũ; `TH300-STATIC` PASS. Rollback: đảo lại 2 dòng.

## BUG-03 — Duplicate `43-context-brain` timer/callback sau live patch

- **Mô tả:** bootstrap re-init tạo `autoPve` mới và timer mới trong khi timer cũ vẫn chạy; cả hai ghi state/profile chung.
- **Mức độ:** HIGH.
- **Bằng chứng:** `43-context-brain.mjs:33` state mới, `:115-128` arm timer, `:139-152` stop, `:320-323` global + `initializeAutoPve()`; `esm/manifest.json:31` bootstrap; `live/runtime-bundles.cjs:24-25/85/102`; `build.cjs:179-217`.
- **Trạng thái:** FIXED in source bởi P0-3 (build `df16f5a5e42d`); số timer thực tế trong game vẫn UNKNOWN.
- **Tái hiện:** `LIFE-STATIC-1` inverted để assert old.stop; `T-12` mô phỏng re-init có stop; `T-06` giữ làm legacy stale-callback control; `LIFE-STATIC-3/4` unchanged.
- **Hướng xử lý:** đã áp — guard `stopAutoPve()` trước IIFE, catch ghi `KVPV_INIT_ERRORS['43-context-brain.js:oldStop']`.
- **Regression test:** harness 31/31 PASS tại thời điểm patch; build OK. Lưu ý: `stopAutoPve()` có thể gọi `tuVuotStop()` nếu `ownedStage`, tức PvE tắt một nhịp rồi `initializeAutoPve()` bật lại. Rollback: xoá 1 dòng guard.
- **Related P1-5:** guard `old.stop()` tương tự đã áp cho `11-auto-tianquan` / `17-linh-lung-th` (`LIFE-STATIC-6`, `T-14`); harness cuối 34/34.

## BUG-04 — Radar latch `R.key` dù không có executor

- **Mô tả:** `runGeneric()` trả `no_verified_executor` nhưng `dispatch()` vẫn lưu key; tick sau bị `already_entered` đến đổi map/force.
- **Mức độ:** MEDIUM.
- **Bằng chứng:** `31-map-task-radar.mjs:265-280` (`no_verified_executor :278`), `:314-318` (`R.key=key :316`), `:299-300` same-key skip, `:250-264` recovery condition.
- **Trạng thái:** FIXED in source bởi P1-4 (build `bbc9190a85a0`).
- **Tái hiện:** `T-05` giữ làm legacy latch model; `RC-04-STATIC` inverted; `T-13` mô phỏng next-tick không bị chặn.
- **Hướng xử lý:** đã áp — chỉ gán `R.key` khi `result.action` không phải `none` hoặc `error`; `R.lastAt/R.route` vẫn cập nhật để giữ diagnostics.
- **Regression test:** harness 32/32 PASS; build OK. Rollback: trả về `R.key=key;R.lastAt=now;...` một dòng.

## BUG-05 — Dispatcher candidate write-before-verdict / stale `firstSeen`

- **Mô tả:** candidate được ghi trước khi verdict; `previous` đọc trước prune → `firstSeen` hết hạn vẫn thắng sender đang sống. Failed claim để lại candidate.
- **Mức độ:** MEDIUM-HIGH.
- **Bằng chứng:** `02-scene.mjs:94-102` prune/sort, `:110-112` claim, `:125-129` forceClaim.
- **Trạng thái:** P2-8 + P2-9 FIXED in source (build `c00bc6266d16`): prune expired trước `previous`, capture `won`, xoá candidate mới thua nhưng giữ settle-wait. Runtime occurrence UNKNOWN.
- **Tái hiện:** harness `D-02`, `D-05`, control `D-02-CONTROL`.
- **Hướng xử lý:** đã áp P2-8 (prune trước `previous`) + P2-9 (xoá candidate khi verdict false và candidate vừa tạo); `D-01/D-03` giữ làm control. Rollback: đảo 2 commit `8ebc26f` / `c00bc6266d16`.

## BUG-06 — 14 claim-only sender không withdraw

- **Mức độ:** MEDIUM.
- **Bằng chứng:** caller matrix `KVPV_CALLER_CLEANUP_MATRIX.md`; `02-scene.mjs:111` candidate TTL 1200ms; 3 sender `08` có finally withdraw; `81` partial; `09-range-keeper310.mjs:93` dead withdraw.
- **Trạng thái:** CONFIRMED code; runtime starvation LIKELY. Dead withdrawal của keeper đã bị loại bởi P2-10 (`6f18ccb9b508`); `81` giờ withdraw ở claim-fail/cast-success qua P2-11 (`b6dcf04a47a7`). Các sender còn lại chưa đổi.
- **Tái hiện:** harness `D-01`, `D-06`, `D-07`, `DEAD-WITHDRAW-STATIC` (assert keeper sạch).
- **Hướng xử lý:** P2-10 DONE — xoá helper + 10 call sites vô hiệu; P2-11 DONE — `81` withdraw ở claim-fail/cast-success (`b6dcf04a47a7`). Các sender khác chưa đổi.

## BUG-07 — Movement lane nhả trước khi native move kết thúc

- **Mức độ:** MEDIUM-HIGH.
- **Bằng chứng:** `08-range-evidence.mjs:3785` forceClaim → `:3797` moveTo → `:3811` withdraw; `:3909/3914/3915`; `:3925/3932/3935`; native `CENTRE_TAP_IN_MS=1800`, `OUT_MS=2200` `:3824`; other claimants `84:125`, `71:222`, `09-combat:261`.
- **Trạng thái:** FIXED cho phần extension (build cuối `903dd302ce5d`): guard `08:3911` trước centre-tap (`forceExit` giữ nguyên). Guard radial `08:3785` từng thử ở `d91538504d1a` nhưng đã revert vì chặn radial recovery/cast. Các conflict còn lại trong monitor 180s là native path: 228/231 `stop()` tới từ `_r.update` blob game, native `stop()` tự phát `moveTo`.
- **Tái hiện:** `.kvpv-live/diagnostics/runtime-trace-20261130-0943.json` (235 records/257s); `P1-6-RUNTIME-GUARD-STATIC` harness 44/44. `D-07` vẫn giữ làm lane-reclaim control.
- **Hướng xử lý:** giữ guard `r.m?.running?.()===true` trước centre-tap; radial guard đã revert. Rollback: bỏ guard centre-tap; 8 conflicts lane `null`/`09-combat-engine` là native path, không thuộc extension moveTo.

## BUG-08 — `interrupted`/`pending`/`busy` sống qua await/cancel

- **Mức độ:** LOW-MEDIUM.
- **Bằng chứng:** `31-four-async-scans.mjs:152-154` snapshot, `:164` await, `:179` late read, `:186` pending set, `:188` execute, `:191-193` catch/finally, `:244-245` stop không clear busy/pending.
- **Trạng thái:** CONFIRMED mechanism. `interrupted` runtime POSSIBLE (built-in adapters sync); RC-02 tự hồi 1 scan; RC-03 latch có chủ đích chống replay.
- **Tái hiện:** harness `T-02`, `T-03`, `T-04`, source assertions `RC-01-STATIC`, `RC-02-STATIC`.
- **Hướng xử lý:** KHÔNG clear busy/pending; giữ guard. Chỉ đánh giá lại nếu có adapter async thật.

## BUG-09 — Focus hook array push không dedupe

- **Mức độ:** MEDIUM.
- **Bằng chứng:** `16-phu-van-th.mjs:49-50`, `17-linh-lung-th.mjs:51-59`, `25-rune-boss.mjs:133-134`; reader `00-far-scope.mjs:347-348`; removal chỉ theo identity `17:61-66`.
- **Trạng thái:** FIXED in source bởi P3-13 (build `e5ee67a17322`): push chỉ khi identity chưa tồn tại; runtime duplicate vẫn UNKNOWN.
- **Tái hiện:** harness `T-06` giữ làm legacy hook-trùng model; `HOOK-DEDUPE-STATIC` assert identity guard ở 3 file.
- **Hướng xử lý:** đã áp P3-13 — `hooks.indexOf(hook)<0` trước push. Rollback: bỏ guard (với `25`, gộp lại inline arrow).

## BUG-10 — `scheduleTick()` có thể mất re-arm

- **Mức độ:** MEDIUM.
- **Bằng chứng:** `84-basic310-universal.mjs:92`, `71-kiem-khieu-basic.mjs:210`: `if(S.timer===null||S.pollMs===ms)return;` timer bị cancel rồi `pollMs` vẫn bằng `ms` → không arm lại.
- **Trạng thái:** FIXED in source bởi P2-12 (build `d2c7d98b934e`); runtime occurrence vẫn UNKNOWN.
- **Tái hiện:** `REARM-STATIC` kiểm tra 2 file; không có fixture runtime game.
- **Hướng xử lý:** đã áp — `S.timer===null` arm lại, `S.pollMs===ms` vẫn no-op khi timer còn sống. Rollback: khôi phục điều kiện gộp.

## BUG-11 — `sendAndWait` ACK không correlate

- **Mức độ:** MEDIUM (latent).
- **Bằng chứng:** `04-engine.mjs:31469-31501`, `onEvent=()=>finish(null) :31487` bỏ payload; listener cài trước send `:31491/31497`.
- **Trạng thái:** POSSIBLE (latent) — `ACK-SCOPE-STATIC` xác nhận owner riêng, `done` guard, cleanup `off`, listener trước `send`, chỉ 2 event code (`5081`/`6365`); double-resolve/leak vẫn NOT REPRODUCED. Payload correlation vẫn thiếu.
- **Tái hiện:** CDP trace `cdp-trace-10228867268941-*.json` ghi 3 ACK `6365` cùng `ts=1796008190552`, cùng payload `1796008198554`. Đây **có thể là fan-out** tới 3 waiter cùng đăng ký, không phải duplicate native ACK; collector wrap callback nên không đếm được số event gốc. Chưa chứng minh ACK lạ làm resolve sai `sendAndWait`.
- **Hướng xử lý:** Không sửa khi chưa có evidence; không thêm manager. Nếu có trace, correlate theo payload ngay trong `sendAndWait`, không đổi API.

## BUG-12 — Unified scheduler không await callback

- **Mức độ:** LOW (latent).
- **Bằng chứng:** `04-engine.mjs:6244` `slot.callback(...)` không await; `waking` `:6079/6164/6206/6261`; batch 12 callback `:6231-6235`.
- **Trạng thái:** INERT hiện tại — `SCHEDULER-SYNC-STATIC` kiểm tra mọi `.every(` registration và các callback tên `tick/poll/watch/inspect/scan/safeTick/loop/observe` đều không `async`; `slot.callback()` nằm trong try/catch đồng bộ.
- **Tái hiện:** chưa có; cần có callback async thật được đăng ký qua `every()`.
- **Hướng xử lý:** Không đổi; nếu thêm callback async thì sửa tại chỗ lúc đó. Rollback không cần.

## BUG-13 — Lò luyện đơn Tiên Phủ bị chặn bởi cờ `isInMission` stale

- **Mô tả:** acc có red 78 active, lò rảnh, energy đủ, common scene và không có combat owner, nhưng `svipContext()` vẫn từ chối vì `isInMission=true`; handler Tiên Phủ không gọi `makeItem`.
- **Mức độ:** MEDIUM-HIGH (feature hoàn toàn không chạy).
- **Bằng chứng:** CDP read-only acc `10228867268946`: `active78=true`, `furnace.status=0`, `energy=18798`, `common=true`, `curSceSwitchState=3`, `mission=true`, reason `waiting_safe_context` trước khi bị handler 84 ghi đè. Client `client-files-game/a4...js:25797-25805` tính `isCommonScene` từ `intoSce`, `:62252` cập nhật `isInMission` theo chuyển scene — hai nguồn có thể lệch.
- **Trạng thái:** FIXED in source bởi build `55705b6362d7`; runtime verify UNKNOWN (tab đang khởi động lại sau reload).
- **Hướng xử lý:** `svipContext(allowCommonMission)` cho red 78 đi qua khi common scene + `curSceSwitchState===3` + không có owner; mọi handler khác giữ gate cũ. Rollback: gọi lại `svipContext()` không đối số trong `runXianfu`.
- **Regression:** harness 45/45 PASS; build + `node --check` OK. Không đổi RPC, cooldown, red-dot ID hay policy.

## BUG-14 — Sweep cast TH300 không có pending record nên không confirm damage

- **Mô tả:** `fastCast()` bật `KVPV_SKILL_SWEEP_CAST` rồi gọi `r.c.combat(id)`; hookcombat gặp cờ này thì return thẳng vào `invokeNative()`, bỏ qua khối tạo `ST.casts`/`stats().attempts`. `onHit()` vì thế reject mọi damage theo `no_matching_pending_cast`.
- **Mức độ:** MEDIUM (SCAN không lock skill, adaptive pacing không tune; sát thương vẫn xảy ra).
- **Bằng chứng:** runtime acc `941`: `cosmic.thCasts=73`, `basicCasts=3361`, HP giảm nhưng `castAttempts=0`, `confirmedPairs=0`, 8 skill calibration `hits=0`. Source `08-range-evidence.mjs:3077-3078` vs `:3121-3138`, `:2780-2788`, `:2833`, `:1397-1418`.
- **Trạng thái:** FIXED in source build `9e2c0dd69847`; live verify UNKNOWN (tab ở màn chọn server sau reload).
- **Hướng xử lý:** ghi pending cast ngay trong nhánh sweep: `expire()`, `stats().attempts++`, mark `ambiguousTH` cho cùng-id còn pending, `ST.casts.push()` với `occ/targetId/scene/distance`, `metrics.cast()`. Không đổi cooldown, range, target, RPC hay thứ tự ưu tiên.
- **Regression:** harness 45/45 PASS; `node --check`; rebuild all artifacts. Kiểm tra live khi tab vào lại game: `castAttempts`, `confirmedCastHitPairs` và `tuyetHocCalibration.rows[].hits` phải tăng.

## BUG-15 — `37-reborn-goals.js` public thiếu `stop/start`

- **Mô tả:** module chỉ gán `W.KVPV_REBORN_GOALS={status}` trong khi `72-desktop-control.mjs` yêu cầu mọi module trong profile có API `stop()`. Hệ quả `desktopControl.reason='waiting_module_api'`, `pendingModules` luôn chứa `37-reborn-goals.js`.
- **Mức độ:** MEDIUM (profile không bao giờ báo `desktop_applied`; luồng module vẫn chạy).
- **Bằng chứng:** runtime cả 2 acc: `typeof KVPV_REBORN_GOALS='object'`, `Object.keys=['status']`, status `no_reborn_main_quest`; source `37-reborn-goals.mjs` cuối file và `72-desktop-control.mjs:280/290`.
- **Trạng thái:** FIXED in source build `a03a506de639`; live verify UNKNOWN.
- **Hướng xử lý:** thêm `start()` với guard `timer!==null`, public `start/stop/sync/inspect/levelGoal/status`, thay đoạn arm timer cuối file bằng `start()`. Không đổi policy `allowKNB:false`, không đổi logic đọc nhiệm vụ.
- **Regression:** `node --check`, harness 45/45, rebuild all artifacts. Khi tab load xong, `pendingModules` không còn module này và `KVPV_REBORN_GOALS` phải có `stop/start`.

## BUG-16 — Auto-lock TH300 không áp dụng cho `fastCast()` sweep

- **Mô tả:** `updateTuyetHocCalibration()` đặt `ST.mode='STRICT'` và `thCalibration.skillId`, nhưng `fastCast()` lấy skill từ `W.KVPV_MAP_SKILL_SWEEP()` (`08:2694`), hàm này luôn xoay vòng `thIds` theo catalog. Gate STRICT trong `allowed()` (`08:2325`) chỉ chạy ở hook `selectSkill()`, nên skill mạnh nhất vẫn chia lượt cast với 7 skill yếu hơn.
- **Mức độ:** MEDIUM (sát thương bị loãng dù calibration đã chọn đúng skill; cooldown/server vẫn chạy bình thường).
- **Bằng chứng:** source `08-range-evidence.mjs:2121-2126` (`sweepIds=thIds`), `:2187-2192` (`pace.cursor` rotation), `:2694`, `:2325`, `:1397-1418`. Runtime trước D-31: `cosmic.strongestTH=1007` nhưng `calib.best=null, locked=false`; runtime sau D-31 chưa verify.
- **Trạng thái:** FIXED in source build `6c7ea99a0efa`; live CDP xác nhận build `6020668d8fdb` chỉ sửa được nhánh lock nhưng calibration không bao giờ lock (xem BUG-17), nên đã mở rộng.
- **Hướng xử lý:** `preferredTh` ưu tiên skill lock khi có; nếu chưa lock thì chọn skill có `stats(occ,id).damage/hits` cao nhất (hits>=1) trong `thIds` và đưa lên đầu `sweepIds`, `start=0`. Phần còn lại vẫn là fallback native-ready. Không đổi cooldown/range/target/RPC, không thêm module/helper, không đổi catalogue.
- **Regression:** `node --check`, `npm run build`, Android rebuild, hash MANIFEST khớp. Live CDP `6c7ea99a0efa`: skill observed-best `1006` (62.68B/hit) được thử trước (`attempts 1→2`) trong cửa sổ 7.5s, HP boss `376.32B→48.35B`; không có A/B cùng target nên không khẳng định DPS tăng tuyệt đối. Fallback vẫn xảy do native cooldown.

## BUG-17 — Calibration TH300 không lock được khi boss đổi wave nhanh

- **Mô tả:** `tuyetHocCalibration().complete` cần mỗi skill có `hits>=2` hoặc `unconfirmed>=3`, nhưng boss đổi target mỗi ~3s làm `listen()` xoá `ST.casts` và stats, trong khi TTL unconfirmed là 3500ms. Hệ quả `complete=false`, `best=null`, `autoLocked=false` dù có hàng trăm cast.
- **Mức độ:** MEDIUM (toàn bộ cơ chế auto-lock D-31 vô hiệu trong thực tế; patch `7ca3cdf` vì thế không có tác dụng).
- **Bằng chứng:** live CDP actor `10228867268946`, build `6020668d8fdb`: `fastCasts 331→554` trong 15.3s, `attempts 332→558`, nhưng `confirmed 1→2`, `rows` chỉ `1007:1 hit/100.5B` và `1002:1 hit/36.3B`, `unconfirmed` mỗi skill 0-1, `hp` reset 3 lần (`417B→122B→null→1.16T`). Source `08:1397-1418`, `:2305`, `:2295`, `:2851-2859`.
- **Trạng thái:** FIXED in source builds `9d96c61d5e05` + `0110695d0fc8`; live xác nhận aggregate cộng dồn `attempts/unconfirmed` qua từng wave trên cùng map. Khẳng định lock runtime vẫn UNKNOWN vì game chuyển `outside_tianquan_native_combat` ngay sau khi nạp build cuối.
- **Hướng xử lý:** thêm `thCalibrationWave` (map theo `scene()`, TTL 10 phút, tối đa 16 skill) chỉ dùng cho calibration; `onHit`/`expire`/sweep attempt cập nhật aggregate. `tuyetHocCalibration()` đọc aggregate, còn `verified()`/`supportedDistance()`/`stats()` per-occ giữ nguyên cho mọi gate khác. Lock không còn reset khi đổi occ trong cùng map; chỉ reset khi đổi map. `preferredTh` observed-best cũng đọc aggregate.
- **Regression:** `node --check`, build + Android, hash MANIFEST khớp. Không đổi ngưỡng `minHitsPerSkill=2`, `maxUnconfirmedPerSkill=3`, `minCastConfirmations=2`. Cần đo lại khi game vào TQ ổn định: kỳ vọng `complete=true`, `best/locked` có ID.

## BUG-18 — Thiên Quan áp sát dù vẫn trong cast band

- **Mô tả:** `TQ_CAST_BAND=8` quanh goal `310` chấp nhận `d` xuống tới `302`. Khi `standing_still` ở `d=303.58`, hệ thống dừng path và cast luôn, không có bước đẩy ra ngoài nên nhìn như áp sát Boss.
- **Mức độ:** MEDIUM (vẫn damage được, nhưng sai standoff mong đợi và dễ bị sát thương/va chạm).
- **Bằng chứng:** live CDP actor `10228867268946`, build `0110695d0fc8`: `kind=THIEN_QUAN`, `goal=310`, `d=303.58`, `clientRange=320`, `reason=casting_native_skill`, `positioning=false`, `standing_still` nhánh `tqCastBand`. Source `08:785-787`, `:3502-3521`.
- **Trạng thái:** FIXED in source build `44a4ea995cd7`; live verify UNKNOWN vì game chuyển `LINH_LUNG`/`EXPEDITION` ngay sau khi build nạp.
- **Hướng xử lý:** trong nhánh `castBand`, nếu `goal-d>4`, mover không chạy và đã quá 1500ms từ lần move trước thì claim movement, `moveTo` một waypoint radial ra đúng `goal`, rồi vẫn `fastCast()`. Không đổi cast band, goal, ngưỡng 300..310, cooldown/RPC/target.
- **Regression:** `node --check`, build + Android, hash khớp. Khi vào lại TQ: kỳ vọng `d` không đứng dưới `~306` quá 1 chu kỳ nudge, `fastCasts` vẫn tăng, không có conflict `mover.running()===true`.

---

## Các lỗi/claim đã REJECTED

| ID cũ | Lý do loại |
|---|---|
| RC-06 stale `09-combat-engine.tick()` | File có 0 token `await`; `S.busy` bao một lượt đồng bộ (`09-combat-engine.mjs:236-381`) |
| S-01 orphan `31-map-radar`/`00-skill-observer` | Đã có `old?.stop?.()` tại `31:50`, `00:44-45` |
| "Mọi patch chạy lại mọi initializer" | Chỉ bootstrap `__kvpvSafeInit` (`runtime-bundles.cjs:85/102`); selectable install khi API thiếu (`72:280-288`) |
| `KVPV_MODE` stale multi-writer | Single writer `09-modes.mjs`, reset `syncMap:460` |
| Duplicate `notify.on` | Guard version; hooks giữ đến unload là thiết kế (`05:1265`) |
| Command-after-ownership-loss trong production | Mọi path claim→command đã trace đều synchronous |
