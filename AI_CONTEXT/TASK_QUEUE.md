# TASK_QUEUE — KVPV

> Cập nhật lần đầu 2026-11-30 08:25 GMT+7; bổ sung migration 08:31 (xem mục 8); autonomous repair tiếp tục theo yêu cầu người dùng 2026-11-30 (xem `HANDOFF.md` mục 14). Các task đã xử lý được ghi DONE từng ID; phần còn lại vẫn giữ điều kiện riêng.
>
> Thứ tự ưu tiên theo yêu cầu: lifecycle / orphan loop / stale callback / shared state / cleanup **trước** dispatcher.

---

## 1. Đang thực hiện

| Task | Trạng thái | Evidence |
|---|---|---|
| Khởi tạo `AI_CONTEXT` (10 docs) | HOÀN TẤT — commit `72acec8`, docs-only | [CURRENT_STATE.md](./CURRENT_STATE.md) mục 8 |
| Migration & consolidation (thêm 4 docs + cập nhật protocol) | HOÀN TẤT ở phiên 08:31; docs-only commit trong cùng turn | [FILE_INDEX.md](./FILE_INDEX.md), [HANDOFF.md](./HANDOFF.md) mục 12 |

---

## 2. P0 — DONE (đã sửa/cam kết builds)

| ID | File / line | Việc cần làm | Điều kiện hoàn thành | Blocked by |
|---|---|---|---|---|
| P0-1 | `esm/modules/04-engine.mjs:32992-33012` | DONE — `try{` chuyển sau `ST.busy=true`; harness 29/29; build `958aa79a1368` | Xong; `T-01` legacy control, `T-10` fixed model | — |
| P0-2 | `esm/modules/08-range-evidence.mjs:3700-3706` | DONE — validate trước flag; harness 30/30; build `ec3d5de3f550` | Xong; `T-08` legacy control, `TH300-STATIC` PASS | — |
| P0-3 | `esm/modules/43-context-brain.mjs:20-21` | DONE — guard `old.stopAutoPve()` trước IIFE; harness 31/31; build `df16f5a5e42d` | Xong; `T-06` legacy control, `T-12` PASS; brief PvE stop documented | — |

---

## 3. P1 — P1-4/5 DONE; P1-6 FIXED theo runtime trace; P1-7 giữ nguyên

| ID | File / line | Việc cần làm | Điều kiện hoàn thành | Blocked by |
|---|---|---|---|---|
| P1-4 | `esm/modules/31-map-task-radar.mjs:314-317` | DONE — gate `R.key` theo executor result; harness 32/32; build `bbc9190a85a0` | Xong; `T-05` legacy control, `T-13` PASS | — |
| P1-5 | `esm/modules/11-auto-tianquan.mjs:18-19`, `17-linh-lung-th.mjs:36-37` | DONE — guard `old.stop()` trước IIFE; harness 34/34; build `51b9ebda73b0` | Xong; `LIFE-STATIC-6` + `T-14` PASS; profile `Chỉ TQ` không đổi | — |
| P1-6 | `08-range-evidence.mjs:3911` | DONE — runtime trace 12/56 conflict mở lại task; guard `mover.running()` trước centre-tap (radial guard đã thử rồi revert vì chặn recovery); `P1-6-RUNTIME-GUARD-STATIC`; harness 45/45; build cuối `903dd302ce5d` | Xong; conflict lane null/09-combatEngine là native path, không patch | — |
| P1-7 | `build.cjs:179-187` | KHÔNG thêm 4 module selectable vào stop-list | Giữ nguyên; chỉ review khi có yêu cầu đổi hành vi patch | Không làm mặc định |

---

## 4. P2 — dispatcher/cleanup (P2-8/9/10/11/12 DONE)

