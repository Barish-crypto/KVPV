# CURRENT_STATE — KVPV

> Cập nhật lần đầu: 2026-11-30 08:25 GMT+7. Bổ sung migration: 2026-11-30 08:31 GMT+7 (xem mục 8). Đọc sau `MASTER_CONTEXT.md` + `DEVELOPMENT_RULES.md`, trước khi đọc `HANDOFF.md` + `TASK_QUEUE.md`.
>
> Evidence tags: **CONFIRMED / LIKELY / POSSIBLE / UNKNOWN / REJECTED**. Không ghi điều chưa có bằng chứng là đã xảy ra runtime.

---

## 1. Trạng thái repository

| Item | Giá trị | Class |
|---|---|---|
| HEAD trước khi tạo AI_CONTEXT | `1d737ac` (`docs: add consolidated forensic repair master plan`) | CONFIRMED |
| Build ID hiện tại | `a03a506de639` (`MANIFEST.json:buildId`, reborn-goals API fix) | CONFIRMED |
| FULL SHA256 | xem `MANIFEST.json` sau rebuild P0-1 (hash cũ `703b97f9564...` chỉ còn lịch sử) | CONFIRMED |
| Source diff | `git diff HEAD -- esm build.cjs live runtime-v1.js package.json src` trống | CONFIRMED |
| Số module | 127 trong manifest; 125 initialized | CONFIRMED |
| Harness forensic | `tests/forensic/kvpv-forensic-tests.mjs`, sau reborn-goals API fix → 45/45 PASS (exit 0) | CONFIRMED |
| Test suite dự án | Không có; `package.json` không có script `test` | CONFIRMED |
| Tracked/untracked | Nhiều báo cáo forensic ở root vẫn **untracked** (xem mục 5) | CONFIRMED |

---

## 2. Đã hoàn thành

### 2.1 Source/build (các commit gần đây, CONFIRMED qua `git log`)
- `a023411` xoá 2 module dead (`01-identity`, `32-thac-an-cd0`), rebuild `54416ae14aaa`.
- `6d96e4a` dedupe desktop validator + drop dead exports, rebuild `810f87dc6fe4`.
- `805f677` remove residual dead bindings/double validation, rebuild `f62ff6ba1194`.
- `6278a02` perf: snapshot scope, bound evidence maps, clear copy timer, rebuild `157f6d2d47e9`.
- `094fed9` fix desktop profile key validation regression, rebuild `5a79c117daa3`.
- `8a6bce6` final complexity reduction, rebuild `e0e097e86b8b`.
- `8cc83fb` dispatcher `actorValid()` dùng immutable `W.__KVPV_OWN_ACTOR_ID`, rebuild `23775f2b454d`.
- `0a1f8a7` watchdog giữ owner `priority>=80`, rebuild `7a54b6e4fb8e`.
- `8e0046c` `11-auto-tianquan` / `17-linh-lung-th` track+clear timer/hook, rebuild `c83119a48f56`.
- `d7e6fd0`, `1d4e12b`, `1d737ac`, `72acec8` là docs-only; không rebuild.

### 2.2 Forensic
- Đọc toàn bộ 4 báo cáo gốc và đối chiếu source hiện tại.
- Tạo/đối chiếu 5 báo cáo tổng hợp + harness + `KVPV_REPAIR_MASTER_PLAN.md` (docs commit `1d4e12b`, `1d737ac`).
- Sửa các kết luận cũ sai: `31-map-radar`/`00-skill-observer` có `old.stop()`; live patch chỉ re-init bootstrap; `09-combat-engine` không có `await`; `KVPV_MODE` single writer.
- Harness 28/28 PASS nhưng **không** reproduce runtime game; mọi "CONFIRMED" là source-level trừ khi ghi rõ đã reproduce dispatcher.

---

## 3. Đang lỗi / đang có rủi ro source-level

| ID | Triệu chứng tiềm ẩn | Class | Evidence |
|---|---|---|---|
| BUG-01 | `ST.busy` kẹt vĩnh viễn nếu getter native ném trước `try` | CONFIRMED structural | `04-engine.mjs:32992/32994/32996/33012/33034`, caller `:33108` |
| BUG-02 | Stale `KVPV_TH300_RUNNING` sau `start()` throw → 71/84 tự yield | CONFIRMED source | `08:3703/3705`, `71:231`, `84:80` |
| BUG-03 | `43-context-brain` timer thứ hai sau live patch | CONFIRMED source / UNKNOWN runtime | `43:323/128`, `runtime-bundles.cjs:85/102`, `manifest.json:31` |
| BUG-04 | Radar latch `R.key` dù `no_verified_executor` | CONFIRMED | `31-map-radar:278/316/299-300` |
| BUG-05 | Dispatcher candidate write-before-verdict + stale `firstSeen` | CONFIRMED mechanism | `02-scene.mjs:110-112/125-127/95-96`, harness D-02/D-05 |
| BUG-06 | 14 sender không withdraw → starvation tới TTL | CONFIRMED code / LIKELY runtime | caller matrix; `02-scene.mjs:111` |
| BUG-07 | Movement lane nhả trước khi native move kết thúc | CONFIRMED runtime → FIXED source | `runtime-trace-20261130-0943.json`: 12/56 conflict, 4 `08-centre-tap`; guard `08:3785`/`:3907`; harness `P1-6-RUNTIME-GUARD-STATIC` |
| BUG-08 | `interrupted`/`pending`/`busy` sống qua await/cancel | CONFIRMED mechanism | `31-four-async-scans:152-154/164/179/186/193/244-245` |
| BUG-09 | Focus hook array push không dedupe | LIKELY | `16:49-50`, `17:59`, `25:134` |
| BUG-10 | `scheduleTick()` có thể mất re-arm | LIKELY | `84:92`, `71:210` |

Chi tiết: `AI_CONTEXT/BUG_REGISTRY.md`; kế hoạch: `KVPV_REPAIR_MASTER_PLAN.md`.

---

## 4. Chưa kiểm chứng / UNKNOWN

