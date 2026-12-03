# KVPV Memory
Daily log `.workbuddy-ai/memory/YYYY-MM-DD.md` (append-only). File này: bất biến bền vững; chi tiết từng lần sửa ở `CODEBASE_AUDIT.md` §7.1. User order 2026-12-03: mọi thay đổi code/build ghi vào **cả** daily log và file này.

## Shortcut
- "mở 2 acc" = mở/gắn lại 2 tab game, không hỏi lại. Edge junction `C:\Users\admin\.kvpv-edge-link` + `--remote-debugging-port=9222`; `Default`=`10228867268946`, `Profile 3`=`10228867268941`. Lệnh + khung CDP: `AI_CONTEXT/HANDOFF.md` §20. Tab mới không tự attach → `attach(tabId)` trong service worker, verify `__KVPV_OWN_ACTOR_ID`+`__KVPV_LIVE_BUILD`.

## Build/runtime
- Source `esm/modules/*.mjs`; `npm run build`→FULL/ESM/MANIFEST+Edge core; `node build-android.cjs`→Android; ext loads FULL.
- Host rebuild ~150ms: declare before use, `receive()` try/catch, `__safeInit`, lỗi→`KVPV_INIT_ERRORS`; **không** `delete window.KVPV_*`; `stop()` clear timer. Force `04-engine`→`05-event-manager`.
- Không paste 3.7MB; ext/F5. `maintenance.lock` giữ build. `edge-addon/core.js` sinh từ `live/core.cjs` → sửa core phải sửa `live/core.cjs` rồi build. Module có timer/global API phải `old?.stop?.('reload')` trong `initialize()`.
- Edge attach lấy URL từ `chrome.debugger.getTargets()` (`tab.url` rỗng với `activeTab`); `desiredTabs` trong `storage.local`; `GameBridge.attach()` probe `Runtime.evaluate` rồi `Runtime.enable`.

## Strict minimal code
- Extend source có sẵn trước khi tạo mới; không wrapper/manager/factory/adapter/registry/utility trùng, không module riêng cho 1 hàm, không rewrite chỉ đổi style. Xóa phải chứng minh qua import/manifest/registration/bundle sinh ra. Giữ public API/thứ tự/gate. **Không test** — verify bằng build + đọc source. Chỉ 2 file báo cáo mới: `CODEBASE_AUDIT.md`, `OPTIMIZATION_REPORT.md`.

