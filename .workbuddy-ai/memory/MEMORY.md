# KVPV V1 Project Memory

Chi tiết từng lần sửa nằm trong `.workbuddy-ai/memory/YYYY-MM-DD.md` (append-only). File này chỉ giữ bất biến + mốc trạng thái.

## Build / quy tắc sống còn
- Nguồn chuẩn `esm/modules/*.mjs`; `npm run build` → `KVPV_V1_FULL.js` + ESM + MANIFEST; `npm test` (218 pass lần cuối). `src/` chỉ là snapshot, không build. Extension nạp FULL, không nạp ESM riêng từng nhân vật.
- `live/runtime-bundles.cjs:compactRuntime()` ghép dòng esbuild tại ranh giới an toàn (`;{}:,`, tối đa 95 ký tự) → FULL ~39.7k dòng / 3.62 MB (trước 86k / 4.01 MB). **Không bật full minify**: esbuild `minifyWhitespace` ép thành 2 dòng, mất stack trace. Identifier/syntax giữ nguyên; test pin `tests/full-bundle-lines.test.mjs`. Sửa bundler làm đổi buildId.
- Host rebuild bundle ~150 ms sau mỗi lần lưu file được watch → bundle đang sửa dở có thể vào tab. **Khai báo biến trước khi dùng**; `receive()` có try/catch → `reason='receive_error'`. Boot mỗi module có `__safeInit`, lỗi → `window.KVPV_INIT_ERRORS`.
- **Không bao giờ `delete` global `window.KVPV_*`** (`79` từng làm → `KVPV_MATHAN_RAGE is not defined`). `stop()` chỉ xoá timer; `publish()` khẳng định lại mỗi poll.
- Module bọc fn bằng `__captureESMFunction`, publish lên `window`; getter ở `esm/api.mjs`. Test: `installGlobals()`, `_O$` (không phải `_O`), transform cần `advance(200)`. `39` đã chiếm `__esmLocal0..9`.
- Gate: `KVPV_MAP_SKILL_SWEEP(_COMMIT)`, `KVPV_GAP_SKILL_RETREAT`, `KVPV_PLAYER_ASK_AT`, `KVPV_ENTRY_POLICY.manual`, `KVPV_EVENT_PRIORITY`. An toàn: `allowKNB=false`, không trả phí/GM, không ép cast proc variety 2/3.
- `72` vòng apply phải `pendingModules.push(file);continue;` — `return` làm 98 module sau đó chết đói. `40`/`55` publish idle stub. `validHolyProcTag(value.holyProcTag)` (không phải `value`). Self-heal `43 resetProfile()`, `12 resetAdaptive()`.

## Combat
- Roster 8001-8032: đòn thường 0 ms = `8001-8005,8007-8009`; `8006` nhảy 10 s; `8016-8020` boss-only; `8010-8015` cd 1-4 s. `DEFAULT_BASIC_ORDER=[8005,8007,8008,8009,8004,8002,8003,8001,8006]` nhưng `8006` bị filter khỏi pool tự động mọi map (`jumpInBasic:false`) vì arms 2.5 s ring-return hold → đơ sau 1 vòng skill; opt-in `configure({jumpInBasic:true})`, far-ring vẫn cần `farRingJump:true`.
- `KVPV_ASK_GAP_MS=10` (`08/09/12/71/78`), TH300 scan 10 ms, engine `timerMs=10`. Basic-first `cadence=12` + `KVPV_TH_POLICY` = 12 đòn thường AND 5000 ms. PvP 77/78/80/81 có basic pool riêng.
- Đòn bẩy DPS: một ask đi 3 ứng viên trong một cửa sổ `KVPV_PLAYER_ASK_OPEN`; pacer trần 75 ms; `selection` round_robin|damage_first. `08` memo `getSkillVariety` mỗi sweep (108→21 native call).
- `KVPV_COMBAT_VISUAL` mặc định bật, tốc tween `1e9` cho effect; `{unlimited:false}`→99. Loại move/idle/death **và** animation đánh của nhân vật (`attack*`, `skill_*`, `技能攻击`) — các tên này chạy native để không snap/freeze sau mỗi cast. Chỉ thị giác.
- **Burst 30s đã bỏ khỏi mọi đường tự động** (`burstEnabled:false`; `17` ép tắt; `11` `setBurst(false)`; bookkeeping nằm trong `if(burstOn)`). Chỉ bật tay console, khi đó `burstThGapMs=1500` chặn TH ~0.8/s. Lỗi cũ `thAllowed=burstActive||...` bỏ qua TH_POLICY → 7-8 TH/s → giật. Status `burst30s.*`; A/B `measureStart/Stop/measureCompare`.
- Thánh Trang `3021/3031/3061` passive, `3022/3032` proc variety-2 không ép cast; opt-in `configureHolyProcTag` + `requestHolyProcTag()`.
- Boss bất tử do server (`attr_buff` 31/32, lỗi 133092/133093) — không fake. Tự bất tử opt-in `90` bằng skill đã học (7708→2691/2692, 9152→2163/2165+8002/8003, 7703→2631). `attr_item` 5/137 accuracy, 6/138 dodge qua `AttrUtil.setAttrs2`.

