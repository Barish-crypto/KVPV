# KVPV Memory (index)

Log: `.workbuddy-ai/memory/YYYY-MM-DD.md`. Chi tiết kỹ thuật: `ARCHITECTURE-NOTES.md` · `COMBAT-NOTES.md`. Dưới đây chỉ luật cứng + bẫy đã trả giá.

## Luật cứng
- Verify **chỉ** `npm run build` (+ `node build-android.cjs` khi đổi artifact). Không test/scenario/verify; không thêm script `test`.
- Sửa `esm/modules/*.mjs` rồi build; **không** sửa tay `KVPV_V1_FULL.js`/`KVPV_V1_ESM.js`/`MANIFEST.json`/patch/android — build chặn lệch manifest/index/scenario/control-schema ⇒ sửa nguyên nhân.
- Không wrapper/style/test mới; chỉ 2 báo cáo `CODEBASE_AUDIT.md`, `OPTIMIZATION_REPORT.md`.
- Giữ: `allowKNB=false`, `ENTRY_POLICY.manual`, `EVENT_PRIORITY`, `GAP_SKILL_RETREAT`, `MAP_SKILL_SWEEP(_COMMIT)`, `PLAYER_ASK_AT`, `01.safeContext()`, `exit(reason)`, một cửa sổ = một sender (`01`→`03`→`04`), lane `player|companion|movement`.
- Mỗi lỗi đơ phải **tự sửa** (watchdog trong module sở hữu controller, bounded + cooldown, giữ gate manual/event/UI/dead) và nói rõ tự sửa trong bao lâu.
- Commit ngay trong cùng lượt (kèm build hash), **không push**. `.git/hooks/post-commit` tự push khi có upstream ⇒ tạm `mv` hook ra, commit, trả lại, và nói thật.
- Counter 0 / `castAttempts` đứng yên ⇒ đọc `lastReason`/`modeStatus` **trước** rồi mới đoán.