| ID | File / line | Việc cần làm | Điều kiện hoàn thành | Blocked by |
|---|---|---|---|---|
| P2-8 | `esm/modules/02-scene.mjs:110/125` | DONE — `select(lane,at)` trước `previous` trong `claim`/`forceClaim`; `D-02` inverted + `DISPATCH-PRUNE-STATIC`; harness 36/36; build `c2d471eac11e` | Xong; `D-01/D-03/D-05` control; runtime UNKNOWN | — |
| P2-9 | `esm/modules/02-scene.mjs:112/127` | DONE — capture `won`, xoá candidate mới thua; `D-05` inverted + `DISPATCH-CLAIM-CLEANUP-STATIC`; harness 37/37; build `c00bc6266d16` | Xong; `D-01/D-03` control, settle-wait candidate được giữ; runtime UNKNOWN | — |
| P2-10 | `esm/modules/09-range-keeper310.mjs:93/152-216` | DONE — xoá helper + 10 call sites; harness 35/35; build `6f18ccb9b508` | Xong; `D-06` legacy control, `DEAD-WITHDRAW-STATIC` PASS | — |
| P2-11 | `esm/modules/81-tranh-ba-tu-phuong-pvp.mjs:147/164/188/212` | DONE — `releaseDispatch()` ở claim-fail + transform cast + normal cast; `P2-11-STATIC`; harness 38/38; build `b6dcf04a47a7` | Xong; `D-01/D-05` control, native cast path giữ nguyên; runtime UNKNOWN | — |
| P2-12 | `esm/modules/84-basic310-universal.mjs:92`, `71-kiem-khieu-basic.mjs:210` | DONE — tách guard `timer===null` (arm lại) và `pollMs===ms` (no-op); `REARM-STATIC`; harness 39/39; build `d2c7d98b934e` | Xong; poll rate/gameplay giữ nguyên; runtime UNKNOWN | — |

---

## 5. P3 — ổn định (P3-13 DONE)

| ID | File / line | Việc cần làm | Điều kiện hoàn thành |
|---|---|---|---|
| P3-13 | `16-phu-van-th.mjs:50`, `17-linh-lung-th.mjs:60`, `25-rune-boss.mjs:133-135` | DONE — identity guard trước `push`; `HOOK-DEDUPE-STATIC`; harness 40/40; build `e5ee67a17322` | Xong; `T-06` legacy control; runtime UNKNOWN |

---

## 6. Không làm (REJECTED / cần bằng chứng đặc biệt)

| Hành động | Lý do |
|---|---|
| Clear `lane.busy` trong `31-four-async-scans.stop()` | `finally:193` của callback cũ sẽ clear busy của instance mới → race lớn hơn |
| Clear `lane.pending` trong catch execute | Có thể replay action khi RPC thật đã gửi; comment `31:185` cấm |
| Thêm `11/17/31/00` vào `build.cjs` stop-list | Live patch hiện tại cố tình giữ chúng chạy; sẽ tắt automation đang chạy |
| Token/revoke dispatcher, đổi priority/TTL/settle/backdate | Thay đổi semantics đã được user xác nhận |
| Route movement `23/85/86` qua movement lane | Risk cao; chưa có trace |
| Đổi `PLAYER_ASK_*`, target logic, `KVPV_MODE` | Không phải root cause; pacer/single-writer có chủ đích |
| Chạy game/live/browser automation | Bị cấm ở phase này |
| Patch BUG-11 ACK correlation / BUG-12 async scheduler | `ACK-SCOPE-STATIC` + `SCHEDULER-SYNC-STATIC` cho thấy rủi ro latent/inert; cần trace ACK lạ hoặc callback async thật trước khi đổi contract |

---

## 7. Điều kiện hoàn thành chung cho mỗi task sửa

1. Có phê duyệt cụ thể ID.
2. Đọc lại 4 file protocol + source thực tế, xác nhận line/gate/owner.
3. Chỉ sửa đúng file/line của task; không cleanup/refactor đi kèm.
4. Chạy harness `node tests/forensic/kvpv-forensic-tests.mjs` + test đặc thù; `npm run build`; source/bundle diff review.
5. Cập nhật 6 docs bắt buộc theo `DEVELOPMENT_RULES.md` mục "Sau nhiệm vụ".
6. Commit source/build trong cùng turn; kèm build hash; không push.

---

## 8. Ghi nhận migration 2026-11-30 08:31 GMT+7

- Inventory: 10 file cũ COMPLETE/đã đối chiếu; 4 file bổ sung (`FILE_INDEX.md`, `TEST_REGISTRY.md`, `MODULE_MAP.md`, `RISK_REGISTER.md`) trước đó MISSING → đã tạo.
- Không file nào CONFLICTING; không quyết định kỹ thuật nào bị đảo ngược.
- Protocol 5 bước trước nhiệm vụ đã được ghi vào `MASTER_CONTEXT.md` và `DEVELOPMENT_RULES.md`.
- Hàng đợi P0-P3 giữ nguyên thứ tự; không task source nào được thêm/xoá.
- Ghi chú trên là trạng thái tại 08:31; P0-1 và các task khác đã hoàn tất sau đó — xem `HANDOFF.md` mục 13/14/15 và `CHANGELOG.md`.

---

## 9. Đóng bổ sung sau P3 — 2026-11-30 13:55 GMT+7

