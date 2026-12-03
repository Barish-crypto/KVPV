# KVPV Memory
Daily log `.workbuddy-ai/memory/YYYY-MM-DD.md` (append-only). Chi tiết: `CODEBASE_AUDIT.md` §7.1. **User order**: mọi thay đổi code/build ghi vào **cả** daily log và file này.

## Shortcut
- "mở 2 acc" = mở/gắn lại 2 tab game. Junction `C:\Users\admin\.kvpv-edge-link` + `9222`; `Default`=`...946`, `Profile 3`=`...941`. 

## Build/runtime
- Source `esm/modules/*.mjs`; `npm run build`→FULL/ESM/MANIFEST+Edge core; `node build-android.cjs`→Android; ext loads FULL.
- Host rebuild: declare before use, `receive()` try/catch, `__safeInit`, lỗi→`KVPV_INIT_ERRORS`; không `delete window.KVPV_*`; `stop()` clear timer. Force `04-engine`→`05-event-manager`.
- Không paste 3.7MB. Hot-reload bundle **per tab, không bảo đảm**; tab chưa nạp thì cần F5. `maintenance.lock` giữ build. `edge-addon/core.js` sinh từ `live/core.cjs` → sửa core phải sửa `live/core.cjs` rồi build. Module có timer/global API phải `old?.stop?.('reload')` trong `initialize()`.
- Edge attach lấy URL từ `chrome.debugger.getTargets()` (`tab.url` rỗng với `activeTab`); `desiredTabs` trong `storage.local`; `GameBridge.attach()` probe `Runtime.evaluate` rồi `Runtime.enable`.
- **Inject lại = THÊM bản sao**, không dọn (đo 31/28 bản/tab) → RAM+GC+timer cũ = lag map thường; `hook` depth 0 không chứng minh chỉ 1 bản. F5 để dọn, sửa đúng = `Page.reload` khi build đổi. Kiểm code thật: `Debugger.scriptParsed` (đếm bản) + `getScriptSource` tìm marker; build id vô nghĩa.

## Strict minimal code
- Extend source có sẵn trước khi tạo mới; không wrapper/manager/factory/utility trùng, không module riêng cho 1 hàm, không rewrite chỉ đổi style. Xóa phải chứng minh qua import/manifest/bundle. Giữ public API/thứ tự/gate. **Không test** — verify bằng build + đọc source. Chỉ 2 báo cáo: `CODEBASE_AUDIT.md`, `OPTIMIZATION_REPORT.md`.

