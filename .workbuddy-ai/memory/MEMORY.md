# KVPV Memory
Daily log `.workbuddy-ai/memory/YYYY-MM-DD.md` (append-only). File này: chỉ bất biến bền vững.
User order 2026-12-03: mọi thay đổi code/build phải ghi vào **cả** daily log và file này.

## User shortcuts
- "mở 2 acc" = mở/gắn lại cả 2 tab game, không hỏi lại profile/URL. Edge qua junction `C:\Users\admin\.kvpv-edge-link` + `--remote-debugging-port=9222`; `Default` = actor `10228867268946` (gg_id `3495fd15a0a1f981`), `Profile 3` = actor `10228867268941` (gg_id `3495fdcf53b37981`). Lệnh chi tiết: `AI_CONTEXT/HANDOFF.md` mục 20. Tab mới không tự attach → gọi `attach(tabId)` trong service worker KVPV tương ứng, rồi verify `__KVPV_OWN_ACTOR_ID` + `__KVPV_LIVE_BUILD` cả 2 tab. Chưa có 9222 thì restart Edge với flag.
- CDP one-shot: copy khung từ `scripts/cdp-watch-linh-lung.cjs` (lọc `type==='page'` + `play.choingay.vn/1046`, `Runtime.enable`, chọn context có `__KVPV_OWN_ACTOR_ID` + `KVPV.core.scene.combat`).

## Build/runtime
- Source `esm/modules/*.mjs`; `npm run build`→FULL/ESM/MANIFEST + Edge core; `node build-android.cjs`→Android; `src/` snapshot; ext loads FULL.
- Host rebuild ~150ms: declare before use, `receive()` try/catch, `__safeInit`, lỗi vào `KVPV_INIT_ERRORS`; **không** `delete window.KVPV_*`; `stop()` phải clear timer. Force `04-engine`→`05-event-manager`.
- Không paste 3.7MB; ext/F5. `maintenance.lock` giữ build. `edge-addon/core.js` sinh từ `live/core.cjs` — sửa core phải sửa `live/core.cjs` rồi build.
- Module có timer/global API **phải** `old?.stop?.('reload')` trong `initialize()` (`90`, `91`), nếu không mỗi rebuild leak 1 timer + chồng patch.
- CDP self-click: `edge-addon/input-click.js` set `__KVPV_SELF_CLICK={stamp,x,y,at}` trước `Input.dispatchMouseEvent`; `01-parallel-actions.userInput` chỉ bỏ qua `pointerdown` trusted khớp marker (<1000ms, <4px); input thật vẫn set `__KVPV_USER_UI_UNTIL` 5s.
- Edge attach/restore lấy URL từ `chrome.debugger.getTargets()` (`tab.url` rỗng với `activeTab`); `pump()` fallback `entry.adapter.url`, không detach vì URL rỗng. `desiredTabs` trong `storage.local`. `GameBridge.attach()` phải probe session cũ bằng `Runtime.evaluate`, stale thì `removeSession()`+attach+`Runtime.enable` lại.
- Scheduler status (`KVPV_DAILY`, `KVPV_V9`, `KVPV_EVENTS13`, `KVPV_EVENTS25`) chỉ in khi `status(true)`.

## Strict minimal code policy
- Extend source có sẵn trước khi tạo mới; không wrapper/manager/factory/adapter/registry/utility trùng, không module riêng cho 1 hàm, không rewrite chỉ đổi style. Xóa phải chứng minh qua static import, index fan-out, manifest, runtime registration, dynamic import, reflection, bundle sinh ra. Giữ public API/thứ tự/gate. **Không test** (user đã bỏ) — verify bằng build + đọc source. Chỉ 2 file báo cáo mới: `CODEBASE_AUDIT.md`, `OPTIMIZATION_REPORT.md`.

## Policy/arbitration
- Không KNB/fee/GM/forced holy proc; `allowKNB=false`. Giữ `MAP_SKILL_SWEEP(_COMMIT)`, `GAP_SKILL_RETREAT`, `PLAYER_ASK_AT`, `ENTRY_POLICY.manual`, `EVENT_PRIORITY`. Host 98 ON; saved `false` wins.
- `01-red-dot-module.safeContext()` là cổng safe-context **duy nhất** (owned → svipContext → user UI window → beforeTask), 20 call site dùng nó; 6 handler cần toggle gọi `!S.enabled || !safeContext()`, 14 handler không cần gọi. `svipContext(redId===78)` giữ riêng. Guard mới phải dùng `safeContext()`.
- `KVPV_SCENE_ENTRY_GUARD` **không** bọc `rqEtScene` (bỏ ở `a280627`): `status()` stub `installed:false`. `exit(reason)` là API thoát phó bản duy nhất: cần `isInMission`, native `checkEnterScene(0,false)===true` rồi `rqEtScene(0,1)`; chặn dead/user_ui/manual/event_hold. Beast 48 holds 3h.
- Scenarios: config → generated module → `KVPV_MODULE_SCENARIOS`; dashboard chỉ regen; `npm run scenarios:check` (`failures: []`) là verify rẻ nhất sau mỗi đợt đổi reason/state.
- Combat lanes `player|companion|movement`; win movement lane trước mover/speed; `forceClaim()` chỉ cấp cứu. Watchdog sửa `waiting_ready_skill_thuong_or_tuyet_hoc`/`combat_dispatch_wait`. TH300 start luôn `HITRUN_AUTO.rearm()`.