| Việc | Trạng thái | Evidence |
|---|---|---|
| TH300 kẹt gần goal 310 | DONE — `TQ_CAST_BAND=8`, positioning guard chỉ trong band, bỏ radial in-flight guard; build `75450bebe143` | CDP: boss mất 41.27B/208.7B HP trong 5s; fastCasts tăng |
| Linh Lung / Phu Van kẹt `validRange=false` | DONE — `goalFor(kind)=305` cho tháp, `09-modes` gọi `goalFor(scope.kind)`; build `903dd302ce5d` | `TOWER-GOAL-STATIC`; watcher 5p: `d 351.27→304`, `validRange=true`, fastCasts tăng, HP giảm |
| Queue P0–P3 | ĐÓNG phần có thể sửa ở mức source; không patch BUG-11/12 khi chưa có evidence | `HANDOFF.md` mục 15.9–15.12; `CURRENT_STATE.md` mục 10 |

---

## 10. BUG-13 — Lò luyện đơn Tiên Phủ (2026-11-30 14:10 GMT+7)

| Việc | Trạng thái | Evidence |
|---|---|---|
| Chẩn đoán gate | DONE — red 78 active, lò rảnh, energy đủ, nhưng `isInMission=true` dù `isCommonScene=true` và `curSceSwitchState=3` | CDP read-only acc `10228867268946` |
| Patch | DONE — mở rộng `svipContext(allowCommonMission)` cho riêng `runXianfu(78)`; không đổi handler 76/77/84/85-88 | `01-red-dot-module.mjs`, build `55705b6362d7` |
| Validate | harness 45/45, `node --check`, rebuild FULL/ESM/MANIFEST/Edge/Android | `CURRENT_STATE.md` mục 11 |
| Còn lại | Live verify chưa xong — tab game đang khởi động lại, worker extension thứ 2 chưa reconnect native | UNKNOWN |

---

## 11. BUG-14 — Xác nhận cast-hit cho sweep skill TH300 (2026-11-30 14:36 GMT+7)

| Việc | Trạng thái | Evidence |
|---|---|---|
| Truy nguyên nhân | DONE — nhánh `KVPV_SKILL_SWEEP_CAST` return sớm trước `ST.casts.push()`; `onHit()` reject `no_matching_pending_cast` | `08-range-evidence.mjs:3077-3078`, `:2780-2788`, `:3131` |
| Patch | DONE — ghi cast record ngay trong nhánh sweep; build `9e2c0dd69847` | `node --check`, harness 45/45, rebuild all artifacts |
| Mục tiêu | Calibration chọn skill có damage multiplier cao nhất (`1008→1001`) và adaptive pacing có sample thật | `defaultThOrder` đã damage-descending; chỉ thiếu confirmation |
| Còn lại | Live verify chưa xong vì tab dừng ở màn chọn server | UNKNOWN |

---

## 12. Auto-lock skill TH300 mạnh nhất — 2026-11-30 14:47 GMT+7

| Việc | Trạng thái | Evidence |
|---|---|---|
| Bật toggle | DONE — `W.KVPV_TQ_SINGLE_STRONGEST_TH=true` | `11-auto-tianquan.mjs:29` |
| Hạ ngưỡng | DONE — `minHitsPerSkill 3→2`, khớp `minCastConfirmations=2` | `08-range-evidence.mjs:884` |
| Build | `9a26d3c11a73`, harness 45/45, rebuild all artifacts | `CURRENT_STATE.md` mục 13 |
| Mục tiêu runtime | `tuyetHocCalibration.best` có ID, `locked=true`, `operation=STRICT`; skill lock theo damage trung bình | UNKNOWN (đợi tab load) |

---

## 13. BUG-15 — `37-reborn-goals.js` thiếu API stop/start (2026-11-30 15:24 GMT+7)

| Việc | Trạng thái | Evidence |
|---|---|---|
| Chẩn đoán | DONE — `desktopControl.pendingModules=['37-reborn-goals.js']`, global chỉ có `status` | CDP + `72-desktop-control.mjs:280/290` |
| Patch | DONE — thêm `start()` guard timer, public `start/stop/sync/inspect/levelGoal/status` | `37-reborn-goals.mjs`, build `a03a506de639` |
| Validate | harness 45/45, `node --check`, rebuild all artifacts | `CURRENT_STATE.md` mục 14 |
| Còn lại | Live verify chưa xong; lỗi red-dot handler 37 `TypeError ... length` vẫn riêng | UNKNOWN |

---

## 14. BUG-16 — Locked TH300 skill không được fast-cast ưu tiên (2026-11-30 16:35 GMT+7)