## Di chuyển / sự kiện
- `serverMs()` = `_Sa.svrTime` (epoch ms, lệch >12h thì `Date.now()`), dùng ở `03`+`62`. ENTRY `62`: poll 100 ms, ACK 4 s phải là **đổi scene thật** (không phải giá trị throttle của `rqEtScene()`), retry 800 ms→5 s, mềm 120 lần; chỉ dừng khi `event_window_closed`; timeout không tăng `attempts`.
- Move-and-attack bật (`00-skill-pacing`): orbit 200 ms, `arcDeg:12`, chỉ khi có lease `owner(true,radius)` (`MA_LEASE_MS=1500`), radius kẹp `CFG.min+4..max-3`; nhường `08/09/84/12/85/23`; PvP không đụng.
- Far-ring Thiên Quan/Linh Lung/Phù Văn: đứng yên ở 310, không waypoint — hop 45° cắt qua 286 gây ping-pong, từng làm rớt tầng cao; spot map tắt, bỏ `8006`. `08.targetDistance()` trả `farRingGoal()`; `maAllow()` từ chối <302. Bản đồ sát thương 8×45° chỉ tính damage server xác nhận.
- `KVPV_FRAME_CLICK` (`73`) opt-in, click tổng hợp bị `isTrusted:false` bỏ qua → cần input từ extension; hộ tống `19` `onlyDouble:true`.

## Tính năng
- Ma Thần `09/13/79`: mọi map, không check scene; `09` cần `_Ba._s3._ZJ.ins` + actor; cfg 92001 chỉ có Thiên Quan → `strengthKnown:false` để nút native quyết. `79` `_Sa.notify` là tuỳ chọn, xác nhận bằng native state, ngân sách 4/cycle, doneKey bucket 1 phút. `13` gate `MOVE_WAIT_MS=1500`.
- Tiên Phủ lò luyện đơn = red dot 78, building 2, collectible `[2,3]`, `b[3]===0`, `b[1]` level, `b[8]` produced; qty `min(getSmeltMaxNum, energy/unit, limit-owned+used)`. `T.blocked` phải retry (`XIANFU_BLOCK_RETRY_MS=60000`); không `continue` khi `!ready`. Chỉ `makeItem` + `getBuildProduceAward`; xem `status().xianfu.diagnosis`.
- Thần Thú Đảo `23`: scene 48 = 3 boss vô hạn, 49 = Phượng Huyết/Long Phách; "kẹt" là early-return → exit 1 lần, retry 15 s×8 rồi `gaveUp`.
- Linh Lung: `KVPV_LINHLUNG922` guard 5 s (`fighting` + floor chờ + kind sai → stop); `scene_copy_dahuang` row `[2021,floor,monsterId,rewards×3,...]`; vào `rqEtScene(sceneId,floor)`, ACK `T00G`/`TdNf`.

