# KVPV Memory (index)

Log: `.workbuddy-ai/memory/YYYY-MM-DD.md`. Chi tiết kỹ thuật: `ARCHITECTURE-NOTES.md` (build · policy · state/event/concurrency/ext/perf/security/verify/release) · `COMBAT-NOTES.md` (combat · scene · counter). Mục dưới đây chỉ giữ luật cứng + bẫy đã trả giá.

## Luật cứng
- Verify **chỉ** `npm run build` (+ `node build-android.cjs` khi đổi artifact). Không test/scenario/verify; không thêm script `test`.
- Sửa `esm/modules/*.mjs` rồi build; **không** sửa tay `KVPV_V1_FULL.js`/`KVPV_V1_ESM.js`/`MANIFEST.json`/patch/android. `build.cjs` chặn lệch manifest/index/scenario/control-schema/cargo ⇒ sửa nguyên nhân.
- Không wrapper/style/test mới; chỉ 2 báo cáo `CODEBASE_AUDIT.md`, `OPTIMIZATION_REPORT.md`.
- Giữ: `allowKNB=false`, `ENTRY_POLICY.manual`, `EVENT_PRIORITY`, `GAP_SKILL_RETREAT`, `MAP_SKILL_SWEEP(_COMMIT)`, `PLAYER_ASK_AT`, `01.safeContext()`, `exit(reason)`, một cửa sổ = một sender (`01`→`03`→`04`), lane `player|companion|movement`.
- Mỗi lỗi đơ phải **tự sửa** (watchdog trong module sở hữu controller, bounded/cooldown, giữ gate manual/event/UI/dead) + nói rõ tự sửa trong bao lâu.
- Commit ngay trong cùng lượt (kèm build hash), **không push** — nhưng `.git/hooks/post-commit` tự push khi có upstream (`origin/main`); muốn không push thì tạm `mv` hook ra rồi trả lại, và phải nói thật đã làm gì.
- Counter 0 / `castAttempts` đứng yên ⇒ đọc `lastReason`/`modeStatus` **trước** rồi mới đoán.

