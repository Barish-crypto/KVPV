# KVPV — Bẫy đã trả giá (chi tiết)

Được `MEMORY.md` trỏ tới. Đọc file này khi sửa combat / entry / dashboard / cooldown.

## Latch & watchdog
- **Cờ 1 writer + 0 clearer = latch chết** (`__KVPV_UNIVERSAL_HALTED` từng bật trên `''`). Mọi nhánh `return` của `pump()` phải `rearm()`; nhánh "chưa đọc được" rearm 250 ms; `start()` phải heal cả trước `watchMap`.
- **Bằng chứng hành vi phải là dấu thời gian của hành động thật** (`lastMove`, `moveGoal`, `lastInvocation`), **không** phải cờ mode (`ST.positioning`, `animWait` — `animWait` true khi đang đánh là bình thường, muốn biết bị pose chặn thì đọc `posePlaying`). Clearer có thể vô dụng nếu nhánh đọc tự chặn trước khi kịp xoá.
- **"Đang khoẻ" không được định nghĩa bằng một hành vi duy nhất**: `recoverFarRing` từng coi "vừa cast <3 s" là khoẻ ⇒ target không castable thì không bao giờ có cast ⇒ watchdog đập state mỗi ~3 s. Nay `!castable` cũng là khoẻ (`farRecoveryIdle`). Watchdog chu kỳ phải có cổng "đang khoẻ thì đừng đụng" **và** counter chứng minh nó chạy.
- **Đổi 100% → 0% sau khi sửa phải đo lại trong CÙNG điều kiện tải.**
- **Cờ mượn từ nơi khác không phải bằng chứng in-flight**: `19.install()` giữ instance khi `status().running` true, nhưng `KVPV_FAST927` công bố `running` của job Auto Daily ⇒ hot-reload nào cũng `'preserved'` ⇒ code mới không tới F5. `NO_PRESERVE_ON_RUNNING` chỉ cho preserve theo `pending|blocked`.
- **`delete` lên biểu thức gọi hàm là no-op** (`delete __getKVPVN()`); phải phân biệt `delete obj[key]` vs `delete fn()`.
- **Pause `m.auto` cần latch riêng** (`62.S.pausedAuto`); `cancel()` xoá pending mà không trả auto.

## Entry / ải / vòng TQ
- **Bộ đếm wave của ải KHÔNG dùng được cho quyết định entry**: `curWare` lúc đứng ở common scene là của ải TRƯỚC, nên điều kiện "chỉ gọi `challenge()` khi `curWare < cfg[2]`" làm ải đã xong (3/3) **bỏ qua đúng cái call duy nhất đưa nhân vật vào** (`entries 9`, `mapEntries 0`). Đường entry phải **luôn** gọi `challenge(mapId)`; chỉ press "vượt" trong ải mới xét wave. Native `_Eit()` không cứu được vì nó chỉ chạy khi đang ở scene ải.
- **`model.auto` là cổng một chiều**: nó chặn `09.frozenStageExit` (`auto===true && !stageCompleteAllowExit`), mà `stageCompleteAllowExit` lại đòi `alive===0` ⇒ một ải còn 1 quái + `auto` bật là **deadlock hai đầu** (không cast vì `stageGate` trả `native_auto_on`, không thoát vì `auto`). `tqBossProof` **khớp config boss, không phải target sống** nên nhánh "no-proof thì xoá auto" không chạy. Phải có watchdog riêng: `auto && alive>0 && (target==null||!target.isValid)` giữ 20 s ⇒ xoá một lần mỗi stage identity.
- **Loop phải đếm được bằng 3 số**: `stages` (ải xong+rỗng theo identity), `exits` (rời instance thật, qua `wasInside`), `enters` (press entry được nhận). Thiếu `exits` thì không phân biệt "chưa từng vào" với "vào rồi ra".
- `stageState().inside` đã loại common scene ⇒ map thường `s.auto===true` chỉ là cờ leftover, không dùng chặn combat.
- **Stage lease phải renew bởi người còn sở hữu** (`03.tuVuotObserve()` renew trước guard `job` ⇒ `02.conflict('combat')` trả `'native Tu Vuot'` ⇒ HitRun OFF).