| Việc | Trạng thái | Evidence |
|---|---|---|
| Truy nguyên nhân | DONE — `selectSkill()` gate có STRICT, nhưng `fastCast()` gọi `KVPV_MAP_SKILL_SWEEP()` trực tiếp và hàm này xoay `thIds` theo catalog | `08-range-evidence.mjs:2694`, `:2325`, `:2121-2126`, `:2187-2192` |
| Patch 1 | DONE — `lockedTh` ưu tiên skill đã lock; build `6020668d8fdb` | `08:2125-2131/2193-2199`, `node --check` |
| Live | CDP actor `946`: `fastCasts 331→554`/15s nhưng `confirmed 1→2`, `locked=false`, `best=null`, boss đổi wave 3 lần → BUG-17, patch 1 vô hiệu | `.kvpv-live/diagnostics` CDP snapshot trong turn |
| Patch 2 | DONE — `preferredTh` = lock nếu có, ngược lại observed-best có `hits>=1`; build `6c7ea99a0efa` | `08:2126-2141/2202-2208`, `node --check`, build + Android, hash khớp |
| Live cuối | CDP build `6c7ea99a0efa`: observed-best `1006` (62.68B/hit) được thử trước, HP boss `376.32B→48.35B`/7.5s; calibration vẫn `locked=false`, fallback do cooldown vẫn còn | `CURRENT_STATE.md` mục 15, `HANDOFF.md` mục 19 |
| Còn lại | Không đổi ngưỡng calibration; nếu muốn STRICT thật sự cần quyết định riêng (BUG-17). Không có A/B cùng target nên không khẳng định DPS tăng tuyệt đối | — |

---

## 15. BUG-17 — Giữ calibration qua đổi wave (2026-11-30 16:55 GMT+7)

| Việc | Trạng thái | Evidence |
|---|---|---|
| Aggregate | DONE — `thCalibrationWave` theo scene, TTL 10 phút, dùng riêng cho calibration/observed-best; build `9d96c61d5e05` | `08:2297-2313`, commit `cee41a5` |
| Lock persistence | DONE — đổi occ trong cùng map không reset lock; chỉ reset khi đổi map | `08:2884-2892` |
| Observed-best | DONE — vòng lặp `preferredTh` đọc `calibRow()`; build `0110695d0fc8` | `08:2150`, commit `5b91daa` |
| Validate | `node --check`, build + Android, hash MANIFEST khớp; live xác nhận aggregate tăng dần qua wave; `locked=true` chưa thấy do game ra khỏi combat | `CURRENT_STATE.md` mục 16 |
| Còn lại | Đo lại khi game vào TQ ổn định: kỳ vọng `complete=true`, `best/locked` có ID. Không hạ ngưỡng proof | — |

---

## 16. BUG-18 — Thiên Quan áp sát trong cast band (2026-11-30 17:12 GMT+7)

| Việc | Trạng thái | Evidence |
|---|---|---|
| Chẩn đoán | DONE — `d=303.58`, goal `310`, cast band 8 → `standing_still` và cast, không có outward nudge | CDP acc `946`, build `0110695d0fc8` |
| Patch | DONE — nudge radial có movement claim + cooldown 1500ms + `mover.running()` gate, vẫn `fastCast()`; build `44a4ea995cd7` | `08:3500-3534`, commit `c03e464` |
| Validate | `node --check`, build + Android, hash khớp; build đã inject | `CURRENT_STATE.md` mục 17 |
| Còn lại | Đo lại khi vào TQ: `d` không đứng dưới ~306, `fastCasts` vẫn tăng, không conflict movement | UNKNOWN |

---

## 17. Tăng tần suất cast player + pet (2026-11-30 17:20 GMT+7)

| Việc | Trạng thái | Evidence |
|---|---|---|
| Player | DONE — far ask gap 30→20ms; clamp 8ms giữ nguyên | `00-skill-pacing.mjs:56`, build `d00717f8522f` |
| Companion | DONE — main 12→18/s, castsPerPoll 2→3, thần thú 4→6/s; clone-safe không đổi | `50-companion-combat.mjs:105/110/146-147` |
| Validate | `node --check` 2 file, build + Android, hash khớp; live `farGap=20`, main `18/3`, clone `5/1` | `CURRENT_STATE.md` mục 18 |
| Live | Acc `941` TQ `fastCasts 22.4/s` (trước ~15/s), companion clone cap 5/s; acc `946` ngoài TQ 1.2/s do không target | CDP 10s |
| Rủi ro | Nếu disconnect tăng, revert về 30/12/2/4 và clone vẫn 5/1 | — |