## Bẫy đã trả giá (mỗi dòng = một lần sai thật)
- **Cờ 1 writer + 0 clearer = latch chết** (`__KVPV_UNIVERSAL_HALTED` từng bật trên `''` ⇒ đứng im tới F5). `pump()` nay chỉ coi actor id hợp lệ `/^[1-9]\d{4,24}$/` mới là đổi nhân vật, và nhánh "chưa đọc được" phải tự rearm 250 ms.
- **Mọi nhánh `return` của `pump()` phải `rearm()`**; `start()` chặn `!valid()` trước `watchMap` ⇒ heal phải gọi cả ở `start()`.
- **Clearer có tồn tại vẫn có thể vô dụng** nếu nhánh đọc tự chặn trước khi kịp xoá (`ST.thAnimAt` + `stallWatchdog` 2500 ms). `animWait` true khi đang đánh là **bình thường**; muốn biết bị pose chặn thì đọc `posePlaying`.
- **Đổi 100% → 0% sau khi sửa phải đo lại trong CÙNG điều kiện tải** (lần đo "sửa xong" rơi đúng lúc acc không target).
- **"Đang khoẻ" không được định nghĩa bằng một hành vi duy nhất.** `recoverFarRing` từng coi "vừa cast <3 s" là khoẻ; khi target không castable thì không bao giờ có cast ⇒ watchdog đập state mỗi ~3 s. Nay: `!castable` cũng là khoẻ + đếm `farRecoveryIdle`; chỉ xoá state di chuyển khi `!inBand`, `castBlock=null` vô điều kiện.
- **Bằng chứng hành vi phải là dấu thời gian của hành động thật** (`lastMove`, `moveGoal`, `lastInvocation`), **không** phải cờ mode (`ST.positioning`, `animWait`). Đã sai 2 lần.
- **Cờ mượn từ nơi khác không phải bằng chứng in-flight**: `19.install()` giữ instance cũ khi `status().running` true, nhưng `KVPV_FAST927` công bố `running` của **job Auto Daily** ⇒ hot-reload nào cũng `'preserved'` ⇒ code mới không bao giờ được cài tới F5. Nay `NO_PRESERVE_ON_RUNNING` chỉ cho preserve theo `pending|blocked`.
- **`delete` lên biểu thức gọi hàm là no-op** (`delete __getKVPVN()`), không xoá global. Transform ESM→bundle từng sinh ra lỗi này; grep `delete` phải phân biệt `delete obj[key]` (đúng) vs `delete fn()` (vô nghĩa). Đã sửa 2 chỗ trong `04-engine` (ASYNC_V35, BOSS_POSITION).
- **Một policy có thể có nhiều cổng** (`tuyet_hoc_first` từng short-circuit ở 2 chỗ: `mapSkillSweep` + nhánh Tháp). Trước khi tin "đã sửa xong", `grep -n <tên policy>` và **đếm cổng**.
- **Watchdog chạy theo chu kỳ phải có điều kiện "đang khoẻ thì đừng đụng"**, và cổng "im lặng bỏ qua" phải có counter (`farRecoveryHealthy`) nếu không thì không chứng minh được nó chạy.
- **Không gọi `status()` nhiều lần trong hàm chạy trên vòng scan 1 ms**; dùng accessor boolean (`isEnabled()`) khi có. Đo bằng `performance.now()`, đừng ước lượng.
- **Stage lease phải renew bởi người còn sở hữu** (`03.tuVuotObserve()` từng renew trước guard `job` ⇒ `02.conflict('combat')` trả `'native Tu Vuot'` ⇒ HitRun OFF).
- **Gọi bot qua `KVPV_BOT_MANAGER.delegate(role,{kind})` phải trùng đúng chuỗi trong `owns`** (`cast-stall.recover`, không phải `recover`), và `?? fallback` **không chạy** khi manager trả object `{ok:false,reason:'out-of-role'}` ⇒ trigger thành no-op. `KVPV_CAST_STALL_BOT.trigger()` đã vá: kind đúng + fallback `handleCastStallBot` khi `delegated?.ok!==true`.
- **Module chẩn đoán đơ phải cộng cả `KVPV_SKILL_ASYNC_OBSERVER.status().rotation.total`** (cast native 1039) vào chữ ký tiến trình, nếu không chuỗi cast native/Singularity bị đọc là đơ.
- **Daily travel chỉ là "cần tiến trình" khi `mover.running()===true`**; nhiệm vụ đứng yên (dung luyện) có mover stopped, không được coi là treo map.
- **Muốn di chuyển trong 3 map vòng xa (TQ/LL/PV) phải đăng ký với chủ lane**: `09-modes.guardEntryMove` chặn **mọi** native waypoint khi standstill scope, chỉ whitelist đúng điểm `KVPV_MOVE_ATTACK.beginCenterTap(point,ms)` hoặc waypoint ring-recovery đúng goal (`beginRingRecovery()`). Module nào gọi `mover.moveTo()` mà không đăng ký thì path bị nuốt **im lặng** (mọi status vẫn báo "đang chạy"). Vì vậy `09-range-keeper310.resyncWalk` phải `beginCenterTap` trước khi đi vào tâm, và `resyncExit` phải `beginRingRecovery` trước khi chạy ra 310.
- **Phase floor tính bằng ms = no-op**: `CENTRE_TAP_IN_MS/OUT_MS` từng là 8/12 ms ⇒ chưa đi được 1 unit đã sang phase kế ⇒ "vào tâm boss" không bao giờ xảy ra. Phase di chuyển phải kết thúc theo **hình học** (đến nơi / vào band) và chỉ dùng thời gian làm **trần**.
- **`08.tick` return sớm khi `KVPV_RECURSIVE_CAST_RUNNING`** ⇒ centre tap, probe, `rememberCentreBoss` (lastBossPos) đều **không chạy** khi Singularity 92 bật. Việc giữ vị trí trong map vòng xa lúc đó chỉ còn `09-range-keeper310` (timer riêng) — đừng đặt logic di chuyển mới vào 08 mà không kiểm tra cổng này.
- `stageState().inside` đã loại common scene ⇒ trong map thường `s.auto===true` chỉ là cờ leftover, **không** dùng chặn combat (`02-scene:505` cần `!commonScene`).
- **Toggle module của dashboard/monitor phải đi qua HỒ SƠ** (`.kvpv-live/desktop-controls.json` → `KVPV_DESKTOP_CONTROL.receive([profile])`), **không** gọi `start()/stop()` trực tiếp trong page: module cài-từ-hồ-sơ chỉ publish `sync/stop` (không có `start`) nên `canToggle=false` ⇒ không có nút, và `72.tick()` ghi đè lựa chọn tay mỗi khi có revision mới. **Preset ("Tắt tất cả") cũng vậy** — chỉ stop trong page thì hồ sơ vẫn all-on ⇒ F5/tick bật lại ⇒ "tắt không ăn". Và **không được `stop()` `KVPV_DESKTOP_CONTROL`/`KVPV_BOT_MANAGER`** trong all-off: mất mặt phẳng điều khiển thì không áp được hồ sơ nữa. Trạng thái phải đọc `profile.modules[file] !== false` (default ON) chứ **không** `=== true` (file cũ thiếu key ⇒ hiện TẮT sai). `API→file` chỉ map khi file sở hữu **đúng 1 API** — `04-engine.js` sở hữu ~40 alias legacy. Cổng 8765 trên máy bị `python -m http.server` khác chiếm ⇒ `npm run dashboard` không bind được; "dashboard" thực dùng là `npm run monitor` (3939).
- **"Tự ngắt kết nối" chỉ có 1 chỗ**: `02-scene.recoverStalledScene()` → `reloginHandler()`. `hold?.()===true` **sai** vì `hold()` trả object.
- **Ép cooldown TH**: ghi `row[1]=Date.now()` làm `thCooldownLeft()` hiểu là cast stamp ⇒ áp `TH_MIN_DUR_MS=7000` ⇒ `thReadyCount` 0. Phải zero cả `row[1]`, `row[2]`, `ST.thCastAt[id]`.
- **`applyToScope()` chạy lại mỗi tick recovery** ⇒ mọi setter trong skill package phải **idempotent**.
- **`castRateCap.override`** chỉ nhận `1..CAST_RATE_LIMIT`; reject mà vẫn báo `status().override` = nói dối.
- **Trần/ngưỡng suy ra từ giá trị CHƯA BIẾT phải nới, không siết**: `cap = real>0 ? real : 30000`, đừng `real>0 ? real : base`.
- **Kill switch ghi trong comment phải thật sự tắt được**: clamp `Math.max(1000,n)` từng vô hiệu hoá `=0`.
- **Pause `m.auto` cần latch riêng** (`62.S.pausedAuto`); `cancel()` xoá pending mà không trả auto.
- **Đọc hàng client mà chính ta zero mỗi tick thì luôn nói dối** (`readyCount=8` khi 8 ult đang hâm) — đối chiếu `effectiveReady`.
- **Tối ưu damage phải dùng damage/ATTEMPT** (`stats().attempts` = cast đã dispatch), không phải damage/hit.
- **Không so sánh chéo 2 cửa sổ dps** (basic đổi id: 8005 = 16,94 B vs 8001 = 7,51 B).
- Probe CDP: escape `$` (`_O\$`); `cdp-frame-eval.cjs` nhận **biểu thức inline** ở `argv[2]`, port **cố định 9222** — đừng truyền port (truyền vào thì nó eval số `9222` và in "9222").
- `typeof KVPV_V1 === 'undefined'` + có `__KVPV_KEY_BRIDGE` **không** phải extension lỗi — client đang ở màn load/login, lúc đó không đo được gì.
- Ghi `.md` dài bằng Edit/Write; bash `cat >>` làm mojibake tiếng Việt (hoặc ít nhất hiển thị sai trong shell).