- Đã có trace CDP có sequence number cho 2 actor (`cdp-trace-*.json`, `linh-lung-watch-auto.json`); vẫn không khẳng định các bug source-level khác đã xảy ra trong game.
- Số timer/listener thực tế sau nhiều live patch chưa đo.
- Không có bằng chứng native `bag()`/`getItemCountById()` thực sự ném trong game.
- Không có bằng chứng lệnh native được gửi sau khi dispatcher mất ownership (mọi path claim→command đồng bộ).
- Stale `firstSeen`, ACK mismatch, adapter async của four-scans, duplicate hook, `scheduleTick` miss: đều chưa reproduce runtime.
- Không chạy game/browser/live mode trong giai đoạn này (theo yêu cầu).

---

## 5. Thay đổi chưa được xác nhận / chưa commit

| Item | Trạng thái | Ghi chú |
|---|---|---|
| 4 báo cáo gốc (`KVPV_SHARED_STATE_AUDIT.md`, `KVPV_SCHEDULER_AUDIT.md`, `KVPV_RACE_CONDITION_REPORT.md`, `KVPV_DISPATCHER_TRACE.md`) | UNTRACKED | Đã đọc và dùng làm bằng chứng; chưa commit |
| Các báo cáo forensic bổ sung (`KVPV_FORENSIC_REPORT.md`, `KVPV_RUNTIME_AUDIT.md`, `KVPV_EXECUTION_GRAPH.md`, `KVPV_DIAGNOSTIC_PLAN.md`, `KVPV_CALLER_CLEANUP_MATRIX.md`, `KVPV_CROSS_MODULE_FINDINGS.md`, `KVPV_DISPATCHER_REPRODUCTION.md`, `KVPV_DEPENDENCY_CHANGES.md`, `KVPV_RUNTIME_FAILURES.md`, `KVPV_RECOVERY_PLAN.md`) | UNTRACKED | Nội dung đã được tổng hợp vào docs đã commit; file gốc vẫn chưa track |
| `.workbuddy-ai/memory/2026-11-30.md` | MODIFIED | Workspace memory, không phải source production |
| `AI_CONTEXT/*.md` (10 file đầu) | COMMITTED `72acec8` | Docs-only; không rebuild |

---

## 6. Trạng thái phê duyệt (cập nhật 2026-11-30)

- User đã yêu cầu resume `TASK_QUEUE` và tự sửa/kiểm thử/cập nhật AI_CONTEXT; các ID P0-1..P3-13 đã áp dụng xong theo từng commit riêng (xem mục 2.1 và `CHANGELOG.md`).
- P0-3 vẫn ghi nhận rủi ro PvE tắt một nhịp trong `BUG-03`; không đảo ngược quyết định.
- P1-6 movement early-release: **mở lại bằng runtime trace và đã fix** — 4moveTo `08-centre-tap` xảy ra khi `mover.running()===true`; guard mới tại `08:3785`/`:3907`. Trace artifact: `.kvpv-live/diagnostics/runtime-trace-20261130-0943.json`.
- BUG-11 vẫn POSSIBLE nhưng đã có `ACK-SCOPE-STATIC` (owner riêng, done guard, 2 event code); BUG-12 INERT với `SCHEDULER-SYNC-STATIC`. Cả hai **không sửa** khi chưa có trace; sender không withdraw khác ngoài `81` chưa đổi.
- User đã chuyển sang **chế độ thu thập runtime trace** (2026-11-30 09:24); cơ chế chính là CDP 9222 tự động qua `scripts/cdp-trace-collect.cjs`. Trace đã thu và dùng để fix P1-6, TH300 và Linh Lung; xem `HANDOFF.md` mục 15. Không tự phát lệnh gameplay.

---

## 7. Điều kiện chuyển sang trạng thái "đang sửa"

Chỉ khi người dùng phê duyệt cụ thể từng ID. Khi đó:
1. Đọc lại 4 file protocol, mở source thực tế, xác nhận line còn đúng.
2. Áp đúng 1 fix / 1 commit.
3. Chạy harness + build + source review; cập nhật docs này, `TASK_QUEUE.md`, `BUG_REGISTRY.md`, `DECISION_LOG.md`, `CHANGELOG.md`, `HANDOFF.md`.
4. Không push.

---

## 8. Cập nhật migration 2026-11-30 08:31 GMT+7

| Item | Giá trị hiện tại | Class |
|---|---|---|
| HEAD sau khi khởi tạo AI_CONTEXT | `72acec8` (`docs: initialize AI_CONTEXT persistent project memory`) | CONFIRMED |
| HEAD mục 1 vẫn đúng | `1d737ac` là HEAD **trước** khi tạo AI_CONTEXT — giữ làm baseline lịch sử | CONFIRMED |
| Build ID | Không đổi: `c83119a48f56` (`MANIFEST.json:buildId`) | CONFIRMED |
| Source diff | `git diff HEAD -- esm build.cjs live runtime-v1.js package.json src` trống | CONFIRMED |
| Harness | 28/28 PASS (chạy lại 08:31), exit 0 | CONFIRMED |
| Module coverage | `SYSTEM_INVENTORY.md` liệt kê 127/127 module trong manifest; 0 missing | CONFIRMED |
| Tài liệu AI_CONTEXT | 10 file cũ + 4 file mới (`FILE_INDEX`, `TEST_REGISTRY`, `MODULE_MAP`, `RISK_REGISTER`) | CONFIRMED |
| Consistency audit | Không có CONFLICTING; các OUTDATED/INCOMPLETE là trạng thái/protocol, không đảo ngược quyết định kỹ thuật | CONFIRMED |
| Bug mới | Không phát hiện; BUG-01..12 giữ nguyên | CONFIRMED |
| Chờ phê duyệt | Mọi task P0-P3 vẫn chờ; chưa có fix nào áp dụng | CONFIRMED (ghi nhận tại 08:31, đã cũ) |

---

## 9. Cập nhật autonomous resume 2026-11-30 (sau P2-8)