## Policy/arbitration
- Không KNB/fee/GM/forced holy proc; `allowKNB=false`. Giữ `MAP_SKILL_SWEEP(_COMMIT)`,`GAP_SKILL_RETREAT`,`PLAYER_ASK_AT`,`ENTRY_POLICY.manual`,`EVENT_PRIORITY`. Host 98 ON; saved `false` wins.
- **`EVENT_SCHEDULE.priority` là quyết định** (#44): số **nhỏ** = quan trọng hơn. `activeAuto()`/`reservation()`/`62.manualReservation()`: event **đang mở** thắng chưa mở → cùng mở thì `priority`→`end`→`key`; chưa mở theo `start` gần nhất. **Không** đụng `deferInBossScope()` (boss vẫn thắng event) và `23.priority_over_event` — cố ý.
- `01-red-dot-module.safeContext()` là cổng safe-context **duy nhất** (owned→svipContext→user UI window→beforeTask); 6 handler cần toggle gọi `!S.enabled||!safeContext()`, 14 handler không cần. Guard mới phải dùng `safeContext()`.
- `KVPV_SCENE_ENTRY_GUARD` **không** bọc `rqEtScene` (`a280627`): `status()` stub `installed:false`. `exit(reason)` là API thoát phó bản duy nhất: cần `isInMission`, native `checkEnterScene(0,false)===true` rồi `rqEtScene(0,1)`; chặn dead/user_ui/manual/event_hold.
- Verify: `npm run build` + `npm run scenarios:check` (`failures:[]`); scenarios config→module sinh ra→`KVPV_MODULE_SCENARIOS`.
- Combat lanes `player|companion|movement`; win movement lane trước mover/speed; `forceClaim()` chỉ cấp cứu. Watchdog sửa `waiting_ready_skill_thuong_or_tuyet_hoc`/`combat_dispatch_wait`.

## Combat/movement
- Một package `W.KVPV_SKILL_PACKAGE.applyToScope()` từ `50-companion-combat`; `ASK_GAP=50`, TH 12 basics AND 5000ms.
- **Combo damage-first** (`9e3adc75212c`): `comboBasicOrder` đã lọc row ready + sắp theo damage → ask **phải đi từ head**; xoay `basicCursor` làm skill tốt nhất chỉ được thử đầu 1/N lần. `ASK_TRIES=5`.
- `84-basic310-universal` + `23.basicBossTick`: `|d-310|>5` **không** return trước khối cast khi `d>315` — vẫn cast lúc đi bộ về vòng; chỉ nhường slot khi `d<=315` hoặc `standStill()` (TQ/LL/PV). `isValidRange()` native là trọng tài.
- `resetVarietyMemo()` dùng `clear()` cùng instance, không `new Map()` mỗi ask.
- Band 300..310, TQ 306, LL/PV 307, đứng yên; radial recovery 1500ms/eps .001. `recoverFarRing()`: `moveTo` 306/307 khi off-band hoặc `fastCast()` khi on-band, rearm 600ms. `84-basic310`/`71` claim movement trước move/boost. `09-range-keeper310` không lùi trong `ringRecovery()`; stall <0.5/1200ms → radial retry; TQ mất target → keeper `setTarget()` boss type-1 `occ===expectedOcc`.
- `reacquireFarTarget()` `selectTar(1,-1)` ≤1/s, không cướp target; key `occ/id`; release HitRun trước reselect. TQ eligibility key `(id,occ)`. Watchdog 4s/5s.
- `KVPV_TQ_SCOPE.inside` latch map type-35 đã chứng minh trong 8s (`stickyInside`) vì `isInMission` lật theo wave; đổi map mất latch. Thiếu latch thì far-ring/keeper/frozen-exit mất `inside`.
- TQ tự vượt chỉ ghi `m.auto`; trong ải `challenge(cfg[0])` bị `checkEnterScene` từ chối khi `isInMission`. `tuVuotWaveReady` **chỉ** cho press trong ải; `enterFromCommon` bỏ gate vì `curWare=1` sau chết sẽ khoá acc ngoài map. `waiting_stage_spawn` chặn press khi `isInMission && 0 quái`.- `09-modes.frozenStageExit` (1/s, trước cửa sổ no-cast): TQ + `requested` + `curWare>=cfg[2]` + 0 quái. **Fast** `curLv` đổi cùng map + 12s; **slow** `lastStagePopulatedAt` + 60s — **không** dùng no-cast vì caster rỗng vẫn bump `castAttempts`. Cooldown 180s chỉ slow; cap 2/level. Có quái lại → xoá `stageExitCheckAt`; vẫn `isInMission` = bị nuốt → reset `lastFarStageExitAt` + `farExitSentKey/At`. Verify 3s: phải **đổi map** *và* hết `isInMission`. Vẫn nguyên map → bỏ cooldown. `exit()` huỷ `_sgt` + `auto=false` trước `rqEtScene(0,1)`. Ải kẹt (`curSceneId=2011`) chỉ F5.

## Features/dashboard
- TQ focus OFF default; ON chặn LL/PV auto-entry. Beast `23`: scene 48 (3 boss/3h + hold), 49 quests, Long Phách 60s; Phượng Huyết red-dot.
- **Thần Thú boss level per-account**: `tinhThanMainId` = actor của chính tab, `tinhThanCloneId` rỗng → `mainActor===true` trên **cả 2** tab. `...946`=900 (mặc định); `...941`=800 qua `KVPV_BEAST_ISLAND.setBossLevel(800)` (ghi `KVPV_BEAST_BOSS_OVERRIDE_<actor>`). Status đúng: `bossSelection:'manual_override'`, `bossOrder:[800,800,800]`. Quota 3 lượt dùng chung, 1 row/level → hạ xong **phải** thoát chờ `BOSS_RESPAWN_MS` 2h.
- Mốc "vừa hạ boss" theo **layer** (`bossLayer()===2`), không theo level cứng (#42). Cửa thoát kèm `!bossRespawnWindow(now).ready`.
- **Linh Lung đang TẮT mặc định** — mục riêng dưới.
- **Perf đo bằng CPU profile CDP**: cấm vòng quét cấu hình trong `status()`/`skip`, cấm `hierarchyFor`/`findPanel` trong comparator `sort`; index/memo một lần (`tower`, `priorityOrderMemo`).
- `65` pending ACK 30s → `release()` lease `daily` + backoff 30s; `51` pending exit 30s + backoff (`waiting_exit_ack_no_retry`). `24` (30s), `38` (120s), `47` (`PENDING_TTL_MS` 120s) **đã** có timeout — đừng sửa.
- `dashboard/server.cjs` (127.0.0.1:8765): `Chỉ TQ`=12 modules+`scopeLock:'THIEN_QUAN'`, `Bật hết`=98/98+ALL, `Tất acc`=`actor:'*'`.

## Linh Lung — công tắc TẮT mặc định
- Latch `kvpv.linhlung.off.<actorId>` trong `localStorage`: **thiếu key hoặc `'1'` = TẮT**, chỉ `'0'` = BẬT. Bật lại **chỉ khi user yêu cầu**: `KVPV_LINHLUNG_TH.start({force:true})`; tắt: `KVPV_LINHLUNG_TH.stop()`.
- `start()` từ chối khi latch bật → `autoArm` (1s), `29`, `33`, `31` không tự vào lại (`disabled_until_requested`).
- `29`/`33` chỉ nhận goal khi status trả `enabled===true` (set `startedKey`/`towerOwned` trước → kẹt `tower_goal_already_started_no_replay`).
- Replay vô hạn: `followFloor` xoá `pending` → `nextAt=+2s` → gửi `rqEtScene` mới. Siết `C.maxFloorsPerRun=1` bằng `S.entries`/`S.maxEntries` + phase `entry-cap`; status `entriesThisRun`.
- **`04-engine` cài tower sau guard `if(__getKVPV50()?.installed)return;`** → engine mới chỉ có hiệu lực **sau F5 tab game**. `KVPV_LINHLUNG922` guard 5s khi mismatch thật; `already_entered` skip tới khi đổi map/force.

## Scene lease / silent-failure invariant
- Mọi nhánh giữ lease cảnh **phải** có mốc dẫn tới `finish()/release()`. `xSent=true` **không** là lần gửi cuối nếu chưa verify ACK — native nuốt `rqEtScene(0)` → `renew()` mỗi tick → lease sống mãi → queue daily đứng. Sửa chuẩn: cờ chống trùng + `(now-lastSendAt>=gap)` mở lại đường gửi + reason `*_timeout`/`*_gave_up`.
- `20`: `tick()` short-circuit `if(S.pending){processPending();return;}` nên nhánh `!common()→release()` **không** cứu được. `48`: `restore()` no-op (guard `common()`), `S.saved` chỉ trả ở tick đầu về cảnh thường — **đừng** sửa guard.
- `enter(type,target,call)` fire-and-forget an toàn có giới hạn: `follow()` bọc `C.enterTimeoutMs` 45s → `finish(false,...,120000)`. `checkEnterScene` chỉ 5 điểm (`60`, `74`, `04-engine`, `02-scene.exit`).
- Give-up ở `14`/`16`: **không** `release()`+`phase='WAITING'` (tick sau reserve lại → complete→exit→fail). Giữ `EXITING`, chỉ ngừng `renew`. `63` reset `exitGaveUp` khi `S.completed!==today`.
- Sau khi thay nhánh có `return`, đọc lại **tất cả** cờ nhánh cũ set (#34: sót `F.blocking` → sai `blockingRedIds()`).
- Pending không timeout (#35/#36): `61`, `64`, `70`, `69`. Trước khi clear row phải chứng minh **không gửi lại**: `claimed` set trong `ack()` (61/64), `sent.add` lúc gửi (70/69). `sent.add` trong ack thì **không** clear.
- `_Sa.svrTime` là epoch **ms** nhưng có thể `0`/rác; `?? Date.now()` **không** cứu `0`. Dùng `serverMs()` (`03-daily-core:2081`: `>1e12`, lệch ≤12h) trước khi suy ra ngày/thứ (#37).

## Đã rà SẠCH — đừng rà lại
- Timer leak, `catch` rỗng (129), one-shot exit/entry (`20`,`48`,`14`,`16`,`63`,`23`,`60`,`71`,`01-red-dot`; `23` retry 15s **cố ý**), pending ACK `61`/`64`/`70`/`69`, `_handoff`, `01-red-dot:5031` đã xóa (#38). Tìm tiếp: contract native, logic chọn target.