## Combat/movement
- Một package `W.KVPV_SKILL_PACKAGE.applyToScope()` từ `50-companion-combat`; không bản thay thế. `ASK_GAP=50`, TH 12 basics AND 5000ms.
- **Combo phải damage-first** (build `9e3adc75212c`): `comboBasicOrder` đã lọc row ready và sắp theo damage đo được, nên chuỗi ask **phải đi từ head**; xoay `basicCursor` làm skill tốt nhất chỉ được thử đầu tiên 1/N lần. `comboStatus().selection='damage_first'`. Chuỗi fallback `ASK_TRIES=5` giữ nguyên.
- `84-basic310-universal` và `23-beast-island.basicBossTick`: khi `|d-310|>5` **không** return trước khối cast nếu `d>315` — vẫn cast trong lúc đi bộ về vòng, cổng `isValidRange()` native là trọng tài; chỉ nhường slot khi `d<=315` hoặc `standStill()` (TQ/LL/PV). Return sớm ở đây từng làm nhân vật xen kẽ đi/đánh.
- `resetVarietyMemo()` dùng `clear()` trên cùng instance, **không** `new Map()` mỗi ask (ask chạy theo nhịp scan → rác trong game frame).
- Self-invincibility `90` learned skills, `hpPct=35`, skip self-target >35% trong TQ/LL/PV. Budgets 12/5/4@15ms.
- Band 300..310, TQ 306, LL/PV 307, đứng yên; radial recovery 1500ms/eps .001. `KVPV_TH300.recoverFarRing()`: 1 `moveTo` 306/307 khi off-band hoặc `fastCast()` khi on-band; rearm retry 600ms. Watchdog dùng physical scope.
- `84-basic310`/`71` claim movement trước move/boost. `09-range-keeper310` không lùi trong `ringRecovery()`; stall <0.5/1200ms → radial retry. TQ inside+mission mà native target mất/ineligible → keeper chọn boss type-1 `occ===scope.expectedOcc` trong `getRoles()` bằng `combat.setTarget()` (build `84760d31b4b9`, status `retargets`).
- Probe-dedupe `08-range-evidence`: `atPosition(r,kind)` và `tqStandStill(kind)` nhận `kind` từ ngoài (default vẫn probe), `tick()` lấy `scope` **một lần** rồi truyền cho `effectiveScanMs`/`restartScanTimer`/`askGap`; kiểm tra đổi scan interval nằm **sau** `const scope=`. Thêm call site trong cùng luồng đồng bộ phải truyền snapshot, không probe lại.
- `reacquireFarTarget()` `selectTar(1,-1)` ≤1/s, không cướp target; key gồm `occ/id`; release HitRun trước reselect; đổi id = handoff sạch. TQ eligibility cũng key `(id,occ)` — cùng id + occ mới = generation mới. Watchdog 4s/5s sửa target/TH300/HitRun/package.
- `KVPV_TQ_SCOPE.inside` latch map type-35 đã chứng minh trong 8s (`stickyInside`, `insideAgeMs`) vì `isInMission` lật theo wave; đổi map mất latch ngay; actor không thuộc extension thì không latch. Không có latch thì far-ring/keeper/frozen-exit mất `inside` giữa wave.
- TQ tự vượt chỉ ghi `m.auto`; trong ải `challenge(cfg[0])` bị `checkEnterScene` từ chối khi `isInMission` (noti "Trong phó bản không thể đổi sang phó bản khác"). Gate 3 wave `tuVuotWaveReady` **chỉ** cho press trong ải; `enterFromCommon` bỏ gate (`stageGate(...,entry=true)`) vì sau chết/reset `curWare=1` sẽ khoá acc ngoài map. Gate `waiting_stage_spawn` chặn press khi `isInMission && 0 quái`.
- `09-modes.frozenStageExit` (1/s, trước cửa sổ no-cast): TQ + `TQ_AUTO_CONTROL.requested` + `curWare>=cfg[2]` + 0 quái. **Fast path** `curLv` đổi trên cùng map + 12s (`FAR_STAGE_EXIT_FAST_MS`); **slow path** dùng `lastStagePopulatedAt` (scene rỗng, cập nhật trước mọi policy gate) + 60s (`KVPV_FAR_FROZEN_EXIT_MS`) — **không** dùng no-cast vì caster rỗng vẫn bump `castAttempts`. Cooldown 180s chỉ slow path; cap 2/level; status `farWatchdog.stageExit`. Scene có quái lại → xoá `stageExitCheckAt`; nếu vẫn `isInMission` coi như exit bị nuốt → `lastFarStageExitAt=-Infinity` **và** `farExitSentKey=''/farExitSentAt=-Infinity`. Exit **verify sau 3s** (`FAR_STAGE_EXIT_VERIFY_MS`): phải **đổi map** *và* hết `isInMission` — chỉ hết cờ là báo nhầm (đã từng cooldown 180s khi actor vẫn ở 2991/`curSceneId=2011`). Vẫn nguyên map thì bỏ cooldown (cap + unverified 2/level vẫn chặn). `exit_unverified` bỏ cooldown, retry 1 lần cùng luồng. `exit()` phải huỷ retry `_sgt` + `auto=false` trước `rqEtScene(0,1)`. Ải kẹt (`curSceneId=2011` lệch `currentID=299x`) chỉ F5 mới sạch.

