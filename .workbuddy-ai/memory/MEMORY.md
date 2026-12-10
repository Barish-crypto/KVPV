# KVPV Memory (index)
Log: `.workbuddy-ai/memory/YYYY-MM-DD.md` · `CODEBASE_AUDIT.md`. Đổi code/build ghi cả hai.
Chi tiết: `ARCHITECTURE-NOTES.md` (build · policy · codebase facts: state/event/concurrency/ext/perf/security/verify/refactor/release) · `COMBAT-NOTES.md` (combat · scene · counter).

## Luật cứng
- Verify **chỉ** `npm run build` (+ `node build-android.cjs` khi đổi artifact). Không test/scenario/verify; không thêm script `test`.
- Sửa `esm/modules/*.mjs` rồi build; **không** sửa tay `KVPV_V1_FULL.js`/`KVPV_V1_ESM.js`/`MANIFEST.json`/patch/android.
- `build.cjs` tự chặn lệch manifest/index/scenario/control-schema/cargo ⇒ sửa nguyên nhân, đừng né.
- Không wrapper/style/test mới; chỉ 2 báo cáo `CODEBASE_AUDIT.md`, `OPTIMIZATION_REPORT.md`.
- Giữ: `allowKNB=false`, `ENTRY_POLICY.manual`, `EVENT_PRIORITY`, `GAP_SKILL_RETREAT`, `MAP_SKILL_SWEEP(_COMMIT)`, `PLAYER_ASK_AT`, `01.safeContext()`, `exit(reason)`, một cửa sổ = một sender (`01`→`03`→`04`), lane `player|companion|movement`.
- **Mỗi lỗi đơ phải TỰ SỬA** (watchdog trong module sở hữu controller, bounded/cooldown, giữ gate manual/event/UI/dead) + nói rõ tự sửa trong bao lâu.
- Commit ngay trong cùng lượt (kèm build hash), không push.
- **Counter 0 / `castAttempts` đứng yên ⇒ đọc `lastReason`/`modeStatus` TRƯỚC** rồi mới đoán tiếp.
- Bẫy lặp: gate `tqFive?.active()` đã giết 2 tính năng ngoài Tháp — gặp là kiểm tra ngay.