## Policy/arbitration
- Không KNB/fee/GM/forced holy proc; `allowKNB=false`. Giữ `MAP_SKILL_SWEEP(_COMMIT)`,`GAP_SKILL_RETREAT`,`PLAYER_ASK_AT`,`ENTRY_POLICY.manual`,`EVENT_PRIORITY`. Host 98 ON; saved `false` wins.
- **`EVENT_SCHEDULE.priority`** (#44): số **nhỏ** = quan trọng hơn. `activeAuto()`/`reservation()`/`62.manualReservation()`: **đang mở** thắng chưa mở → cùng mở thì `priority`→`end`→`key`; chưa mở theo `start`. **Không** đụng `deferInBossScope()`/`23.priority_over_event`.
- `01.safeContext()` là cổng safe-context **duy nhất** (owned→svipContext→user UI→beforeTask); 6 handler cần toggle gọi `!S.enabled||!safeContext()`. Guard mới phải dùng nó.
- `KVPV_SCENE_ENTRY_GUARD` **không** bọc `rqEtScene`, `status()` stub `installed:false`. `exit(reason)` = API thoát phó bản duy nhất: cần `isInMission`, native `checkEnterScene(0,false)===true` rồi `rqEtScene(0,1)`. `ok:true` = **đã gửi**, không phải đã thoát.
- Verify: `npm run build` + `npm run scenarios:check` (`failures:[]`); scenarios config→module sinh ra→`KVPV_MODULE_SCENARIOS`.
- Combat lanes `player|companion|movement`; win movement trước mover/speed; `forceClaim()` chỉ cấp cứu.

## Combat/movement
- Package `applyToScope()` từ `50-companion-combat`; `ASK_GAP=50`, TH 12 basics AND 5000ms. `applySkillPackage` **chỉ** gọi `cc.configure` khi drift thuộc companion (9 key): configure reset `rate.windowStart`+`laneCounts` → mất van nhịp.
- **Sweep damage-first** (#54/#58/#59): `comboBasicOrder`/`sweepIds` đi **từ head** (xoay cursor: skill tốt nhất chỉ thử 1/N; `ASK_TRIES=5`). Calibration TH **thụ động** + `complete` đòi **mọi** row ⇒ head `thIds` chỉ cast `1008` (TH 0 damage); SCAN **khám phá** khi chưa row nào `hits>0` (reset mỗi wave), có hit thì xếp hạng `damage/hits` và bắn **tập trung**. `allowed()` chỉ chặn **active** khi `tianQuanThMode()`, **không** chặn basic.
- **TH hồi chiêu native** (#60): hàng skill **chủ động** = `[id,lastCastAt,durMs]`, `row[2]`=độ dài (1001..1008: 7/10/13/15/17/24/30/20 s), `row[1]` **đứng yên** ⇒ `row[1]<now` luôn đúng. `thCooldownLeft()`+`ST.thCastAt` (đóng dấu ở commit); đang hồi thì nhường basic. Đo `1007`: 154 att/5 hit ≈ 1/30.
- Companion (#56): `selected!==preview.id` **không** phải lý do vứt lượt — `targetKind` **per-skill**: đọc lại `getCfgById(10000*id+1)[15]` rồi `setTarget`. `rateAllow` **không** jitter (van thật `rate.backoffMs`). Đo: `castAccepted`/`castRejected`/`selectionRetargets`.
- `84-basic310` + `23.basicBossTick`: `|d-310|>5` **không** return trước khối cast khi `d>315`; chỉ nhường slot khi `d<=315` hoặc `standStill()`. `isValidRange()` native là trọng tài.
- Band 300..310, TQ 306, LL/PV 307, đứng yên; radial recovery 1500ms/eps .001. `recoverFarRing()`: `moveTo` 306/307 off-band, `fastCast()` on-band, rearm 600ms. `84-basic310`/`71` claim movement trước move/boost. TQ mất target → `setTarget()` type-1 `occ===expectedOcc`.
- `reacquireFarTarget()` `selectTar(1,-1)` ≤1/s, không cướp target; key `occ/id`; release HitRun trước reselect. TQ eligibility `(id,occ)`. Watchdog 4s/5s.
- `KVPV_TQ_SCOPE.inside` = type-35 + `entry===current` + `curScene===35`, **không** phụ thuộc `isInMission`; latch `stickyInside` 8s, đổi map mất latch.
- TQ tự vượt chỉ ghi `m.auto`; `challenge(cfg[0])` bị `checkEnterScene` từ chối khi `isInMission`. `tuVuotWaveReady` **chỉ** press trong ải; `waiting_stage_spawn` chặn khi `isInMission && 0 quái`.
- Diệt Thổ Hào (#57): `_oet.ins.state` = `_Fft`, **chỉ** `setInfo()` (reply `GetWorldOverlordInfo`) ghi; chờ `state===1` mà không xin = kẹt cả cửa sổ → refresh 10s/lần.
- `09-modes.frozenStageExit` (1/s): TQ + `requested` + `curWare>=cfg[2]` + 0 quái; fast 12s khi `curLv` đổi, slow +60s; verify 3s phải **đổi map** *và* hết `isInMission`.

## Features/dashboard
- TQ focus OFF default; ON chặn LL/PV auto-entry. Beast `23`: scene 48 (3 boss/3h+hold), 49 quests, Long Phách 60s.
- **Chiến Tuyến** (#47/#49): `vnTime().frontline` = 720..745 (trưa) **nhưng** 1290..1320 (tối), `ldTeam` 745..750; `tientuyen` slots `12:00-12:25`,`21:30-22:00` (**cố ý** lệch: `:25` trưa để dựng team trước LĐ `12:30`). `ldTeam` → `46.lanhdiaTick` dựng team **type 1/map 2164**, **không** vào map.
- **`vnTime()` một nguồn** (#48/#49): `03` sở hữu bảng cửa sổ; `04`/`01` uỷ quyền, literal chỉ là fallback **phải khớp `03`** — kể cả **slot string** của `04`. `scenarios:check` ghim `clock:*`.
- **Một cửa sổ = một người gửi** (#50): khi `01.ownsProgression()`, `03.redDotTick` chạy `dispatchFixedWindowV102` → `04.dispatchFixedWindowV102` **và** khối `territory`/`frontline` cuối `04.dispatch` phải `return`.
- **Thần Thú boss level per-account**: `tinhThanMainId`=actor tab đó → `mainActor===true` cả 2 tab; `...946`=900, `...941`=800 (`KVPV_BEAST_BOSS_OVERRIDE_<actor>`); quota 3 lượt chung, respawn 2h.
- Mốc "vừa hạ boss" theo **layer** (`bossLayer()===2`), không theo level cứng (#42). Cửa thoát kèm `!bossRespawnWindow(now).ready`.
- **Kẹt TQ `level_cap`** (#51/#52): ngân sách thoát ải theo level phải **có hồi** — `FAR_STAGE_EXIT_SLOW_MS` (180s) nhả 1 slot; `unverified_cap` cùng luật. Exit **gửi, server trả lời, map không đổi** = bị nuốt → đếm `map/level/wave`, đủ 3 → `stalled`+`recover()` (relogin; **không** reload frame = rơi auth).
- **Live CDP**: `_Ba`/`KVPV_*` nằm ở **iframe** `kvpv-tjqy-center`; context tab `play.choingay` trả `{}`. Bắt `executionContextCreated` rồi chọn `origin` chứa `choingay`.
- **Perf (CDP)**: cấm quét cấu hình trong `status()`/`skip`, cấm `hierarchyFor`/`findPanel` trong `sort`; memo một lần. `vnClock` memo theo giây (Intl 1 lần; trước 7% CPU).
- `65`/`51` pending 30s → `release()`; `24`/`38`/`47` timeout.
- `dashboard/server.cjs` (:8765): `Chỉ TQ`=12 modules, `Bật hết`=98/98+ALL.

## Linh Lung — TẮT mặc định
- Latch `kvpv.linhlung.off.<actorId>`: **thiếu key hoặc `'1'` = TẮT**, chỉ `'0'` = BẬT. Bật lại **chỉ khi user yêu cầu**: `KVPV_LINHLUNG_TH.start({force:true})`; tắt: `KVPV_LINHLUNG_TH.stop()`.
- `start()` từ chối khi latch bật → `autoArm` (1s), `29`,`33`,`31` không tự vào lại. `29`/`33` chỉ nhận goal khi `enabled===true` (set `startedKey` trước → kẹt `..._already_started_no_replay`).
- Replay vô hạn: `followFloor` xoá `pending` → `nextAt=+2s` → `rqEtScene` mới. Siết `C.maxFloorsPerRun=1` bằng `S.entries`/`S.maxEntries` + `entry-cap`.
- **`04-engine` cài tower sau guard `__getKVPV50()?.installed`** → engine mới chỉ hiệu lực **sau F5 tab game**. `KVPV_LINHLUNG922` guard 5s khi mismatch; `already_entered` skip tới khi đổi map/force.

## Scene lease / silent-failure
- Mọi nhánh giữ lease cảnh **phải** có mốc dẫn tới `finish()/release()`. `xSent=true` **không** là lần gửi cuối nếu chưa verify ACK. Chuẩn: cờ chống trùng + `now-lastSendAt>=gap` + `*_timeout`.
- `20`: `tick()` short-circuit `if(S.pending){processPending();return;}` nên nhánh `!common()→release()` **không** cứu được. `48`: `restore()` no-op (guard `common()`), `S.saved` chỉ trả ở tick đầu.
- `enter()` fire-and-forget: `follow()` bọc 45s → `finish(false,...,120000)`. `checkEnterScene` chỉ 5 điểm (`60`,`74`,`04-engine`,`02-scene.exit`).
- Give-up ở `14`/`16`: **không** `release()`+`phase='WAITING'` (tick sau reserve lại → exit→fail). Giữ `EXITING`, chỉ ngừng `renew`. `63` reset `exitGaveUp` khi `S.completed!==today`.
- Sau khi thay nhánh có `return`, đọc lại **tất cả** cờ nhánh cũ set (#34: sót `F.blocking` → sai `blockingRedIds()`).
- Pending không timeout (#35/#36): `61`,`64`,`70`,`69` — clear row phải chứng minh không gửi lại: `claimed` trong `ack()` (61/64), `sent.add` lúc gửi (70/69).
- `_Sa.svrTime` là epoch **ms** nhưng có thể `0`/rác; `?? Date.now()` **không** cứu `0` → `serverMs()` (`03:2081`, `>1e12`, lệch ≤12h) (#37).