---

## 18. Ask gap 20ms toàn map (2026-11-30 17:22 GMT+7)

| Việc | Trạng thái | Evidence |
|---|---|---|
| Patch | DONE — `KVPV_ASK_GAP_MS` 50→20, far override vẫn 20; build `50aa8d92ad75` | `00-skill-pacing.mjs:52`, commit `87e64a3` |
| Validate | `node --check`, build + Android, hash khớp; live cả 2 tab `ask=20, far=20` | `CURRENT_STATE.md` mục 19 |
| Không đổi | Companion main 18/3, clone 5/1; cooldown/range/target/RPC/profile | D-36 |
| Rủi ro | Nếu disconnect tăng ở map thường, revert `KVPV_ASK_GAP_MS=50` | — |

---

## 19. Siết TH policy 800ms/3 basic (2026-11-30 17:25 GMT+7)

| Việc | Trạng thái | Evidence |
|---|---|---|
| Patch | DONE — base + tower `1500/4→800/3`, drift check package cập nhật; build `dac9e0c8a819` | commit `ce188a3` |
| Validate | `node --check` 2 file, build + Android, hash khớp; live `gap=800/streak=3` cả 2 acc | `CURRENT_STATE.md` mục 20 |
| Live gate | Acc `941` TQ `skipped +1/10s` (trước +7), `thCasts +2`; acc `946` `thCasts +7` dù ngoài TQ | CDP 10s |
| Còn lại | Không có A/B cùng boss; nếu server từ chối/DPS giảm thì revert 1500/4 | — |

---

## 20. Tăng độ chính xác đối chiếu damage (2026-11-30 17:28 GMT+7)

| Việc | Trạng thái | Evidence |
|---|---|---|
| Chẩn đoán | DONE — emission đúng 100%, không phải chọn nhầm skill; damage bị vứt do `serverAmbiguous` | CDP `KVPV_SKILL_CAST_VERIFY.status()` |
| Patch | DONE — attribute ambiguous hit cho pending cũ nhất, thêm counter; build `2833e498cd36` | `00-skill-async-observer.mjs:62/500-510/452`, commit `b72a314` |
| Validate | `node --check`, build + Android, hash khớp; live `attributedDelta=ambigDelta` 4/4 và 14/14 | `CURRENT_STATE.md` mục 21 |
| Còn lại | Chưa có A/B DPS cùng boss; nếu muốn giảm hẳn ambiguous phải bật strict chain (đổi tần suất) — cần quyết định riêng | — |

---

## 21. Supersede pending trùng skill/target (2026-11-30 17:32 GMT+7)

| Việc | Trạng thái | Evidence |
|---|---|---|
| Patch 1 | DONE — supersede mọi token cũ hơn 100ms; build `9c9a09e735ba` | commit `895a968` |
| Live 1 | `supersededDelta=0` vì token đã `confirmed=true` bị loại — REJECTED | CDP 10s |
| Patch 2 | DONE — chỉ supersede token emission-confirmed, chưa server-handled; build `83f08da5e3f3` | commit `2de656f`, `CURRENT_STATE.md` mục 22 |
| Live 2 | `superseded +25/+291`, emission vẫn 100%; chưa đủ server damage để chứng minh ambiguous giảm | CDP 10s |
| Còn lại | Đo lại khi có boss TQ/Linh Lung ổn định: kỳ vọng `serverAmbiguous/cast` giảm mà `emissionAccuracyPct` vẫn 100% | — |

---

## 22. Nâng cap companion chính 22/s (2026-11-30 17:36 GMT+7)

| Việc | Trạng thái | Evidence |
|---|---|---|
| Chẩn đoán | DONE — acc chính kẹt `18/18`, `safe_rate_wait`, không phải cooldown | CDP 10s |
| Patch | DONE — 18→22/s, 3→4 cast/poll, thần thú 6→8; build `a7bbb297cea0` | commit `587cca0` |
| Validate | `node --check`, build + Android, hash khớp; live `21.9/s` đúng cap 22, clone 5/s | `CURRENT_STATE.md` mục 23 |
| Rủi ro | Nếu disconnect, revert 18/3/6; clone vẫn 5/1/2 | — |

---

## 23. TH policy 500ms/2 basic (2026-11-30 17:42 GMT+7)