| Item | Giá trị hiện tại | Class |
|---|---|---|
| User authorization | User yêu cầu resume `TASK_QUEUE`, tự sửa/kiểm thử/cập nhật AI_CONTEXT | CONFIRMED (turn hiện tại) |
| Build ID | `d91538504d1a` (sau P1-6 runtime fix) | CONFIRMED |
| Harness | 44/44 PASS, exit 0 (thêm `P1-6-RUNTIME-GUARD-STATIC`) | CONFIRMED |
| Source diff | `02-scene`, `81`, `84`, `71`, `16`, `17`, `25` + harness + artifacts build (mỗi patch 1 commit) | CONFIRMED |
| Đã fix thêm | BUG-05 (P2-8/P2-9), BUG-06 phần `81` (P2-11), BUG-10 (P2-12), BUG-09 (P3-13) | CONFIRMED source / UNKNOWN runtime |
| Còn lại | BUG-11 POSSIBLE/BUG-12 INERT; 8 conflict lane null/09-combat-engine là native path; context flapping 9 lần/257s với `th` true | CONFIRMED |
| Runtime trace mode | **TỰ ĐỘNG qua CDP 9222** — `scripts/cdp-trace-collect.cjs` thu cả 2 actor; trace 60s/acc có 0 conflict sau fix P1-6, acc `941` có 3 ACK trùng | CONFIRMED |

---

## 10. Trạng thái đóng 2026-11-30 13:55 GMT+7

| Item | Giá trị hiện tại | Class |
|---|---|---|
| HEAD | `2ceb926` (`docs: Linh Lung fixed and verified on both actors`) | CONFIRMED |
| Build ID | `903dd302ce5d` (`MANIFEST.json:buildId`) | CONFIRMED |
| Harness | 45/45 PASS (`TOWER-GOAL-STATIC`) | CONFIRMED |
| TH300 | Cast band `TQ_CAST_BAND=8`, positioning guard trong band, radial in-flight guard đã bỏ; CDP xác nhận boss mất HP thật | CONFIRMED |
| Linh Lung / Phu Van | `goalFor(kind)` trả 305 cho tháp, `09-modes` dùng `goalFor(scope.kind)`; watcher 5p xác nhận `d→304`, `validRange=true`, fastCasts tăng, HP giảm | CONFIRMED |
| P0–P3 | Đã đóng phần có thể sửa ở mức source; BUG-11 POSSIBLE/BUG-12 INERT giữ nguyên | CONFIRMED |
| verify.lock | Lock stale trỏ PID `7388` (đã chết) bị xoá; không rebuild | CONFIRMED |

---

## 11. Lò luyện đơn Tiên Phủ — 2026-11-30 14:10 GMT+7

| Item | Giá trị hiện tại | Class |
|---|---|---|
| Lỗi | acc `946`: red 78 active, lò rảnh, energy 18798, `isCommonScene=true`, `curSceSwitchState=3`, nhưng `isInMission=true` → `svipContext()` chặn mọi handler Tiên Phủ | CONFIRMED runtime CDP |
| Fix | `svipContext(allowCommonMission)` cho riêng red 78 đi qua khi common scene + switch state 3 + không có combat owner; handler khác giữ nguyên | CONFIRMED source `01-red-dot-module.mjs` |
| Build | `55705b6362d7`; FULL/ESM/MANIFEST/Edge/Android rebuild | CONFIRMED |
| Harness | 45/45 PASS; không thêm test suite | CONFIRMED |
| Live verify | Chưa xác nhận: sau reload tab, cả 2 tab vẫn ở màn hình "Game đang khởi động"; extension worker thứ 2 chưa reconnect native | UNKNOWN |

---

## 12. Bộ skill TH300 — 2026-11-30 14:36 GMT+7

| Item | Giá trị hiện tại | Class |
|---|---|---|
| Lỗi | Sweep cast của TH300 đi qua nhánh `KVPV_SKILL_SWEEP_CAST` ở `08:3077`, bỏ qua `ST.casts.push()` tại `:3131`; `onHit()` ở `:2780-2788` không tìm được cast nên `stats().hits`, `proofs` và calibration luôn 0 | CONFIRMED source |
| Ảnh hưởng | SCAN không bao giờ lock skill mạnh nhất; adaptive pacing `acceptedSamples=0`, `paceMs=1` dù boss vẫn mất HP | CONFIRMED runtime trước fix |
| Fix | Ghi pending cast ngay trong nhánh sweep, gồm `stats().attempts`, `ambiguousTH`, `metrics.cast()`; không đổi cooldown/range/target/RPC | CONFIRMED source |
| Build | `9e2c0dd69847`; FULL/ESM/MANIFEST/Edge/Android rebuild, harness 45/45 | CONFIRMED |
| Live verify | Chưa xong: reload tab để nhận build nhưng game dừng ở màn chọn server | UNKNOWN |

---

## 13. Auto-lock skill TH300 mạnh nhất — 2026-11-30 14:47 GMT+7

| Item | Giá trị hiện tại | Class |
|---|---|---|
| Toggle | `KVPV_TQ_SINGLE_STRONGEST_TH=true` trong `11-auto-tianquan.mjs:29` | CONFIRMED source |
| Ngưỡng | `thCalibration.minHitsPerSkill=2`, khớp `CFG.minCastConfirmations=2` | CONFIRMED source |
| Hệ quả | Khi có 2 hit được xác nhận, calibration lock `best` theo damage trung bình rồi chuyển `ST.mode='STRICT'` | CONFIRMED source `08:1397-1418` |
| Build | `9a26d3c11a73`; rebuild FULL/ESM/MANIFEST/Edge/Android, harness 45/45 | CONFIRMED |
| Live verify | Đang chờ tab reload xong; không tuyên bố đã lock runtime | UNKNOWN |

---

## 14. `37-reborn-goals.js` pending module — 2026-11-30 15:24 GMT+7