## Bẫy đã trả giá (đừng lặp)
- **Cờ 1 writer + 0 clearer = latch chết.** `__KVPV_UNIVERSAL_HALTED` bật trong `04-engine` scheduler, 0 chỗ tắt, bật trên `''` (map load) ⇒ đứng im + không cast tới F5. Owner id `defineProperty(writable:false, configurable:false)` ⇒ `actorNow()===OWN_ACTOR_ID` là **chứng minh** latch sai.
- **Biến thể tinh vi: clearer có tồn tại nhưng nhánh đọc tự chặn trước khi kịp xoá.** `ST.thAnimAt` ghi mỗi commit TH; `stallWatchdog` (`08:4590`) chặn suốt 2500 ms sau mỗi lần ghi. **ĐÍNH CHÍNH**: `animWait` true gần như luôn khi đang đánh là **bình thường** (cast ~1/s, animation ~1 s), không phải latch; đừng đọc `animWait` như "bị pose chặn" — đọc `posePlaying`.
- **Đổi 100% → 0% sau khi sửa thì phải đo lại trong CÙNG điều kiện tải.** Lần đo "sửa xong" của tôi rơi đúng lúc acc reload không target ⇒ `animWait` false vì không có pose, không phải vì code.
- **Mọi nhánh `return` của `pump()` phải `rearm()`** — return trước rearm = tự sát scheduler. `start()` chặn `!valid()` **trước** `watchMap` ⇒ heal phải gọi cả ở `start()`.
- Pause `m.auto` cần latch riêng (`62.S.pausedAuto`); `cancel()` xoá pending mà không trả auto.
- **Stage lease phải renew bởi người còn sở hữu.** `03.tuVuotObserve()` renew trước guard `job` ⇒ job `'ranh'` giữ lease ⇒ `02.conflict('combat')` trả `'native Tu Vuot'` ⇒ HitRun OFF, không cast.
- `stageState().inside` đã loại common scene ⇒ trong map thường `s.auto===true` chỉ là cờ leftover, **không** dùng chặn combat (`02-scene:505` cần `!commonScene`).
- **"Tự ngắt kết nối"**: chỉ 1 chỗ đứt socket — `02-scene.recoverStalledScene()` → `Main.instance.reloginHandler()`. Gate chặn common scene thường (trừ TQ `type===35`) + HitRun `phase==='FIGHT'`. `hold?.()===true` **sai** vì `hold()` trả object.
- `__getKVPV96` là alias dangling (3 call trong `04`, không import, `api.mjs` không có getter) ⇒ ReferenceError mỗi RETREAT/stop. Đã xoá. Sửa alias: grep cả import lẫn provider.
- **`castRateCap.override`** chỉ nhận `1..CAST_RATE_LIMIT`; reject mà vẫn báo `status().override` = nói dối. Đã nâng bound = `CAST_RATE_LIMIT`.
- **Ép cooldown TH**: ghi `row[1]=Date.now()` làm `thCooldownLeft()` hiểu là cast stamp ⇒ áp `TH_MIN_DUR_MS=7000` ⇒ `thReadyCount` về 0. Phải zero cả `row[1]`, `row[2]`, `ST.thCastAt[id]`.
- **`applyToScope()` chạy lại mỗi tick recovery** ⇒ mọi setter trong skill package phải **idempotent** (không reset phase về `'th'` vô hạn). `setHitRotate` đã sửa.
- Probe CDP qua bash: escape `$` trong `_O$` → `_O\$`, nếu không `$?` expand ⇒ lỗi "reading 'ins'" **giả**. Và `cdp-frame-eval.cjs` nhận **biểu thức inline** ở `argv[2]`, không phải đường dẫn file (truyền path ⇒ `SyntaxError: Unexpected token '.'`). Port **cố định 9222**, đừng truyền port: `node cdp-frame-eval.cjs "9222 <expr>"` eval số `9222` và in "9222" — trông như chạy được mà không eval gì.
- **`typeof KVPV_V1 === 'undefined'` + có `__KVPV_KEY_BRIDGE` KHÔNG phải bằng chứng extension lỗi** — `__KVPV_KEY_BRIDGE` là boolean của chính game, không phải bundle của ta. Nghĩa là client đang ở màn load/login; lúc đó **không đo được gì**, phải nói rõ là chưa verify chứ không suy diễn.
- **Trần/ngưỡng suy ra từ giá trị CHƯA BIẾT phải nới, không được siết.** `Math.min(cap, prev*2)` với `cap` fallback = sàn ⇒ dừng ngay bước đầu, tái tạo đúng mức phẳng vừa bỏ và tệ hơn. Viết `cap = real>0 ? real : 30000`, đừng viết `real>0 ? real : base`.
- **Kill switch ghi trong comment phải thật sự tắt được**: clamp `Math.max(1000, n)` đã vô hiệu hoá `=0`. Kiểm bằng cách đọc lại nhánh chứ không tin comment.
- **`cat >> file.md` bằng bash làm hỏng UTF-8 tiếng Việt** (mojibake `váº«n`). Ghi `.md` bằng Edit/Write.
- **Một policy có thể có nhiều cổng.** `tuyet_hoc_first` short-circuit weave ở **2** chỗ (`08:2821` `mapSkillSweep` = map thường, `08:4237` nhánh Tháp). Sửa một chỗ thì nửa còn lại vẫn 100% TH. Trước khi tin "đã sửa xong", `grep -n <tên policy>` và đếm cổng.
- **Watchdog chạy theo chu kỳ phải có điều kiện "đang khoẻ thì đừng đụng".** `recoverFarRing()` bị `09-modes` gọi mỗi ~4 s và xoá `ST.positioning`/`ST.moveGoal`/`resetRingRecovery()`/`ST.castBlock` + `forceClaim` lane movement **kể cả khi đang cast 0,9/s**. Đo bằng `farRecoveries` tăng 3 trong 12 s lúc `castAttempts` tăng 11.
- **"Đang khoẻ" KHÔNG được định nghĩa bằng một hành vi duy nhất.** Cổng khoẻ từng coi "vừa cast trong 3 s" là bằng chứng; khi target không castable (`outside_tianquan_native_combat`) thì `fastCast` là no-op ⇒ không bao giờ có cast ⇒ cổng **không bao giờ mở** ⇒ watchdog đập state mỗi ~3 s (đo `a3d7f44ccb2a`: `farRecoveries` 36→39/9 s, `farRecoveryHealthy` 0, 0 cast). Phải hỏi "có gì để sửa không", thêm `!castable` vào điều kiện + đếm `farRecoveryIdle`. Và: **chỉ xoá state di chuyển khi thật sự phải di chuyển** (`if(!inBand)`), còn `castBlock=null` thì vô điều kiện.
- **Cổng "im lặng bỏ qua" phải có counter** (`status().farRecoveryHealthy`), nếu không thì không chứng minh được nó chạy — và không ai biết nó có phải dead code.
- **Hàm chạy định kỳ trên vòng scan 1 ms**: không gọi `status()` nhiều lần trong cùng một hàm, và **không dùng `status()` khi module đã có accessor boolean** (`isEnabled()`…). `packageDrift` từng dựng `TH300.status()` 7 lần + `TRANSFORM10.status()` (1,1 ms) ⇒ 4,0 ms mỗi 2 s. Đo bằng `performance.now()` bọc N lần gọi, đừng ước lượng.