## Cooldown / cast
- **Tắt cooldown phải tắt CẢ nửa "sàn tự chế"**: `forceThCooldownZero` xoá `row[2]` ⇒ `thCooldownLeft` mất độ dài ⇒ rơi về `TH_MIN_DUR_MS=7000` ⇒ mỗi TH bị giữ 7 s sau mỗi cast, `thReadyCount 0`, **không cast được skill nào** (đo `...946`: `thGate {readyCount:0, minDurMs:7000, thRealDur:null}`). Một switch (`KVPV_TH_COOLDOWN_ZERO`) phải return 0 ở cả hai chỗ. Cùng họ: `KVPV_TH_REJECT_BACKOFF_MS` (4 s→30 s) cũng là cooldown tự chế.
- **Ép cooldown TH**: ghi `row[1]=Date.now()` làm `thCooldownLeft()` hiểu là cast stamp ⇒ áp `TH_MIN_DUR_MS` ⇒ `thReadyCount` 0. Phải zero `row[1]`, `row[2]`, `ST.thCastAt[id]`.
- **`row[1]` của `_rtt` live KHÔNG phải due stamp** (đọc `[id,~1000,0]`, client ghi lại mỗi frame nên zero bị ghi đè). Đừng suy cooldown từ row; đọc `KVPV_TH300.status(false).thGate.readyCount` + `thRealDur`.
- **Đọc hàng client mà chính ta zero mỗi tick thì luôn nói dối** — đối chiếu `effectiveReady`.
- **Một policy có thể có nhiều cổng**: trước khi tin "đã sửa xong", `grep -n <tên policy>` và **đếm cổng**.
- **`castRateCap.override`** chỉ nhận `1..CAST_RATE_LIMIT`; reject mà vẫn báo `status().override` = nói dối.
- **Trần/ngưỡng suy ra từ giá trị CHƯA BIẾT phải nới, không siết**: `real>0 ? real : 30000`.
- **Kill switch ghi trong comment phải thật sự tắt được**: clamp `Math.max(1000,n)` từng vô hiệu hoá `=0`.
- **`applyToScope()` chạy lại mỗi tick recovery** ⇒ setter trong skill package phải **idempotent**.
- **Tối ưu damage dùng damage/ATTEMPT** (`stats().attempts`), không phải damage/hit. **Không so sánh chéo 2 cửa sổ dps**.
- **Không gọi `status()` nhiều lần trong hàm chạy trên vòng scan 1 ms**; dùng accessor boolean. Đo bằng `performance.now()`.

## Di chuyển / vị trí
- **Muốn di chuyển trong 3 map vòng xa (TQ/LL/PV) phải đăng ký với chủ lane**: `09-modes.guardEntryMove` chặn **mọi** native waypoint khi standstill scope, chỉ whitelist điểm `KVPV_MOVE_ATTACK.beginCenterTap(point,ms)` hoặc waypoint ring-recovery đúng goal (`beginRingRecovery()`). Không đăng ký thì path bị nuốt **im lặng** (status vẫn báo "đang chạy").
- **Phase floor tính bằng ms = no-op**: `CENTRE_TAP_IN_MS/OUT_MS` 8/12 ms ⇒ chưa đi 1 unit đã sang phase kế ⇒ "vào tâm boss" không bao giờ xảy ra. Phase di chuyển kết thúc theo **hình học**, thời gian chỉ là **trần**.
- **`08.tick` return sớm khi `KVPV_RECURSIVE_CAST_RUNNING`** ⇒ centre tap, probe, `lastBossPos` đều không chạy khi 92 bật; lúc đó chỉ còn `09-range-keeper310` giữ vị trí.

## Dashboard / monitor
- **Toggle/preset của dashboard/monitor phải đi qua HỒ SƠ** (`.kvpv-live/desktop-controls.json` → `KVPV_DESKTOP_CONTROL.receive([profile])`), không `start()/stop()` trực tiếp: module cài-từ-hồ-sơ không có `start` ⇒ `canToggle=false`, và `72.tick()` ghi đè lựa chọn tay. Preset cũng vậy (chỉ stop trong page ⇒ hồ sơ all-on ⇒ F5 bật lại). **Không `stop()` `KVPV_DESKTOP_CONTROL`/`KVPV_BOT_MANAGER`** trong all-off. Trạng thái đọc `profile.modules[file] !== false`. `API→file` chỉ map khi file sở hữu **đúng 1 API**. Cổng 8765 bị `python -m http.server` khác chiếm ⇒ "dashboard" thực dùng là `npm run monitor` (3939).
- **"Tự ngắt kết nối" chỉ 1 chỗ**: `02-scene.recoverStalledScene()` → `reloginHandler()`. `hold?.()===true` **sai** (trả object).

## Bot manager / chẩn đoán
- **`KVPV_BOT_MANAGER.delegate(role,{kind})` phải trùng chuỗi trong `owns`** (`cast-stall.recover`), và `?? fallback` **không chạy** khi manager trả `{ok:false}` ⇒ phải kiểm `delegated?.ok!==true`.
- **Chữ ký tiến trình của module chẩn đoán đơ phải cộng `KVPV_SKILL_ASYNC_OBSERVER.status().rotation.total`** (cast native 1039). Daily travel chỉ "cần tiến trình" khi `mover.running()===true`.

## Công cụ / ghi chú
- Probe CDP: escape `$`; `cdp-frame-eval.cjs` nhận biểu thức inline ở `argv[2]`, port **cố định 9222** (đừng truyền port). `typeof KVPV_V1 === 'undefined'` + có `__KVPV_KEY_BRIDGE` = client đang ở màn load, không phải lỗi.
- Ghi `.md` dài bằng Edit/Write; bash `cat >>` làm mojibake tiếng Việt.