| Item | Giá trị hiện tại | Class |
|---|---|---|
| Triệu chứng | `desktopControl.reason='waiting_module_api'`, `pendingModules=['37-reborn-goals.js']` trên cả 2 acc | CONFIRMED runtime |
| Nguyên nhân | `W.KVPV_REBORN_GOALS` chỉ public `status()`, thiếu `stop/start` mà `72-desktop-control.mjs:280/290` yêu cầu | CONFIRMED source |
| Fix | Thêm `start()` có chặn timer trùng, public `start/stop/sync/inspect/levelGoal/status`, khởi tạo bằng `start()` | CONFIRMED source |
| Build | `a03a506de639`; rebuild FULL/ESM/MANIFEST/Edge/Android, harness 45/45 | CONFIRMED |
| Live verify | Chưa xác nhận sau reload; red-dot `TypeError ... length` của handler 37 vẫn là vấn đề riêng | UNKNOWN |

---

## 15. Ưu tiên skill TH300 đã lock trong fast-cast sweep — 2026-11-30 16:35 GMT+7

| Item | Giá trị hiện tại | Class |
|---|---|---|
| HEAD trước patch | `cc8ef04` (`a03a506de639`) | CONFIRMED |
| Lỗi | Auto-lock D-31 chỉ ảnh hưởng hook `selectSkill()`/`allowed()`; `fastCast()` lấy skill qua `KVPV_MAP_SKILL_SWEEP()` nên vẫn xoay 8 skill, loãng damage | CONFIRMED source `08:2121-2126/2187-2192/2694/2325` |
| Fix | `lockedTh` ưu tiên skill đã lock ở đầu `sweepIds`, `start=0` mỗi lượt, giữ phần còn lại làm fallback native-ready | CONFIRMED source `08:2125-2131/2193-2199` |
| Build | `6020668d8fdb` → `6c7ea99a0efa`; FULL `fe06e3cb…`, ESM `1e632ed3…`, rebuild Android; `node --check` OK, hash MANIFEST khớp bundle | CONFIRMED |
| Runtime | CDP actor `10228867268946`: build `6020668d8fdb` boss đổi wave 3 lần/15s, `fastCasts 331→554`, `confirmed 1→2`, `locked=false` → BUG-17. Build `6c7ea99a0efa` đã nạp và đo: cùng 1 boss `376.3B→48.3B` trong 7.5s (~43.7B/s), skill `1006` có mean `62.7B` được ưu tiên nhưng native cooldown vẫn bắt fallback sang skill khác; calibration vẫn `locked=false` | CONFIRMED |
| Quyết định mở rộng | `preferredTh` dùng observed-best (`hits>=1`) khi chưa lock; không hạ ngưỡng `verified`/proof | CONFIRMED source `08:2126-2141` |

---

## 16. BUG-17 — Calibration TH300 qua đổi wave — 2026-11-30 16:55 GMT+7

| Item | Giá trị hiện tại | Class |
|---|---|---|
| Build | `9d96c61d5e05` (aggregate) → `0110695d0fc8` (observed-best dùng aggregate) | CONFIRMED |
| Fix | `thCalibrationWave` map theo scene, TTL 10 phút; `onHit`/`expire`/sweep cập nhật; `tuyetHocCalibration()` đọc aggregate; lock giữ qua đổi occ cùng map | CONFIRMED source `08:1397-1403/2297-2313/2324/2846/2861-2864/2884-2892/3118/3175` |
| Ngưỡng | `minHitsPerSkill=2`, `maxUnconfirmedPerSkill=3`, `minCastConfirmations=2` không đổi; `verified()` per-occ không đổi | CONFIRMED |
| Live | Build `9d96…`: `attempts/unconfirmed` cộng dồn qua wave (VD acc `946`: `1005 0/2 → 0/3`, `1003 0/2` …). Build `011…` đã nạp cả 2 acc nhưng game chuyển `outside_tianquan_native_combat`, chưa thấy `complete/locked` | CONFIRMED / UNKNOWN |
| Commit | `cee41a5`, `5b91daa`; rebuild FULL/ESM/MANIFEST/Edge/Android, hash khớp | CONFIRMED |

---

## 17. Thiên Quan áp sát — BUG-18, build `44a4ea995cd7`

| Item | Giá trị hiện tại | Class |
|---|---|---|
| Triệu chứng | acc `946`: `kind=THIEN_QUAN`, `goal=310`, `d=303.58`, `reason=casting_native_skill`, `positioning=false`; vẫn trong `TQ_CAST_BAND=8` nên `standing_still` cast luôn | CONFIRMED live CDP |
| Fix | Nhánh castBand: nếu `goal-d>4`, mover không chạy và quá 1500ms thì claim movement, `moveTo` radial ra `goal`, rồi vẫn `fastCast()` | CONFIRMED source `08:3500-3534` |
| Build | `44a4ea995cd7`; FULL `64c6979c…`, ESM `9048d94e…`; rebuild Android, hash khớp | CONFIRMED |
| Live verify | Build đã inject cả 2 acc nhưng game chuyển `LINH_LUNG`/`EXPEDITION`, chưa đo `d` sau nudge | UNKNOWN |

---

## 18. Tăng tần suất cast — build `d00717f8522f`

| Item | Giá trị hiện tại | Class |
|---|---|---|
| Player | `KVPV_FAR_ASK_GAP_MS=20` (trước 30), vẫn clamp >=8ms; `KVPV_ASK_GAP_MS=50` ngoài far ring | CONFIRMED source `00-skill-pacing.mjs:52-56` |
| Companion | Main: `18 cast/s`, `3 cast/poll`, thần thú `6/s`; clone-safe giữ `5/s`, `1 cast/poll`, `2/s` | CONFIRMED source `50-companion-combat.mjs:105/110/146-147/170-171` |
| Live | Build đã inject cả 2 acc: `farGap=20`, main `rate=18/tempo=3`, clone `rate=5/tempo=1`. Acc `941` trong TQ: `fastCasts 22.4/s` trong 10.1s, companion `5/s` đúng cap; acc `946` ngoài TQ `1.2/s` do không target | CONFIRMED |
| Build | `d00717f8522f`; FULL `23d8adfc…`, ESM `a0bdae27…`; rebuild Android, hash khớp | CONFIRMED |
| Commit | `07f0cce`; không đổi cooldown/range/target/RPC/profile, không push | CONFIRMED |

---

## 19. Ask gap 20ms toàn map — build `50aa8d92ad75`