| Việc | Trạng thái | Evidence |
|---|---|---|
| Resume | DONE — hoàn tất các edit còn dang từ turn trước (base/tower + drift check) | commit `56f9c68` |
| Validate | `node --check` 2 file, build + Android, hash khớp; live `gap=500/streak=2` cả 2 acc | `CURRENT_STATE.md` mục 24 |
| Live | 10s: `fastCasts +300/+349`, `thCasts +13/+14`; `skipTh` vẫn tăng do native cooldown | CDP |
| Còn lại | Chưa A/B cùng boss; revert 800/3 nếu DPS giảm hoặc server từ chối | — |

---

## 24. A/B runtime (2026-11-30 17:48 GMT+7)

| Việc | Trạng thái | Evidence |
|---|---|---|
| Chạy A/B | DONE — 4 phase A→B→A→B trên cả 2 acc, 12s/phase, tính HP loss cùng `lastBossKey` | CDP Runtime.evaluate |
| Kết quả | Acc `941` A +10.8%; acc `946` B cao hơn nhưng window không đủ → UNKNOWN | `CURRENT_STATE.md` mục 25 |
| Restore | DONE — verify `ask=20/far=20/gap=500/streak=2/ccMain=22/4/ccClone=5/1` | CDP |
| Hành động | Giữ cấu hình hiện tại; không commit source/build; lặp A/B main khi boss ổn định | D-43 |

---

## 25. Watchdog ghép Tiên Tôn (2026-11-30 19:55 GMT+7)

| Việc | Trạng thái | Evidence |
|---|---|---|
| Chẩn đoán | DONE — module chỉ chờ khi `matState=1`, không retry; toggle tay gọi `_U4i()` + `_G4i()` | CDP + native function source |
| Patch | DONE — watchdog 20s, max 3/lượt, cooldown 20s, sau mọi gate; build `dff0f918c2dd` | commit `2758a8e` |
| Validate | `node --check`, build + Android, hash khớp; build nạp cả 2 acc | `CURRENT_STATE.md` mục 26 |
| Còn lại | Live-test phiên Tiên Tôn sau: kỳ vọng `matchRestarts` tăng khi kẹt >20s và vào trận nhanh hơn | UNKNOWN |

---

## 26. Cast trong giờ event far-ring (2026-11-30 19:58 GMT+7)

| Việc | Trạng thái | Evidence |
|---|---|---|
| Chẩn đoán | DONE — 3 gate: event-priority upcoming hold, scene arbiter chặn HitRun, centre-tap mover kẹt | CDP trước fix |
| Patch 1 | DONE — upcoming defer + centre-tap watchdog, build `02898053b686` | commit `6b15c1c` |
| Patch 2 | DONE — scene combat lease khi far-ring inside, build `344252a5e5c0` | commit `4bdda5b` |
| Validate | `node --check` 3 file, build + Android, hash khớp; build đã nạp nhưng event đóng | `CURRENT_STATE.md` mục 27 |
| Còn lại | Kỳ event sau kiểm tra HitRun không `OFF` vì `upcoming event`, `fastCasts` >0 trong lead, event vẫn vào lúc mở | UNKNOWN |

---

## 27. Skill package trong Tiên Duyên (2026-11-30 20:10 GMT+7)

| Việc | Trạng thái | Evidence |
|---|---|---|
| Chẩn đoán | DONE — main bị khóa 8001, package chỉ apply config không vào main path | CDP + source `86-tien-duyen` |
| Patch 1 | DONE — shared sweep cho cả 2 role, fallback native; build `fa3cbacce08b` | commit `686d1c4` |
| Patch 2 | DONE — dùng selector `_f7t` làm picker; build `add921abd019` | commit `a8d214b` |
| Patch 3 | DONE — ask-slot riêng cho Tiên Duyên; build `f9113cb19548` | commit `69d79a4` |
| Validate | `node --check`, build + Android, hash khớp; event đóng trước khi verify bản cuối | `CURRENT_STATE.md` mục 28 |
| Còn lại | Kỳ event sau: `packageCasts` tăng cả 2 acc, `fallback` giảm, rương/reward nguyên | UNKNOWN |

---

## 28. Sửa `_h._mvt` Tiên Duyên (2026-11-30 20:15 GMT+7)

| Việc | Trạng thái | Evidence |
|---|---|---|
| Chẩn đoán | DONE — wrapper selector bọc chồng do `installMain8001()` mỗi tick | CDP stack + source |
| Thử 1 | REJECTED — chuyển sweep sang selector hook vẫn `_h._mvt`, build `34364323d055` | commit `485fade` |
| Patch cuối | DONE — bỏ hook, cast từ timer qua verified cast; build `b0f603d0c442` | commit `6b6bd6f` |
| Validate | `node --check`, build + Android, hash khớp; live 6s `mvtExceptions=0`, `td.error=''` | `CURRENT_STATE.md` mục 29 |
| Còn lại | Kỳ event sau kiểm tra `packageCasts` tăng, fallback giảm, rương/reward nguyên | UNKNOWN |