## Đo lag / extension (dashboard đã xoá hẳn)
- Dashboard, report pipeline, diagnostics writer, party relay và module `39` **đã xoá** (21:00–21:12). Không bật lại, không đọc `.kvpv-live/diagnostics/*.json` nữa. Control profile v10 (`source`,`strictChain`,`holyProcTag`,`selfInvincibility`) vẫn đi qua native messaging; `CONTROL_PROFILE_VERSION` dùng chung. `TU_VUOT_WAVE_GATE=3`.
- Muốn biết tab chạy bundle nào: `window.__KVPV_LIVE_BUILD` trong tab hoặc log `READY/LOADED <build>` của extension. Ép host phát bản mới bằng sửa nguồn được watch rồi `npm run build` (buildId là sha256 deterministic — build lại không đổi nguồn thì hash không đổi).
- Số đo lag lấy trực tiếp trong console: `KVPV_UNIFIED29.timers(false)` (`__KVPV29.status(false)`, im lặng). **Không dùng** `KVPV_V1.timers.status()` — đó chỉ là registry, từng làm telemetry toàn số 0. `timers()` mặc định vẫn `console.table` để soi tay.
- Đọc số: `maxCallbackMs` nhỏ + `slowCallbacks=0` ⇒ callback mình không chặn main thread. `maxWakeGapMs/maxOverdueMs` lớn + `deferredDueCallbacks` tăng ⇒ wake starvation (Edge sleeping tabs/occlusion/Energy Saver/client thứ hai), **không sửa được từ page JS**. Scheduler vẫn giữ `lastTimerGapFocused/lastGapHidden/lastGapVisibility` trong status; `[MAIN SOLO]` key `not-running` im console nhưng vẫn ghi vào `KVPV_MAIN_SOLO.status()`.
- **Toàn bộ tính năng focus đã bị gỡ** theo yêu cầu (24/11): không còn `KVPV_FOCUS922`, log `[KVPV FOCUS]`, 2 timer 500/400 ms, hay `Emulation.setFocusEmulationEnabled`. Muốn đo wake thì dùng riêng `KVPV_UNIFIED29.timers(false)`.
- Extension pump **2 s/tab** (từ 1 s), topology cache 2 s, injection `desktopControls` chỉ khi đổi (kèm `state.loaded`), stamp profile cache theo identity mảng; mỗi tab bị `bounded()` 3 s để tab freeze không chặn pump chung. `keepAwake()` giờ chỉ bắn 2 lệnh CDP mỗi 30 s: `Page.setWebLifecycleState('active')` + `Emulation.setIdleOverride` — **không giả focus**. Sửa `live/core.cjs` → build-edge-addon + **reload extension**. Bundle đổi → host tự emit, F5 tab nếu cần.
- Game báo `TweenJS数量过多 / count:1007` là lỗi bộ đếm tween nội bộ của game client, không phải scheduler/KVPV (repo không tạo tween, mọi wrapper `getActionTween` đều restore). **User nói lúc đầu để unlimited vẫn bình thường, chỉ "sau không biết chỉnh gì thêm" thì đơ** — mốc khớp với lúc thêm focus emulation (22:18): tab chạy đúng `KVPV_ASK_GAP_MS=10` + `factor=1e9` → game phình tween. Đã gỡ focus emulation lúc 00:36. Cap 20 thử nghiệm lúc 01:24 đã được user yêu cầu trả lại mặc định lúc 01:36: **`KVPV_COMBAT_VISUAL` lại mặc định unlimited `1e9`; `{unlimited:false}` → 99**. Giữ governor giãn cadence nếu áp lực tween cao; không đổi visual mặc định nữa.
- `01.setControls()` bỏ group/id lỗi thời thay vì ném lỗi (profile cũ từng làm `72.tick()` set `failedRevision` và bỏ qua combo/tower/self-invincibility); key bị bỏ hiện ở `status().redDotControlKeysIgnored`.
