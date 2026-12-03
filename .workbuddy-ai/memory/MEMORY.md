# KVPV Memory
Daily log `.workbuddy-ai/memory/YYYY-MM-DD.md` (append-only). File này: bất biến bền vững; chi tiết ở `CODEBASE_AUDIT.md` §7.1. **User order**: mọi thay đổi code/build ghi vào **cả** daily log và file này.

## Shortcut
- "mở 2 acc" = mở/gắn lại 2 tab game, không hỏi lại. Junction `C:\Users\admin\.kvpv-edge-link` + `9222`; `Default`=`...946`, `Profile 3`=`...941`. Chi tiết: `AI_CONTEXT/HANDOFF.md` §20; tab mới `attach(tabId)`.

## Build/runtime
- Source `esm/modules/*.mjs`; `npm run build`→FULL/ESM/MANIFEST+Edge core; `node build-android.cjs`→Android; ext loads FULL.
- Host rebuild: declare before use, `receive()` try/catch, `__safeInit`, lỗi→`KVPV_INIT_ERRORS`; không `delete window.KVPV_*`; `stop()` clear timer. Force `04-engine`→`05-event-manager`.
- Không paste 3.7MB; ext/F5. `maintenance.lock` giữ build. `edge-addon/core.js` sinh từ `live/core.cjs` → sửa core phải sửa `live/core.cjs` rồi build. Module có timer/global API phải `old?.stop?.('reload')` trong `initialize()`.
- Edge attach lấy URL từ `chrome.debugger.getTargets()` (`tab.url` rỗng với `activeTab`); `desiredTabs` trong `storage.local`; `GameBridge.attach()` probe `Runtime.evaluate` rồi `Runtime.enable`.

## Strict minimal code
- Extend source có sẵn trước khi tạo mới; không wrapper/manager/factory/utility trùng, không module riêng cho 1 hàm, không rewrite chỉ đổi style. Xóa phải chứng minh qua import/manifest/bundle. Giữ public API/thứ tự/gate. **Không test** — verify bằng build + đọc source. Chỉ 2 báo cáo: `CODEBASE_AUDIT.md`, `OPTIMIZATION_REPORT.md`.