## Bẫy đã trả giá
- **Cờ 1 writer + 0 clearer = latch chết** (`__KVPV_UNIVERSAL_HALTED` từng bật trên `''`). Mọi nhánh `return` của `pump()` phải `rearm()`; nhánh "chưa đọc được" rearm 250 ms; `start()` phải heal cả trước `watchMap`.
- **Bằng chứng hành vi phải là dấu thời gian của hành động thật** (`lastMove`, `moveGoal`, `lastInvocation`), **không** phải cờ mode (`ST.positioning`, `animWait` — `animWait` true khi đang đánh là bình thường, muốn biết bị pose chặn thì đọc `posePlaying`). Clearer có thể vô dụng nếu nhánh đọc tự chặn trước khi kịp xoá.
- **"Đang khoẻ" không được định nghĩa bằng một hành vi duy nhất**: `recoverFarRing` từng coi "vừa cast <3 s" là khoẻ ⇒ target không castable thì không bao giờ có cast ⇒ watchdog đập state mỗi ~3 s. Nay `!castable` cũng là khoẻ (`farRecoveryIdle`). Watchdog chu kỳ phải có cổng "đang khoẻ thì đừng đụng" **và** counter chứng minh nó chạy.
- **Đổi 100% → 0% sau khi sửa phải đo lại trong CÙNG điều kiện tải.**
- **Cờ mượn từ nơi khác không phải bằng chứng in-flight**: `19.install()` giữ instance khi `status().running` true, nhưng `KVPV_FAST927` công bố `running` của job Auto Daily ⇒ hot-reload nào cũng `'preserved'` ⇒ code mới không tới F5. `NO_PRESERVE_ON_RUNNING` chỉ cho preserve theo `pending|blocked`.
- **`delete` lên biểu thức gọi hàm là no-op** (`delete __getKVPVN()`); phải phân biệt `delete obj[key]` vs `delete fn()`.
- **Bộ đếm wave của ải KHÔNG dùng được cho quyết định entry**: `curWare` lúc đứng ở common scene là của ải TRƯỚC, nên điều kiện "chỉ gọi `challenge()` khi `curWare < cfg[2]`" làm ải đã xong (3/3) **bỏ qua đúng cái call duy nhất đưa nhân vật vào** (`entries 9`, `mapEntries 0`). Đường entry phải **luôn** gọi `challenge(mapId)`; chỉ press "vượt" trong ải mới xét wave. Và native `_Eit()` không cứu được vì nó chỉ chạy khi đang ở scene ải.
- **`model.auto` là cổng một chiều**: nó chặn `09.frozenStageExit` (`auto===true && !stageCompleteAllowExit`), mà `stageCompleteAllowExit` lại đòi `alive===0` ⇒ một ải còn 1 quái + `auto` bật là **deadlock hai đầu** (không cast vì `stageGate` trả `native_auto_on`, không thoát vì `auto`). `tqBossProof` **khớp config boss, không phải target sống** nên nhánh "no-proof thì xoá auto" không chạy. Phải có watchdog riêng: `auto && alive>0 && (target==null||!target.isValid)` giữ 20 s ⇒ xoá một lần mỗi stage identity.
- **Loop phải đếm được bằng 3 số**: `stages` (ải xong+rỗng theo identity), `exits` (rời instance thật, qua `wasInside`), `enters` (press entry được nhận). Thiếu `exits` thì không phân biệt "chưa từng vào" với "vào rồi ra".
- **Tắt cooldown phải tắt CẢ nửa "sàn tự chế"**: `forceThCooldownZero` xoá `row[2]` ⇒ `thCooldownLeft` mất độ dài ⇒ rơi về `TH_MIN_DUR_MS=7000` ⇒ mỗi TH bị giữ 7 s sau mỗi cast, `thReadyCount 0`, **không cast được skill nào** (đo `...946`: `thGate {readyCount:0, minDurMs:7000, thRealDur:null}`). Một switch (`KVPV_TH_COOLDOWN_ZERO`) phải return 0 ở cả hai chỗ. Cùng họ: `KVPV_TH_REJECT_BACKOFF_MS` (4 s→30 s) cũng là cooldown tự chế.
- **`row[1]` của `_rtt` live KHÔNG phải due stamp** (đọc `[id,~1000,0]`, client ghi lại mỗi frame nên zero bị ghi đè). Đừng suy cooldown từ row; đọc `KVPV_TH300.status(false).thGate.readyCount` + `thRealDur`.
- **Một policy có thể có nhiều cổng**: trước khi tin "đã sửa xong", `grep -n <tên policy>` và **đếm cổng**.
- **Không gọi `status()` nhiều lần trong hàm chạy trên vòng scan 1 ms**; dùng accessor boolean. Đo bằng `performance.now()`.
- **Stage lease phải renew bởi người còn sở hữu** (`03.tuVuotObserve()` renew trước guard `job` ⇒ `02.conflict('combat')` trả `'native Tu Vuot'` ⇒ HitRun OFF).
- **`KVPV_BOT_MANAGER.delegate(role,{kind})` phải trùng chuỗi trong `owns`** (`cast-stall.recover`), và `?? fallback` **không chạy** khi manager trả `{ok:false}` ⇒ phải kiểm `delegated?.ok!==true`.
- **Chữ ký tiến trình của module chẩn đoán đơ phải cộng `KVPV_SKILL_ASYNC_OBSERVER.status().rotation.total`** (cast native 1039). Daily travel chỉ "cần tiến trình" khi `mover.running()===true`.
- **Muốn di chuyển trong 3 map vòng xa (TQ/LL/PV) phải đăng ký với chủ lane**: `09-modes.guardEntryMove` chặn **mọi** native waypoint khi standstill scope, chỉ whitelist điểm `KVPV_MOVE_ATTACK.beginCenterTap(point,ms)` hoặc waypoint ring-recovery đúng goal (`beginRingRecovery()`). Không đăng ký thì path bị nuốt **im lặng** (status vẫn báo "đang chạy").
- **Phase floor tính bằng ms = no-op**: `CENTRE_TAP_IN_MS/OUT_MS` 8/12 ms ⇒ chưa đi 1 unit đã sang phase kế ⇒ "vào tâm boss" không bao giờ xảy ra. Phase di chuyển kết thúc theo **hình học**, thời gian chỉ là **trần**.
- **`08.tick` return sớm khi `KVPV_RECURSIVE_CAST_RUNNING`** ⇒ centre tap, probe, `lastBossPos` đều không chạy khi 92 bật; lúc đó chỉ còn `09-range-keeper310` giữ vị trí.
- **Toggle/preset của dashboard/monitor phải đi qua HỒ SƠ** (`.kvpv-live/desktop-controls.json` → `KVPV_DESKTOP_CONTROL.receive([profile])`), không `start()/stop()` trực tiếp: module cài-từ-hồ-sơ không có `start` ⇒ `canToggle=false`, và `72.tick()` ghi đè lựa chọn tay. Preset cũng vậy (chỉ stop trong page ⇒ hồ sơ all-on ⇒ F5 bật lại). **Không `stop()` `KVPV_DESKTOP_CONTROL`/`KVPV_BOT_MANAGER`** trong all-off. Trạng thái đọc `profile.modules[file] !== false`. `API→file` chỉ map khi file sở hữu **đúng 1 API**. Cổng 8765 bị `python -m http.server` khác chiếm ⇒ "dashboard" thực dùng là `npm run monitor` (3939).
- **"Tự ngắt kết nối" chỉ 1 chỗ**: `02-scene.recoverStalledScene()` → `reloginHandler()`. `hold?.()===true` **sai** (trả object).
- **Ép cooldown TH**: ghi `row[1]=Date.now()` làm `thCooldownLeft()` hiểu là cast stamp ⇒ áp `TH_MIN_DUR_MS` ⇒ `thReadyCount` 0. Phải zero `row[1]`, `row[2]`, `ST.thCastAt[id]`.
- **`applyToScope()` chạy lại mỗi tick recovery** ⇒ setter trong skill package phải **idempotent**.
- **`castRateCap.override`** chỉ nhận `1..CAST_RATE_LIMIT`; reject mà vẫn báo `status().override` = nói dối.
- **Trần/ngưỡng suy ra từ giá trị CHƯA BIẾT phải nới, không siết**: `real>0 ? real : 30000`.
- **Kill switch ghi trong comment phải thật sự tắt được**: clamp `Math.max(1000,n)` từng vô hiệu hoá `=0`.
- **Pause `m.auto` cần latch riêng** (`62.S.pausedAuto`); `cancel()` xoá pending mà không trả auto.
- **Đọc hàng client mà chính ta zero mỗi tick thì luôn nói dối** — đối chiếu `effectiveReady`.
- **Tối ưu damage dùng damage/ATTEMPT** (`stats().attempts`), không phải damage/hit. **Không so sánh chéo 2 cửa sổ dps**.
- `stageState().inside` đã loại common scene ⇒ map thường `s.auto===true` chỉ là cờ leftover, không dùng chặn combat.
- Probe CDP: escape `$`; `cdp-frame-eval.cjs` nhận biểu thức inline ở `argv[2]`, port **cố định 9222** (đừng truyền port). `typeof KVPV_V1 === 'undefined'` + có `__KVPV_KEY_BRIDGE` = client đang ở màn load, không phải lỗi.
- Ghi `.md` dài bằng Edit/Write; bash `cat >>` làm mojibake tiếng Việt.