| Item | Giá trị hiện tại | Class |
|---|---|---|
| Global | `KVPV_ASK_GAP_MS=20` (trước 50); `KVPV_FAR_ASK_GAP_MS=20` giữ nguyên | CONFIRMED source `00-skill-pacing.mjs:52-58` |
| Companion | Main `18/s` + `3 cast/poll`; clone `5/s` + `1 cast/poll` — không đổi từ build trước | CONFIRMED |
| Live | Cả 2 tab build `50aa8d92ad75`: `ask=20, far=20`; acc `941` `LINH_LUNG`, acc `946` `OUTSIDE`; budget companion đúng như cấu hình | CONFIRMED |
| Commit | `87e64a3`; rebuild FULL/ESM/MANIFEST/Edge/Android, hash khớp; không push | CONFIRMED |

---

## 20. Siết TH policy — build `dac9e0c8a819`

| Item | Giá trị hiện tại | Class |
|---|---|---|
| Gate | `KVPV_TH_POLICY` base/tower `minGapMs=800`, `basicStreak=3` (trước 1500/4); package drift cập nhật | CONFIRMED source `00-skill-pacing.mjs:67-69`, `50-companion-combat.mjs:155/1043` |
| Live | Cả 2 tab build `dac9e0c8a819`, `gap=800/streak=3`; acc `941` TQ `skipped +1`/10s (trước +7), `thCasts +2`; acc `946` **đang OUTSIDE**, `thCasts +7` chỉ là bộ đếm `KVPV_TH_POLICY` chung trên map khác, không phải cast TH300 trong TQ | CONFIRMED |
| Không đổi | Ask gap 20ms toàn map, companion main 18/3, clone 5/1, native cooldown/animation/target/RPC | CONFIRMED |
| Commit | `ce188a3`; rebuild FULL/ESM/MANIFEST/Edge/Android, hash khớp; không push | CONFIRMED |

---

## 21. Độ chính xác đối chiếu damage — build `2833e498cd36`

| Item | Giá trị hiện tại | Class |
|---|---|---|
| Trước fix | `emissionAccuracyPct=100`, `mismatch=0` nhưng `serverAmbiguous=214/68`, `serverDamageRatePct=2.99%/0.6%`, damage bị vứt khi có nhiều pending cùng skill/target | CONFIRMED live CDP |
| Fix | `onServerDamage()` gán marker cho pending cũ nhất, flag các pending còn lại, thêm `serverAttributedAmbiguous`, vẫn `recordDamage()` | CONFIRMED source `00-skill-async-observer.mjs:62/500-510/452` |
| Live | Build `2833e498cd36` trên cả 2 acc; 10s: acc `941` `attributed +4 = ambiguous +4`, `serverConfirmed +11`; acc `946` `attributed +14 = ambiguous +14`, `serverConfirmed +16` | CONFIRMED |
| Không đổi | Cast/target/marker/cooldown/ask gap/companion budget; chỉ attribution telemetry + damage map | CONFIRMED |
| Commit | `b72a314`; rebuild FULL/ESM/MANIFEST/Edge/Android, hash khớp; không push | CONFIRMED |

---

## 22. Supersede pending cùng skill/target — build `83f08da5e3f3`

| Item | Giá trị hiện tại | Class |
|---|---|---|
| Fix | `expectCast()` supersede token cùng `id`/`targetKey` đã emission-confirmed, chưa server-handled, cũ hơn `100ms`; thêm counter `superseded` | CONFIRMED source `00-skill-async-observer.mjs:396-407/56/452` |
| Sửa lỗi | Bản `9c9a09e735ba` (`895a968`) lọc `prev.confirmed` nên không chạy; bản `83f08da5e3f3` (`2de656f`) chỉ supersede token đã có bằng chứng emission | CONFIRMED |
| Live | Cả 2 tab build `83f08da5e3f3`, 10s: `superseded +25/+291`, `emissionAccuracyPct=100`; không có cửa sổ server damage đủ để khẳng định ambiguous giảm | CONFIRMED / UNKNOWN |
| Không đổi | TTL 1500ms, cast frequency, cooldown, target, marker, companion budget | CONFIRMED |

---

## 23. Companion cap 22/s — build `a7bbb297cea0`

| Item | Giá trị hiện tại | Class |
|---|---|---|
| Patch | Companion chính `18→22/s`, `castsPerPoll 3→4`, thần thú `6→8/s`; clone giữ `5/1/2` | CONFIRMED source `50-companion-combat.mjs:105/110/146-147` |
| Trước | Acc chính `pet12+fuwa5+ride1=18/18`, reason `safe_rate_wait`, `backoff=0` | CONFIRMED live CDP |
| Sau | Acc chính `220 casts/10s = 21.9/s`, `window=22`, lanes `pet16/fuwa5/ride0/thần thú1`; clone `5/s` | CONFIRMED live CDP |
| Không đổi | Ask gap 20ms, TH policy 800/3, cooldown/range/target/RPC, verify logic | CONFIRMED |
| Commit | `587cca0`; rebuild FULL/ESM/MANIFEST/Edge/Android, hash khớp; không push | CONFIRMED |

---

## 24. TH policy 500ms/2 basic — build `ae11bfd22fe3`

| Item | Giá trị hiện tại | Class |
|---|---|---|
| Gate | `KVPV_TH_POLICY` base/tower `500ms/2 basic` (trước 800/3); drift check cập nhật | CONFIRMED source `00-skill-pacing.mjs:67-69`, `50-companion-combat.mjs:155/1043` |
| Live | Cả 2 tab build `ae11bfd22fe3`, `gap=500/streak=2`; 10s acc `941`: `fastCasts +300`, `thCasts +13`; acc `946`: `fastCasts +349`, `thCasts +14` | CONFIRMED |
| Không đổi | Ask gap 20ms toàn map, companion main 22/4, clone 5/1, cooldown/range/target/RPC | CONFIRMED |
| Commit | `56f9c68`; rebuild FULL/ESM/MANIFEST/Edge/Android, hash khớp; không push | CONFIRMED |

---

## 25. A/B runtime cấu hình cast — 2026-11-30 17:48 GMT+7