## Policy/arbitration
- Không KNB/fee/GM/forced holy proc; `allowKNB=false`. Giữ `MAP_SKILL_SWEEP(_COMMIT)`,`GAP_SKILL_RETREAT`,`PLAYER_ASK_AT`,`ENTRY_POLICY.manual`,`EVENT_PRIORITY`. Host 98 ON; saved `false` wins.
- **`EVENT_SCHEDULE.priority` là quyết định** (#44): số **nhỏ** = quan trọng hơn. `activeAuto()`/`reservation()`/`62.manualReservation()`: **đang mở** thắng chưa mở → cùng mở thì `priority`→`end`→`key`; chưa mở theo `start` gần nhất. **Không** đụng `deferInBossScope()` (boss thắng event) và `23.priority_over_event`.
- `01.safeContext()` là cổng safe-context **duy nhất** (owned→svipContext→user UI→beforeTask); 6 handler cần toggle gọi `!S.enabled||!safeContext()`. Guard mới phải dùng nó.
- `KVPV_SCENE_ENTRY_GUARD` **không** bọc `rqEtScene` (`a280627`), `status()` stub `installed:false`. `exit(reason)` là API thoát phó bản duy nhất: cần `isInMission`, native `checkEnterScene(0,false)===true` rồi `rqEtScene(0,1)`. `ok:true` = **đã gửi**, không phải đã thoát.
- Verify: `npm run build` + `npm run scenarios:check` (`failures:[]`); scenarios config→module sinh ra→`KVPV_MODULE_SCENARIOS`.
- Combat lanes `player|companion|movement`; win movement lane trước mover/speed; `forceClaim()` chỉ cấp cứu. Watchdog sửa `waiting_ready_skill_*`/`combat_dispatch_wait`.

## Combat/movement
- Package `W.KVPV_SKILL_PACKAGE.applyToScope()` từ `50-companion-combat`; `ASK_GAP=50`, TH 12 basics AND 5000ms.
- **Combo damage-first**: `comboBasicOrder` lọc row ready + sắp theo damage → ask **phải đi từ head**; xoay `basicCursor` làm skill tốt nhất chỉ thử 1/N lần. `ASK_TRIES=5`.
- `84-basic310-universal` + `23.basicBossTick`: `|d-310|>5` **không** return trước khối cast khi `d>315` — vẫn cast lúc đi bộ về vòng; chỉ nhường slot khi `d<=315` hoặc `standStill()` (TQ/LL/PV). `isValidRange()` native là trọng tài.
- Band 300..310, TQ 306, LL/PV 307, đứng yên; radial recovery 1500ms/eps .001. `recoverFarRing()`: `moveTo` 306/307 off-band, `fastCast()` on-band, rearm 600ms. `84-basic310`/`71` claim movement trước move/boost. `09-range-keeper310` không lùi trong `ringRecovery()`; stall <0.5/1200ms → radial retry; TQ mất target → `setTarget()` boss type-1 `occ===expectedOcc`.
- `reacquireFarTarget()` `selectTar(1,-1)` ≤1/s, không cướp target; key `occ/id`; release HitRun trước reselect. TQ eligibility key `(id,occ)`. Watchdog 4s/5s.
- `KVPV_TQ_SCOPE.inside` = type-35 + `entry===current` + `curScene===35`, **không** phụ thuộc `isInMission` (#51: whitelist 3 id báo OUTSIDE cho map thật 2990/2999/1006/1007); latch `stickyInside` 8s, đổi map mất latch.
- TQ tự vượt chỉ ghi `m.auto`; trong ải `challenge(cfg[0])` bị `checkEnterScene` từ chối khi `isInMission`. `tuVuotWaveReady` **chỉ** press trong ải; `enterFromCommon` bỏ gate; `waiting_stage_spawn` chặn khi `isInMission && 0 quái`.- `09-modes.frozenStageExit` (1/s): TQ + `requested` + `curWare>=cfg[2]` + 0 quái; fast 12s khi `curLv` đổi cùng map, slow `lastStagePopulatedAt`+60s; verify 3s phải **đổi map** *và* hết `isInMission`.

## Features/dashboard
- TQ focus OFF default; ON chặn LL/PV auto-entry. Beast `23`: scene 48 (3 boss/3h+hold), 49 quests, Long Phách 60s; Phượng Huyết red-dot.
- **Chiến Tuyến** (#47/#49): `vnTime().frontline` = 720..745 (trưa) **nhưng** 1290..1320 (tối), `ldTeam` 745..750; `tientuyen` slots `12:00-12:25`,`21:30-22:00`. Bất đối xứng **cố ý**: `:25` trưa để có 5 phút dựng tổ đội trước Lãnh Địa `12:30`; tối không có event sau. `ldTeam` → `46.lanhdiaTick` dựng team **type 1/map 2164** (create→invite→accept), **không** vào map; cặp ở `kvpv.lanhdia.pair`.
- **`vnTime()` một nguồn** (#48/#49): `03` sở hữu bảng cửa sổ; `04`/`01` uỷ quyền (`window.KVPV_DAILY?.vnTime` / `__getKVPV3()?.vnTime`), literal chỉ là fallback **và phải khớp `03`** — kể cả **slot string** trong bảng lịch fallback của `04`. `scenarios:check` ghim 13 case `clock:*` + 4 bất biến.
- **Một cửa sổ = một người gửi** (#50): khi `01.ownsProgression()`, `03.redDotTick` chạy `dispatchFixedWindowV102` (7 case) → `04.dispatchFixedWindowV102` **và** khối `territory`/`frontline` cuối `04.dispatch` phải `return`. `46.lanhdiaTeamStep` có cổng `idleReason()`: `attempts` chỉ `requestExpGroup()` reset.
- **Thần Thú boss level per-account**: `tinhThanMainId` = actor tab đó → `mainActor===true` trên **cả 2** tab. `...946`=900, `...941`=800 qua `setBossLevel(800)` (`KVPV_BEAST_BOSS_OVERRIDE_<actor>`). Quota 3 lượt chung, 1 row/level → hạ xong **phải** chờ `BOSS_RESPAWN_MS` 2h.
- Mốc "vừa hạ boss" theo **layer** (`bossLayer()===2`), không theo level cứng (#42). Cửa thoát kèm `!bossRespawnWindow(now).ready`.
- **Kẹt TQ `level_cap`** (#51/#52): ngân sách thoát ải theo level phải **có hồi** — `FAR_STAGE_EXIT_SLOW_MS` (= `FAR_STAGE_EXIT_COOLDOWN_MS` 180s) nhả 1 slot; `unverified_cap` cùng luật. Override `KVPV_FAR_STAGE_EXIT_SLOW_MS` **chỉ đọc**, không `??=` lên `window`. Exit **đã gửi, server trả lời, map không đổi** = bị nuốt → đếm `map/level/wave`, đủ 3 (`FAR_STAGE_EXIT_MAX_IGNORED`) → `stalled` + ngừng gửi + `recover()` (relogin; **không** reload frame = rơi auth).
- **Live CDP**: `_Ba`/`KVPV_*` nằm ở **iframe** `kvpv-tjqy-center`; context tab `play.choingay` trả `{}`. Bắt `executionContextCreated` rồi chọn `origin` chứa `choingay`, đừng kết luận "extension không nạp".
- **Perf (CPU profile CDP)**: cấm quét cấu hình trong `status()`/`skip`, cấm `hierarchyFor`/`findPanel` trong comparator `sort`; index/memo một lần (`tower`, `priorityOrderMemo`).
- `65` pending ACK 30s → `release()` lease `daily` + backoff 30s; `51` pending exit 30s + backoff. `24`/`38`/`47` đã có timeout.
- `dashboard/server.cjs` (:8765): `Chỉ TQ`=12 modules+`THIEN_QUAN`, `Bật hết`=98/98+ALL, `Tất acc`=`actor:'*'`.

## Linh Lung — TẮT mặc định
- Latch `kvpv.linhlung.off.<actorId>`: **thiếu key hoặc `'1'` = TẮT**, chỉ `'0'` = BẬT. Bật lại **chỉ khi user yêu cầu**: `KVPV_LINHLUNG_TH.start({force:true})`; tắt: `KVPV_LINHLUNG_TH.stop()`.
- `start()` từ chối khi latch bật → `autoArm` (1s), `29`,`33`,`31` không tự vào lại. `29`/`33` chỉ nhận goal khi `enabled===true` (set `startedKey`/`towerOwned` trước → kẹt `tower_goal_already_started_no_replay`).
- Replay vô hạn: `followFloor` xoá `pending` → `nextAt=+2s` → `rqEtScene` mới. Siết `C.maxFloorsPerRun=1` bằng `S.entries`/`S.maxEntries` + phase `entry-cap`.
- **`04-engine` cài tower sau guard `if(__getKVPV50()?.installed)return;`** → engine mới chỉ có hiệu lực **sau F5 tab game**. `KVPV_LINHLUNG922` guard 5s khi mismatch; `already_entered` skip tới khi đổi map/force.

## Scene lease / silent-failure
- Mọi nhánh giữ lease cảnh **phải** có mốc dẫn tới `finish()/release()`. `xSent=true` **không** là lần gửi cuối nếu chưa verify ACK (native nuốt `rqEtScene(0)` → lease sống mãi). Sửa chuẩn: cờ chống trùng + `(now-lastSendAt>=gap)` mở lại + reason `*_timeout`/`*_gave_up`.
- `20`: `tick()` short-circuit `if(S.pending){processPending();return;}` nên nhánh `!common()→release()` **không** cứu được. `48`: `restore()` no-op (guard `common()`), `S.saved` chỉ trả ở tick đầu về cảnh thường — đừng sửa.
- `enter(type,target,call)` fire-and-forget: `follow()` bọc `C.enterTimeoutMs` 45s → `finish(false,...,120000)`. `checkEnterScene` chỉ 5 điểm (`60`, `74`, `04-engine`, `02-scene.exit`).
- Give-up ở `14`/`16`: **không** `release()`+`phase='WAITING'` (tick sau reserve lại → complete→exit→fail). Giữ `EXITING`, chỉ ngừng `renew`. `63` reset `exitGaveUp` khi `S.completed!==today`.
- Sau khi thay nhánh có `return`, đọc lại **tất cả** cờ nhánh cũ set (#34: sót `F.blocking` → sai `blockingRedIds()`).
- Pending không timeout (#35/#36): `61`,`64`,`70`,`69` — clear row phải chứng minh không gửi lại: `claimed` set trong `ack()` (61/64), `sent.add` lúc gửi (70/69); `sent.add` trong ack thì **không** clear.
- `_Sa.svrTime` là epoch **ms** nhưng có thể `0`/rác; `?? Date.now()` **không** cứu `0`. Dùng `serverMs()` (`03:2081`, `>1e12`, lệch ≤12h) trước khi suy ra ngày/thứ (#37).