## Live / công cụ
CDP `9222`, KVPV trong **iframe** `kvpv-tjqy-center.choingay.vn`, `.workbuddy-ai/output/cdp-frame-eval.cjs`. **Không có hot-reload khi source đổi** (`AUTO_REBUILD_ON_FILE_CHANGE=false`, `edge-addon/native/host.cjs`): build mới chỉ tới tab khi Sync ở popup hoặc F5 ⇒ luôn đọc `KVPV_V1.build` trước khi kết luận "code không chạy". "2 acc" = junction `C:\Users\admin\.kvpv-edge-link`; Default `...946`, Profile3 `...941`. Đo bằng `tq-timeline.cjs` / `combat-probe.cjs` / `th-why.cjs`.

## Trạng thái đang bật (có kill switch)
- `KVPV_FREEZE_HEAL` (`93-freeze-heal.js`, dashboard nhóm "Hệ thống & hỗ trợ"): watchdog đơ cast/treo map mọi map. 25 s ⇒ `CAST_STALL_BOT.trigger()` + `resetChain`; 90 s ⇒ map thường `SCENE_ENTRY_GUARD.reenter()` (throttle 180 s), phó bản `exit()`→6 s→`recover()` (02 throttle 10 phút). Vòng xa chỉ soft-heal. Không tự cast/move.
- `KVPV_SKILL_HOTKEY` (cuối `08`): **bàn phím TẮT mặc định** (`keyEnabled=false`, gồm cả cầu `postMessage __kvpvKey`); trigger chính thức là API `press('Digit1'..'Digit5'|'KeyQ')` / `cast(id)` → `skillGate` → `runSkillCast` (lane `manual` 100 ms → `mapSkillSweepCommit` → `KVPV_SKILL_CAST_VERIFY.cast`). **`gapMs=1`** (trần 1 cast/ms, floor `configure` = 1) — nhịp thật do native cooldown/range gate quyết định. `configure({keys:true})` bật lại phím không cần F5. WASD vẫn gate theo `enabled` (không phải `keyEnabled`). Monitor (3939) có thanh chiêu **1-5 + Q** gọi đúng `press()` qua `/api/skill`, và nút **TỰ** / dòng `Tự tung chiêu` (`skillauto`) = `configure({auto:true})`: timer 200 ms gọi lại đúng chuỗi đó (**10 lần/tick**: Q trước, rồi xoay basic; `autoAttempts` 1..30), **không lưu qua F5**.
- `CAST_RATE_LIMIT = 1e29`, tắt bằng `KVPV_MAX_CASTS_PER_SEC=14`.
- `forceThCooldownZero()` **mặc định BẬT** (lệnh 2026-12-13; gate `KVPV_TH_COOLDOWN_ZERO===false` mới tắt được). Chỉ zero row TH 1001-1008 (`row[1]`,`row[2]`,`ST.thCastAt`); server vẫn giữ cooldown riêng. **Theo dõi `thRejectHeld`**: lần bật 2026-12-10 nó làm reject 35→39 trong 5 s (acc ...941) vì che timer thật của client. Chụp `row[2]→ST.thRealDur` chạy vô điều kiện.
- Cooldown TH thật: 1001=7000, 1002=10000, 1003=13000, 1004=15000, 1005=17000, 1006=24000, 1007=30000, 1008=20000 ⇒ 0,5703 ult/s; TH = 11,8–32,4 B/attempt vs basic 8001 = 7,51.
- Xoay skill: `hitRotate` **TẮT**; Tháp xoay bằng `comboPolicy.cadence` = `P.tuyetHoc.weave` = 1 (2 cổng: `08:2824`, `08:4322`; fallback `||2` cố ý). `cadence=1` biến `return -1` thành "đứng im tới hết cooldown" ⇒ đã vá `thReject()` trong nhánh sweep.

## Skill
`kvpv-principal-engineering-orchestrator` (manager) + 15 chuyên gia. Output `scripts/*-scan.cjs` là **candidate**, phải xác nhận trong source (scan từng báo sai "missing stop() with timers" cho 6 module thực ra đều có clear).