---

## 29. Full package mọi map (2026-11-30 20:20 GMT+7)

| Việc | Trạng thái | Evidence |
|---|---|---|
| Patch | DONE — `packageScopeCheck()` theo key `map/kind`, status `appliedScopeKey`; build `1a804432521e` | commit `80a77b4` |
| Validate | `node --check`, build + Android, hash khớp; live `scopeKey=2994/OUTSIDE`, drift 0 | `CURRENT_STATE.md` mục 30 |
| Còn lại | Kiểm tra trên map event/sub-scene khác khi đổi map; đảm bảo không reset cursor có hại | — |

---

## 30. Hồng Hoang re-entry watchdog (2026-11-30 20:55 GMT+7)

| Việc | Trạng thái | Evidence |
|---|---|---|
| Chẩn đoán | DONE — không có `hong-exit` do bot; rời scene không rõ nguyên nhân, acc phụ có 2 lần enter sớm | CDP actions history |
| Patch | DONE — re-entry bounded 2 lần, gap 3s, trong 2 bản scheduler; build `d1c82e6d0480` | commit `56be115` |
| Validate | `node --check`, build + Android, hash khớp; build nạp nhưng event đóng | `CURRENT_STATE.md` mục 31 |
| Còn lại | Kỳ event sau kiểm tra `hong-enter` mới xuất hiện khi bị đẩy, không vượt 2 lần/lượt | UNKNOWN |

---

## 31. Profile 24/7 thận trọng (2026-11-30 21:50 GMT+7)

| Việc | Trạng thái | Evidence |
|---|---|---|
| Patch | DONE — ask 50/30, TH 800/3, companion 18/3, clone unchanged; build `c0cb3b2313d1` | commit `bd67a30` |
| Validate | `node --check` 2 file, build + Android, hash khớp; live config đúng, drift 0, 0 exception | `CURRENT_STATE.md` mục 32 |
| Giữ lại | Event/verify/re-entry/package fixes không đổi | D-50 |
| Còn lại | Theo dõi một chu kỳ event đầy đủ trước khi cân nhắc bật lại từng knob | — |

---

## 32. Far-ring nhanh, map khác thận trọng (2026-11-30 21:55 GMT+7)

| Việc | Trạng thái | Evidence |
|---|---|---|
| Patch | DONE — far 20ms/500-2/22-4, thường 50ms/800-3/18-3; build `0b6396bbda66` | commit `2d0d16d` |
| Validate | `node --check` 2 file, build + Android, hash khớp; live map thường đúng config, drift 0, 0 exception | `CURRENT_STATE.md` mục 33 |
| Còn lại | Khi vào TQ/LL/PV kiểm tra `ccMax=22/tempo=4` và `KVPV_TH_POLICY.status().minGapMs=500` | UNKNOWN |

---

## 33. Tăng cast cả 2 acc, cả 2 lớp (2026-12-01 13:16 GMT+7)

| Việc | Trạng thái | Evidence |
|---|---|---|
| Patch | DONE — ask `20/12`, main `22/4` map thường + `26/5` far, clone `12/2` (thần thú `8/10/4`); build `0c8183c9677a` | `CURRENT_STATE.md` mục 34 |
| Validate | DONE — build + Android, hash khớp; live `ask=20/far=12/cc=12` clone, `cc=26` main, `healthy=true`; đo 10s player ~37/s cả 2 | CDP |
| Giữ lại | Không xuống 8ms, không đụng cooldown/target/RPC/dispatch; floor guard inject lại sau rebuild | D-52 |
| Còn lại | Theo dõi disconnect trong chu kỳ farm dài; nếu căng hạ clone về `8/1` hoặc ask về `30/20` trước, không vội đụng TH base | — |

---

## 34. Thử profile 1ms, animation native (2026-12-01 13:22 GMT+7)

| Việc | Trạng thái | Evidence |
|---|---|---|
| Patch | DONE — ask `1/1`, TH `1/1` base+tower, companion `120/1/16` mọi role/map, visual `factor=1/unlimited=false`; build `b01d4ca3288a` | `CURRENT_STATE.md` mục 35 |
| Validate | DONE — build + Android, hash khớp; live `ask=1/far=1`, TH `[1,1,1,1]`, visual `[1,false,false]`, cc `[120,1,16]`, `healthy=true`; soak 30s không disconnect | CDP + D-53 |
| Giữ lại | Animation native (factor 1), native cooldown/animation/server/dispatch gate; floor guard inject lại | D-53 |
| Còn lại | Đây là thử nghiệm — cần soak dài hơn/kỳ event thật trước khi coi là profile treo 24/7; nếu disconnect rollback về `0c8183c9677a` | — |