| Item | Kết quả | Class |
|---|---|---|
| A | `TH 500/2`, ask `20/20`, companion main `22/4`, clone `5/1` | CONFIRMED restore sau A/B |
| B | `TH 800/3`, ask `50/30`, companion main `18/3`, clone giữ `5/1` | CONFIRMED runtime config |
| Acc `941` | A `6.44B/s` vs B `5.81B/s` → **+10.8%**; 4 window đủ 11.8s, `fast 351/327/346/220` | CONFIRMED nhưng A/B ngắn |
| Acc `946` | Đang **LINH_LUNG tháp**, không phải TQ: A `62.9B/s` vs B `72.4B/s` (−13.2%); B window chỉ `6.3s`/`9.5s` do đổi wave/boss tháp | UNKNOWN / không kết luận |
| Quyết định | Giữ A, không revert; verify runtime restored đúng; không source/build change | CONFIRMED |

---

## 26. Tiên Tôn ghép tìm đối thủ chậm — build `dff0f918c2dd`

| Item | Giá trị hiện tại | Class |
|---|---|---|
| Triệu chứng | Vào được event nhưng lần đầu ghép lâu; tắt/bật auto tay thì vài giây có đối thủ | CONFIRMED user report |
| Nguyên nhân | `74-tien-ton-native-auto.mjs` thấy `atMatch=true` thì không toggle; thấy `matState=0/1` thì chỉ `native_matching_in_progress` → không gửi `rqBeginMatch()` mới. Live acc `941`: `autoNative=true`, `ownedAuto=false`, `queueAttempts=0` | CONFIRMED CDP + source |
| Native | `_U4i()` toggle `atMatch`; `_G4i()` = `checkEnterScene(2171) && _n_i() && rqBeginMatch()` | CONFIRMED CDP function source |
| Fix | Watchdog `matState=1` >=20s → `_U4i()`×2 + `_G4i()`, max 3/lượt, cooldown 20s, sau mọi gate khác; thêm `matchRestarts/matchStuckRetries/matchStuckMs` vào status | CONFIRMED source `74-tien-ton-native-auto.mjs` |
| Validate | `node --check`, build + Android, hash khớp; build đã nạp nhưng event `daily_or_event_disabled`, `challengeLeft=0` → chưa live-test được | UNKNOWN |
| Commit | `2758a8e`; không push | CONFIRMED |

---

## 27. Tranh thủ cast trong giờ event — builds `02898053b686` / `344252a5e5c0`

| Item | Giá trị hiện tại | Class |
|---|---|---|
| Nguyên nhân 1 | `62-event-priority.mjs` hold theo reservation 5 phút trước event; TQ bị `yield_to_vinh_du`, `stageEnabled=false` | CONFIRMED live CDP |
| Nguyên nhân 2 | `02-scene.mjs` trả `upcoming event vinh_du` khi `acquire('combat','hitrun')` → HitRun `OFF` → TH300 không có owner | CONFIRMED live CDP |
| Nguyên nhân 3 | LL/PV kẹt `centre_tap_native_move_in_flight` do `mover.running()` không tiến triển | CONFIRMED live CDP |
| Fix | Upcoming event defer khi đang trong far-ring boss; combat lease được phép trong ring; centre-tap watchdog 1.2s; event vẫn yield lúc mở | CONFIRMED source `62-event-priority.mjs:155-164/270-282`, `02-scene.mjs:405-412`, `08-range-evidence.mjs:882/3989-4008` |
| Validate | `node --check` 3 file, build + Android, hash khớp; build nạp nhưng event đóng/cả 2 OUTSIDE → chưa đo được DPS | UNKNOWN |
| Commit | `6b15c1c`, `4bdda5b`; không push | CONFIRMED |

---

## 28. Gói skill trong Tiên Duyên map 2812 — builds `fa3cbacce08b` / `add921abd019` / `f9113cb19548`

| Item | Giá trị hiện tại | Class |
|---|---|---|
| Trước | `reason=main_boss_8001`, `filtered=2927/6826`, main bị khóa 8001; `marryBattle.nativeOnly=true` | CONFIRMED live CDP |
| Fix | `86-tien-duyen-dai-chien` bỏ filter 8001, redirect native attack qua `KVPV_MAP_SKILL_SWEEP(_COMMIT)`, `mainBoss()` nhận mọi role, fallback native khi sweep rỗng | CONFIRMED source |
| Sửa lỗi | Picker phải là `selector._f7t`, không phải `combat.combat`; dành slot ask riêng rồi restore `KVPV_PLAYER_ASK_AT` | CONFIRMED source |
| Live | Bản giữa: `reason=boss_skill_package`, acc `946` `packageCasts +1/10s`, acc `941` vẫn fallback; manual sweep chọn `8005`. Bản cuối nạp xong event đóng, cả 2 map 2021 | CONFIRMED / UNKNOWN |
| Commit | `686d1c4`, `a8d214b`, `69d79a4`; rebuild FULL/ESM/MANIFEST/Edge/Android, hash khớp; không push | CONFIRMED |

---

## 29. Lỗi `_h._mvt is not a function` trong Tiên Duyên — build `b0f603d0c442`

| Item | Giá trị hiện tại | Class |
|---|---|---|
| Lỗi | `Uncaught TypeError: _h._mvt is not a function` tại native `_f.combat`; stack `sweepPick → guardedNative → wrapper → trackCast → combat` | CONFIRMED CDP |
| Nguyên nhân | `installMain8001()` chạy mỗi `reconcile()` → wrapper selector bị bọc chồng → native picker quay lại hook → gọi `combat()` với đối số selector | CONFIRMED source/generated bundle |
| Fix | Bỏ hook selector/combat; `castPackage()` chạy từ timer 250ms, hỏi shared sweep, commit, gọi `KVPV_SKILL_CAST_VERIFY.cast()` | CONFIRMED source `86-tien-duyen-dai-chien.mjs:153-171` |
| Live | 6s sau nạp build `b0f603d0c442`: `mvtExceptions=0`, `td.error=''`; event đã đóng (`map=2992`) nên chưa đo package cast trên boss | CONFIRMED / UNKNOWN |
| Commit | `485fade` (thử selector hook), `6b6bd6f` (bỏ hook); rebuild FULL/ESM/MANIFEST/Edge/Android, hash khớp; không push | CONFIRMED |