## Live
CDP `9222`, KVPV trong **iframe** `kvpv-tjqy-center.choingay.vn`, `.workbuddy-ai/output/cdp-frame-eval.cjs`; `KVPV_TH300.status()`, `KVPV_V1.build.id`; hot-reload 5–45 s (`KVPV` undefined lúc đó là bình thường). "2 acc" = junction `C:\Users\admin\.kvpv-edge-link`; Default `...946`, Profile3 `...941`.

## 2026-12-11 — continue from summary, probe thSlotMix on build c16309f7fa2c
- Build `c16309f7fa2c` (commit `8c5e4d8b`) live trên cả 2 acc. `thSlotMix` **chưa verify live** trước lượt này.
- Probe live qua CDP (`node .workbuddy-ai/output/cdp-frame-eval.cjs "<expr>"`): cả 2 acc đều `arm:true` nhưng `reason` là `outside_tianquan_native_combat` (acc ...946) và `ring_recovery_in_progress` (acc ...941). Do đó `slotMix` toàn 0, `cold:0`, `rej`/`self` chỉ có trên acc ...941 (119/29). `basicCasts`: 68 vs 63, `gapMs`: 7.1 vs 2.8.
- Kết luận: `thSlotMix` chỉ đầy khi acc có target (đang đánh boss Thiên Quan). Không đổi `cadence` mà chưa có số — theo lời khuyên cuối của phiên trước, chọn "(1) Chờ số" và chỉ khi có số mới đặt `weave: 2 → 1` hoặc giữ.