---

## 35. Thần Thú không cast khi giữ pose native (2026-12-01 13:30 GMT+7)

| Việc | Trạng thái | Evidence |
|---|---|---|
| Chẩn đoán | DONE — acc `941` ~1/s, acc `946` 0/10s; `native_companion_cooldown` là gate `_jh.isPlaying` từ animation native + `no_ready_native_skill` (cd native 30-60s) | CDP |
| Patch | DONE — bỏ gate animation riêng `than_thu`, pose vẫn `factor=1`; build `15ad5f807fee` | `CURRENT_STATE.md` mục 36 |
| Validate | DONE — build + Android, hash khớp; +19/+15 lượt/10s, soak 30s +61/+48, stack guard sạch, actorAlive | CDP + D-54 |
| Còn lại | Theo dõi visual chồng pose và `no_ready_native_skill`; rollback nếu stack/disconnect | — |

---

## 36. Ngự thú cũng 1ms (2026-12-01 13:50 GMT+7)

| Việc | Trạng thái | Evidence |
|---|---|---|
| Chẩn đoán | DONE — ride ~1/s, bị `native_companion_cooldown` + `companion_cooldown_half` (0.05×1300≈65ms) | CDP |
| Patch | DONE — bỏ gate animation cho `ride`, thêm `rideNoCooldown` cho `MOUNT_SKILL_IDS`; build `981d2d73f5fb` | `CURRENT_STATE.md` mục 37 |
| Validate | DONE — build + Android, hash khớp; ride +460/+1239 lượt/20s, stack sạch, actorAlive; acc `946` CDP timeout transient lúc soak nhưng alive | CDP + D-55 |
| Còn lại | Theo dõi tải gửi cao (~62/s) trong chu kỳ dài; rollback nếu disconnect | — |

---

## 37. Chỉnh nhịp về 10ms (2026-12-01 13:57 GMT+7)

| Việc | Trạng thái | Evidence |
|---|---|---|
| Patch | DONE — ask `10/10`, TH `10/1`, companion gap `10ms` mọi lane; giữ bypass ride/Thần Thú; build `28361b336fa1` | `CURRENT_STATE.md` mục 38 |
| Validate | DONE — build + Android, hash khớp; live gaps `[10,10,10,10]`, flags vẫn true, `healthy=true`, stack sạch; acc `946` HP -282,22B/10s | CDP + D-56 |
| Còn lại | Theo dõi tải thực tế thấp hơn 1ms; rollback về `981d2d73f5fb` nếu user muốn lại 1ms | — |

---

## 38. Phúc Oa dao động trong Thiên Quan (2026-12-01 14:00 GMT+7)

| Việc | Trạng thái | Evidence |
|---|---|---|
| Chẩn đoán | DONE — `approachTarget()` move tới 30 đơn vị từ boss dù policyfar-ring cấm pet/fuwa vào boss; follower kéo ra 310 rồi lặp | source `50-companion` |
| Patch | DONE — early return `far_ring_hold` trong far-ring; build `79c8c40635c4` | `CURRENT_STATE.md` mục 39 |
| Validate | PARTIAL — build + Android, hash khớp; bundle có `far_ring_hold`; live build nạp, healthy, nhưng cả 2 tab đang `2101/OUTSIDE` | CDP |
| Còn lại | Vào Thiên Quan rồi kiểm tra `approachReason.fuwa='far_ring_hold'`, `approachMoves.fuwa` không tăng, fuwa không còn ra vào | UNKNOWN |

---

## 39. Ngự thú về 200ms (2026-12-01 16:52 GMT+7)

| Việc | Trạng thái | Evidence |
|---|---|---|
| Patch | DONE — `rideMinGapMs=200` mọi preset; `rateAllow()` chặn burst bỏ gap riêng cho ride; build `113d8c3b5cfd` | `CURRENT_STATE.md` mục 40 |
| Validate | DONE — build + Android, hash khớp; live gaps `[10,200]`, flags vẫn true, ride +8/+21 lượt/5s, stack sạch | CDP + D-58 |
| Còn lại | Theo dõi DPS vì ride giảm từ ~62/s xuống ~4/s; rollback nếu user muốn nhanh lại | — |