## Features/dashboard
- TQ focus OFF default; ON chặn LL/PV auto-entry. Beast `23`: scene 48 (3 boss/3h + hold), 49 quests, Long Phách 60s; Phượng Huyết red-dot.
- **Thần Thú boss level là per-account, không phải nhánh code**: `tinhThanMainId` mặc định = `__KVPV_OWN_ACTOR_ID` của chính tab và `tinhThanCloneId` rỗng → `mainActor===true` trên **cả 2** tab. Acc chính `10228867268946` = 900 (mặc định); acc phụ `10228867268941` = 800 qua `KVPV_BEAST_ISLAND.setBossLevel(800)` (ghi `KVPV_BEAST_BOSS_OVERRIDE_<actor>` + đi theo `_handoff`). Status đúng phải là `bossSelection:'manual_override'`, `bossOrder:[800,800,800]`. Quota `getMACurPsNum()` 3 lượt dùng chung, mỗi level 1 row → hạ xong **phải** thoát map chờ `BOSS_RESPAWN_MS` 2h.
- Mốc "vừa hạ boss" phải theo **layer** (`bossLayer()===2`), không theo một level cứng: khoá cứng `lastBossTargetLevel===900` làm acc đánh 800 không arm respawn → đứng nguyên scene 49 với `waiting_respawn` cho boss đã chết (#42). Cửa thoát phải kèm `!bossRespawnWindow(now).ready` để vào lại tay sau 2h không bị đá ra.
- **Linh Lung đang TẮT mặc định** — xem mục riêng dưới.
- Marry arena (`65`) pending ACK tối đa 30s rồi `release()` lease `daily` + backoff 30s (`retryAfter`); Yêu Vương (`51`) pending exit 30s + backoff, giữ reason `waiting_exit_ack_no_retry`. `24-summon-boss` (30s), `38-reborn-executors` (120s), `47-boss-team` (`PENDING_TTL_MS` 120s) **đã** có timeout — đừng sửa lại.
- Standalone `dashboard/server.cjs` (127.0.0.1:8765). `Chỉ TQ`=12 modules+`scopeLock:'THIEN_QUAN'`; `Bật hết`=98/98+ALL; `Tất acc`=`actor:'*'`; `72` nhận `scopeLock`; `09-modes` từ chối non-TQ.
- `91-free-tq-rewards.js` giữ `_Ba._j6._yeh` "Nhận(10)" chỉ trong TQ, khôi phục `_meh` khi rời/stop, không gọi `pickTpRwd()`; category `far`. Module duy nhất patch prototype native → luôn kiểm `old.stop` **và** marker `__kvpvFreeTqRewardHold` (`releaseStrayHold()/clearHandoff()`).

## Linh Lung — công tắc TẮT mặc định (build `2a8381ee1354`)
- Latch `kvpv.linhlung.off.<actorId>` trong `localStorage`: **thiếu key hoặc `'1'` = TẮT**, chỉ `'0'` = BẬT.
- Bật lại **chỉ khi user yêu cầu**: `KVPV_LINHLUNG_TH.start({force:true})` (ghi `'0'`, `armTianQuan()` + `tower.start()`, bền qua reload). Tắt: `KVPV_LINHLUNG_TH.stop()` (ghi `'1'`).
- `start()` từ chối khi latch bật → `autoArm` (timer 1s), `29-quest-goals`, `33-progress-planner`, `31-map-task-radar` đều không tự vào lại (`disabled_until_requested` / `manual_stopped`). Không module nào gọi thẳng `KVPV_LINHLUNG922.start()`.
- `29`/`33` chỉ nhận goal khi status trả `enabled===true` (trước đây set `startedKey`/`towerOwned` trước → kẹt `tower_goal_already_started_no_replay`).
- Vòng replay vô hạn: `followFloor` xoá `pending` → `nextAt=+2s` → `sendFloor` gửi `rqEtScene` mới, không đếm. Siết `C.maxFloorsPerRun=1` bằng `S.entries`/`S.maxEntries` + phase `entry-cap`; `start()` reset bộ đếm, nhận `options.maxEntries`; status `entriesThisRun`/`maxEntries`.
- **`04-engine` cài tower sau guard `if(__getKVPV50()?.installed)return;`** → engine mới chỉ có hiệu lực **sau F5 tab game**; reload extension không đủ (facade đổi ngay, `entriesThisRun` vẫn `undefined` tới F5).
- `KVPV_LINHLUNG922` guard 5s khi mismatch thật; `fighting` = `scope_ok`; `already_entered` skip tới khi đổi map/force.

## Scene lease / silent-failure invariant
- Mọi nhánh state machine đang giữ lease cảnh **phải** có mốc thời gian dẫn tới `finish()/release()`. Cờ `xSent=true` **không bao giờ** được là lần gửi cuối nếu chưa verify ACK — native nuốt `rqEtScene(0)` → `renew()` mỗi tick → lease sống mãi → queue daily đứng sau. Cách sửa chuẩn: giữ cờ chống trùng + `(now-lastSendAt>=gap)` mở lại đường gửi + reason `*_timeout`/`*_gave_up`.
- `20-daily-trial`: `tick()` short-circuit `if(S.pending){processPending();return;}` nên nhánh `!common()→release()` **không** cứu được.
- `48-guild-boss` khi give-up ở `!common()`: `restore()` no-op (guard `common()`), `S.saved` chỉ trả ở tick đầu về cảnh thường — **đừng** sửa guard này.
- `enter(type,target,call)` ở `03-daily-core`/`04-engine` fire-and-forget an toàn có giới hạn: `follow()` bọc `C.enterTimeoutMs` 45s → `finish(false,...,120000)`. Đừng thêm guard.
- `checkEnterScene` chỉ 5 điểm dùng toàn repo (`60-quiz-auto`, `74-tien-ton-native-auto`, `04-engine` ~43460, `02-scene.exit`).
- Khi give-up ở `14`/`16`: **không** `release()` + `phase='WAITING'` (tick sau reserve lại → vòng complete→exit→fail). Đúng: giữ `EXITING`, chỉ ngừng `renew`. `63` phải reset `exitGaveUp` trong nhánh `S.completed!==today`.
- Sau khi thay một nhánh có `return`, đọc lại **tất cả** cờ nhánh cũ set (bài học #34: sót `F.blocking` → sai `blockingRedIds()`).
- Pending không timeout (#35/#36): `61-peak-chest`, `64-eight-chest`, `70-four-worship`, `69-marry-rewards`. Trước khi clear row phải chứng minh **không gửi lại**: `claimed` chỉ set trong `ack()` (61/64), `sent.add` chạy lúc gửi (70/69). Module nào `sent.add` nằm trong ack thì **không** được clear.
- `_Sa.svrTime` là epoch **ms** nhưng có thể `0`/rác; `?? Date.now()` **không** cứu `0`. Luôn dùng cửa sổ `serverMs()` (`03-daily-core:2081`: `>1e12` + lệch ≤12h) trước khi suy ra ngày/thứ (ca thật: red dot 956, #37).

## Đã rà SẠCH — đừng rà lại
- Rò rỉ timer: 100% module có global API + timer đều stop bản cũ trong `initialize()`.
- `catch` rỗng: 129 cái, chỉ 1 bọc hành động thật (`25-rune-boss`, #33).
- Đơn vị thời gian: `_Sa.svrTime` epoch ms (như trên).
- One-shot exit/entry: đã sửa `20`, `48`, `14`, `16`, `63`, `23` (daily), `60`, `71`, `01-red-dot` (chiến tuyến 110). `23` infinite `gaveUp` retry 15s vô hạn là **cố ý**.
- Pending ACK không timeout: `61`, `64`, `70`, `69`.
- Hợp đồng liên module: `_handoff().work` (tham chiếu sống), `claimed` array từ `61`, mọi khôi phục Set đều `new Set(carry.x)`, `72` đã hardened bằng `continue`+`pendingModules`, `frozenStageExit` verify-trước-cap khớp latch 8s.
- `01-red-dot-module:5031` `waiting_other_compose_ack` **đã xóa** (#38) — dead code, đừng điều tra lại.
- Muốn tìm tiếp phải đổi lớp: contract dữ liệu native, logic chọn target combat.