## Đang bật (do user ép, có kill switch)
- `CAST_RATE_LIMIT = 1e29` (`08-range-evidence`), tắt bằng `KVPV_MAX_CASTS_PER_SEC=14`.
- **`forceThCooldownZero()` nay MẶC ĐỊNH TẮT** (2026-12-10, build `a3d7f44ccb2a`; user đồng ý "bỏ ép cooldown"): chỉ zero khi `window.KVPV_TH_COOLDOWN_ZERO===true`. Đây là **gốc** của ult bị từ chối — nó che cooldown thật khỏi `thReadyGate` nên weave mời ult client không cast (đo `9959477c2430`: `rej` 35→39/5 s, `self` đứng). Phần chụp `row[2]→ST.thRealDur` đã tách ra **chạy vô điều kiện** (là phép đo, là trần backoff), đừng buộc nó vào cờ zero.
- Hệ quả của việc tắt: cung ult về đúng thực (Σ 1/dur = 0,5703 ult/s) ⇒ ult/giây **thấp hơn** các cửa sổ đo trước (các cửa sổ đó bị thổi lên bằng cast bị từ chối). **Không so damage chéo** với cửa sổ `forceThCooldownZero` đang bật.
- **Số TH sau backoff + `thSelfHold` (đo live `1bef0165b197`, 357 s, lúc đó zero còn bật)**: confirm TH 29–61%, TH = **11,8–32,4 B/attempt** vs basic 8001 = 7,51 ⇒ **TH tốt hơn basic 1,4–4,3×**. Kết luận cũ "ult kém basic 3×" **đã bị phủ định** — đừng dùng nó để hạ `cadence`.
- **Không so sánh chéo hai cửa sổ dps**: basic đổi id giữa các cửa sổ (8005 = 16,94 B, 8001 = 7,51 B) ⇒ chỉ kết luận trong cùng cửa sổ.
- **`TH_COLD` (`08:976`) chỉ được `thUcbRank` dùng; nhánh Tháp chọn bằng cursor** nên ult 0 hit vẫn chiếm 1/N slot. Đã sửa bằng `thPool` + `thColdSkips`.
- **Cooldown TH thật (đo live `609cbc6faab5`)**: 1001=7000, 1002=10000, 1003=13000, 1004=15000, 1005=17000, 1006=24000, 1007=30000, 1008=20000 ⇒ cung TH = **0,5703 ult/s**. `cadence=2` hoà vốn ở 1,14 basic/s. Chụp từ `row[2]` trong `forceThCooldownZero` **trước** khi zero (`ST.thRealDur`).
- **`stats().attempts` = cast đã dispatch, không phải ask** (`08:4527/4596`) ⇒ damage/attempt là mẫu số đúng.
- **Chẩn đoán đọc hàng client mà chính ta zero mỗi tick thì luôn nói dối** (`readyCount=8` khi cả 8 ult đang hâm). Đối chiếu bằng `effectiveReady`.
- **Tối ưu damage phải dùng damage/ATTEMPT, không phải damage/hit** (hit bỏ qua tỉ lệ cast bị từ chối).
- Xoay skill: **`hitRotate` TẮT** (nó là controller ngoài Tháp, `tqFive` vô hiệu nó; bật lên còn tắt damage-first ranking). Trong Tháp xoay bằng `comboPolicy.cadence` = `P.tuyetHoc.weave` = **1** (từ 2026-12-10, build `57989936bf3a`; trước đó 2) ⇒ TH → thường → TH → thường. **Điều kiện hoàn về 2**: `thGate.thSlotMix.overBasic` chiếm đa số (ult đang cướp basic sẵn sàng). Khe 500 ms chỉ áp cho **basic**, skill thường dùng `askGap()` 30 ms.
- **`comboPolicy.cadence` có HAI cổng đọc**: `08:2824` (`mapSkillSweep`) và `08:4322` (nhánh Tháp) — cùng nguồn, đổi `P.tuyetHoc.weave` là đổi cả hai. `configureCombo` (`08:2255`) nhận nguyên 1..60. Fallback `||2` tại `08:4322` **cố ý** khác giá trị gói: nếu fallback = 1 thì lỗi cấu hình âm thầm thành "ult mọi slot".
- **Hạ `cadence` 2 → 1 đổi BẢN CHẤT một nhánh lỗi.** `08:4408` `return -1` khi native không chọn đúng id vừa mời, và return **trước** khi cập nhật `tqBasicStreak`. `cadence=2` ⇒ chỉ mất 1 slot; `cadence=1` ⇒ mọi nhịp là nhịp ult ⇒ client từ chối là **đứng im tới hết cooldown thật 7–30 s**. Đã vá bằng `thReject(chosen)` trong nhánh `sweep` (backoff loại id, 8/8 bị giữ ⇒ `thIds` rỗng ⇒ basic chảy lại). Trước khi đổi bất kỳ tham số nhịp nào, đọc nhánh `return -1` của vòng chọn skill.

## Skill user-level
`kvpv-principal-engineering-orchestrator` (manager: classify → audit → route 15 skill → decompose → resolve conflict → build/commit → 1 report; không script riêng, không bịa skill/test) + 15 chuyên gia: `software-architecture`, `code-review`, `root-cause`, `js-node`, `algorithms` (chọn), `perf` (làm rẻ), `state`, `ext`, `event`, `concurrency`, `performance` (đo, không sửa), `security`, `test` (4 lớp, không thêm test), `refactor` (thi hành, 1 bước 1 commit), `release` (7 category, không push/tag/deploy). Mỗi skill có `scripts/*-scan.cjs` read-only; số liệu `references/` đo 2026-12-08 — **mở file xác nhận lại**.