---

## 30. Full skill package mọi map — build `1a804432521e`

| Item | Giá trị hiện tại | Class |
|---|---|---|
| Patch | `packageScopeCheck()` trong `sync()` gọi `applyToScope(map/kind)` khi đổi map; thêm `appliedScopeKey` | CONFIRMED source `50-companion-combat.mjs:984-1001/836-842/964` |
| Phạm vi | Mọi map, kể cả event; `TRU_TIEN` vẫn basic-only, tower goal 305, map khác 310 | CONFIRMED |
| Live | acc `946` build `1a804432521e`, `scopeKey=2994/OUTSIDE`, `drift=0`, `lastError=''` | CONFIRMED |
| Không đổi | Clone-safe, farSupport, cooldown/animation/range/target/RPC; không wrap native method | CONFIRMED |
| Commit | `80a77b4`; rebuild FULL/ESM/MANIFEST/Edge/Android, hash khớp; không push | CONFIRMED |

---

## 31. Hồng Hoang bị đẩy ra — build `d1c82e6d0480`

| Item | Giá trị hiện tại | Class |
|---|---|---|
| Quan sát | Trước fix cả 2 acc vào `map=2181`, `sceneType=17`, `job=honghoang`, `step=collecting` (chính 10/20, phụ 16/20); actions history không có `hong-exit`, có `hong-enter` lặp sớm | CONFIRMED CDP |
| Fix | `followHong()` ở `03-daily-core` + `04-engine`: re-entry `rqEtScene` khi ra common scene trong giờ event, tối đa 2 lần/lượt, gap 3s, check eventOpen/full/team/mission/blocked | CONFIRMED source |
| Validate | `node --check` 2 file, build + Android, hash khớp; build nạp cả 2 acc nhưng event đã đóng (`job=rảnh`, map 2021/2997) | CONFIRMED / UNKNOWN |
| Commit | `56be115`; không push | CONFIRMED |

---

## 32. Profile 24/7 thận trọng — build `c0cb3b2313d1`

| Item | Giá trị hiện tại | Class |
|---|---|---|
| Ask | `KVPV_ASK_GAP_MS=50`, `KVPV_FAR_ASK_GAP_MS=30` | CONFIRMED live |
| TH | `minGapMs=800`, `basicStreak=3` (base + tower, drift check đồng bộ) | CONFIRMED live |
| Companion | Main `18/s`, `3 cast/poll`, thần thú `6/s`; clone `5/1/2` | CONFIRMED live |
| Giữ lại | Mọi fix event/verify/re-entry/package; không revert logic | CONFIRMED source |
| Live | acc `946` build `c0cb3b2313d1`, `drift=0`, `appliedScopeKey=2152/OUTSIDE`, `KVPV_INIT_ERRORS={}`, 0 exception/5s | CONFIRMED |
| Commit | `bd67a30`; rebuild FULL/ESM/MANIFEST/Edge/Android, hash khớp; không push | CONFIRMED |

---

## 33. Profile nhanh riêng far-ring — build `0b6396bbda66`

| Item | Giá trị hiện tại | Class |
|---|---|---|
| Map thường | ask `50ms`, TH `800/3`, companion main `18/3`, thần thú `6`, clone `5/1/2` | CONFIRMED live |
| Far-ring | ask `20ms`, TH `500/2` cho cả TQ/LL/PV, companion main `22/4`, thần thú `8`, clone unchanged | CONFIRMED source |
| Live | acc `946` map `2152` (thường): `ask=50/far=20/gap=800/streak=3/tower=500-2/cc=18/3`, `appliedScopeKey=2152/OUTSIDE`, drift 0, 0 exception | CONFIRMED |
| Giữ lại | Mọi fix event/verify/re-entry/package; không wrap native | CONFIRMED |
| Commit | `2d0d16d`; rebuild FULL/ESM/MANIFEST/Edge/Android, hash khớp; không push | CONFIRMED |

---

## 34. Tăng nhịp cast cả player + companion, mọi map — build `0c8183c9677a`

| Item | Giá trị hiện tại | Class |
|---|---|---|
| Ask | `KVPV_ASK_GAP_MS=20` (mọi map), `KVPV_FAR_ASK_GAP_MS=12` (TQ/LL/PV); vẫn không xuống dưới 8ms | CONFIRMED live |
| TH | base vẫn `800/3`, tower `500/2` (không đụng drift check) | CONFIRMED source |
| Companion | Main map thường `22/s, 4/poll, thần thú 8`; far `26/s, 5/poll, thần thú 10`; clone `12/s, 2/poll, thần thú 4` | CONFIRMED live |
| Giữ lại | Clone vẫn thấp hơn main; native cooldown/animation/server gate, dispatch, target, RPC, event/verify/re-entry/package fixes không đổi | CONFIRMED |
| Live 10s | acc `941`: companion `+108` lượt (~10.8/s), player `+372` (~37/s); acc `946`: companion `+13` (native cooldown kẹt, không phải cap), player `+375` (~37/s); `package.healthy=true` cả 2 | CONFIRMED CDP |
| Floor guard | `KVPV_CHAN_NHAY_TANG_LANH_DIA` bị mất lúc nạp build, đã inject lại; `installed=true` cả 2 | CONFIRMED |
| Commit | `ce6985a`; rebuild FULL/ESM/MANIFEST/Edge/Android, hash khớp; không push | CONFIRMED |

---

## 35. Profile thử nghiệm 1ms, giữ animation native — build `b01d4ca3288a`