## Live / công cụ
CDP `9222`, KVPV trong **iframe** `kvpv-tjqy-center.choingay.vn`, `.workbuddy-ai/output/cdp-frame-eval.cjs`; đọc `KVPV_TH300.status()`, `KVPV_V1.build.id`; hot-reload 5–45 s. "2 acc" = junction `C:\Users\admin\.kvpv-edge-link`; Default `...946`, Profile3 `...941`. Đo bằng `tq-timeline.cjs` / `combat-probe.cjs` / `th-why.cjs`.

## Trạng thái đang bật (có kill switch)
- `KVPV_FREEZE_HEAL` (`93-freeze-heal.js`, bật/tắt trong dashboard nhóm "Hệ thống & hỗ trợ"): watchdog đơ cast/treo map **mọi map**. 25 s không tiến trình ⇒ `CAST_STALL_BOT.trigger()` + `resetChain`; 90 s ⇒ map thường `SCENE_ENTRY_GUARD.reenter()` (vào lại cùng map, throttle 180 s), phó bản `exit()`→verify 6 s→`recover()` (02 tự throttle 10 phút). Vòng xa chỉ soft-heal, nhường `09-modes`. Không tự cast/move.
- `CAST_RATE_LIMIT = 1e29`, tắt bằng `KVPV_MAX_CASTS_PER_SEC=14`.
- `forceThCooldownZero()` **mặc định TẮT** (chỉ chạy khi `window.KVPV_TH_COOLDOWN_ZERO===true`); phần chụp `row[2]→ST.thRealDur` chạy **vô điều kiện** (là phép đo + trần backoff).
- Cooldown TH thật: 1001=7000, 1002=10000, 1003=13000, 1004=15000, 1005=17000, 1006=24000, 1007=30000, 1008=20000 ⇒ cung 0,5703 ult/s. TH = **11,8–32,4 B/attempt** vs basic 8001 = 7,51 ⇒ TH tốt hơn 1,4–4,3×.
- Xoay skill: `hitRotate` **TẮT**; trong Tháp xoay bằng `comboPolicy.cadence` = `P.tuyetHoc.weave` = **1** (2 cổng đọc: `08:2824` mapSkillSweep, `08:4322` nhánh Tháp). Fallback `||2` tại `08:4322` là **cố ý**.
- `cadence=1` biến nhánh `return -1` (native không chọn đúng id vừa mời) thành "đứng im tới hết cooldown thật" ⇒ đã vá bằng `thReject()` trong nhánh `sweep` (chỉ nhánh sweep mới là slot ult).

## Skill
`kvpv-principal-engineering-orchestrator` (manager: classify → audit → route 15 skill → decompose → resolve → build/commit → 1 report) + 15 chuyên gia (`software-architecture`, `code-review`, `root-cause`, `js-node`, `algorithms`, `perf`, `state`, `ext`, `event`, `concurrency`, `performance`, `security`, `test`, `refactor`, `release`). Mỗi skill có `scripts/*-scan.cjs` read-only; output là **candidate**, không phải finding — phải xác nhận trong source (scan từng báo sai "missing stop() with timers" cho 6 module thực ra đều có clear).