| Item | Giá trị hiện tại | Class |
|---|---|---|
| Ask / TH | `KVPV_ASK_GAP_MS=1`, `KVPV_FAR_ASK_GAP_MS=1`; TH base + tower `1ms/1 basic` | CONFIRMED live |
| Companion | Mọi role/map: `120/s`, `minGapMs=1`, `16 cast/poll`, thần thú `120/s` gap `1ms` | CONFIRMED live |
| Animation | `KVPV_COMBAT_VISUAL.factor=1`, `unlimited=false`, `governor=false` — pose pet/FAST vẫn native; player vốn native | CONFIRMED live |
| Drift | `KVPV_SKILL_PACKAGE.status().healthy=true` cả 2; drift thPolicy giờ so với `P.thPolicy.base` thay vì hardcode `800/3` | CONFIRMED source/live |
| Soak | 30s: actorAlive=true cả 2, không disconnect; companion +25/+33 lượt (~1/s) vẫn kẹt `native_companion_cooldown`, player acc chính +453/10s (~45/s) | CONFIRMED CDP |
| Guard | Floor guard inject lại sau mỗi rebuild, `installed=true` cả 2 | CONFIRMED |
| Commit | `2858711`; rebuild FULL/ESM/MANIFEST/Edge/Android; không push | CONFIRMED |

---

## 36. Thần Thú cast ở 1ms, giữ pose native — build `15ad5f807fee`

| Item | Giá trị hiện tại | Class |
|---|---|---|
| Gate | `50-companion-combat.mjs::follow()` bỏ `_jh.isPlaying` riêng cho `key==='than_thu'`; các companion khác vẫn giữ gate | CONFIRMED source |
| Giữ lại | `factor=1` (pose native), native cooldown/target/range/server, client cooldown 0.05×cd vẫn áp | CONFIRMED live |
| Status | `thanThuAnimationBypass=true`, `nativeStackGuard=false`, `KVPV_SKILL_PACKAGE.healthy=true` cả 2 | CONFIRMED live |
| Đo | 10s: thần thú +19 / +15 lượt (trước +10 / 0); soak 30s +61 / +48 (~2/s), không stack error, actorAlive=true | CONFIRMED CDP |
| Commit | `22fef6b`; rebuild FULL/ESM/MANIFEST/Edge/Android; không push | CONFIRMED |

---

## 37. Ngự thú cast 1ms — build `981d2d73f5fb`

| Item | Giá trị hiện tại | Class |
|---|---|---|
| Gate | `follow()` bỏ `_jh.isPlaying` cho cả `key==='ride'`; `rideNoCooldown` bỏ client gate `0.05×cd` cho `MOUNT_SKILL_IDS` | CONFIRMED source |
| Giữ lại | Pose native `factor=1`, native cooldown 30s của illusion, server cooldown/target/range, clone/main cùng budget 120/1/16 | CONFIRMED live |
| Status | `rideNoCooldown=true`, `rideAnimationBypass=true`, `thanThuAnimationBypass=true`, `healthy=true`, `nativeStackGuard=false` | CONFIRMED live |
| Đo | 20s: ride +460 (~23/s) acc `941`, +1239 (~62/s) acc `946`; soak 30s acc `941` +1616, acc `946` alive nhưng CDP timeout transient do main-thread bận | CONFIRMED CDP |
| Commit | `153f77d`; rebuild FULL/ESM/MANIFEST/Edge/Android; không push | CONFIRMED |

---

## 38. Nhịp 10ms, giữ bypass ride/Thần Thú — build `28361b336fa1`

| Item | Giá trị hiện tại | Class |
|---|---|---|
| Ask / TH | `KVPV_ASK_GAP_MS=10`, `KVPV_FAR_ASK_GAP_MS=10`; TH base+tower `10ms/1 basic` | CONFIRMED live |
| Companion | `minGapMs=10` cho global/pet/fuwa/ride/thần thú; cap vẫn 120/s, 16 cast/poll | CONFIRMED live |
| Giữ lại | `rideNoCooldown`, `rideAnimationBypass`, `thanThuAnimationBypass`, pose `factor=1`, server cooldown/target/range | CONFIRMED live |
| Live | `healthy=true`, `nativeStackGuard=false`, guard inject lại; acc `946` cùng boss HP giảm 282,22B/10s (~28,2B/s) | CONFIRMED CDP |
| Commit | `b9ceed4`; rebuild FULL/ESM/MANIFEST/Edge/Android; không push | CONFIRMED |

---

## 39. Giữ Phúc Oa ở vòng ngoài khi far-ring — build `79c8c40635c4`

| Item | Giá trị hiện tại | Class |
|---|---|---|
| Nguyên nhân | Comment module yêu cầu pet/fuwa không đi vào boss ở 3 map far-ring, nhưng `approachTarget()` vẫn `moveTo` tới `stopDistance=30`; follower kéo ra vòng 310 rồi lặp | CONFIRMED source |
| Fix | `approachTarget()` trả `far_ring_hold`, reset `approachSince`, không gọi `moveTo` khi `farRingScope()`; casting vẫn chạy qua farSupport | CONFIRMED source/bundle |
| Giữ lại | Map thường vẫn approach cũ, cap 120/s, gap 10ms, ride/Thần Thú bypass, pose native | CONFIRMED source |
| Live | Build nạp cả 2, `healthy=true`, guard inject lại; **chưa verify** vì cả 2 đang map `2101/OUTSIDE` | PENDING |
| Commit | `e652493`; rebuild FULL/ESM/MANIFEST/Edge/Android; không push | CONFIRMED |

---

## 40. Ngự thú 200ms — build `113d8c3b5cfd`

| Item | Giá trị hiện tại | Class |
|---|---|---|
| Ride gap | `rideMinGapMs=200` ở runtime + mọi preset (main/clone/far); các lane khác vẫn `10ms` | CONFIRMED live |
| Burst | `rateAllow()` không cho `key==='ride'` dùng đường burst bỏ gap; lane khác giữ nguyên | CONFIRMED source |
| Giữ lại | `rideNoCooldown`, ride/Thần Thú animation bypass, cap 120/s, 16 cast/poll, far-ring hold, nhịp ask 10/10 | CONFIRMED live |
| Đo | 5s: ride +8 (~1,6/s) acc `941`, +21 (~4,2/s) acc `946` — đúng trần 5/s của 200ms; `healthy=true`, stack sạch, guard inject lại | CONFIRMED CDP |
| Commit | (xem `git log` trong turn này); rebuild FULL/ESM/MANIFEST/Edge/Android; không push | PENDING |
