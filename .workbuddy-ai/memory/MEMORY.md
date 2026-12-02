# KVPV Memory
Daily log `.workbuddy-ai/memory/YYYY-MM-DD.md` (append-only). Durable invariants only.
User order 2026-12-03: mọi thay đổi code/build phải ghi vào **cả** daily log và `MEMORY.md` này, không chỉ daily log.

## User shortcuts
- "mở 2 acc" = mở/gắn lại cả 2 tab game KVPV, không cần hỏi lại profile/URL. Edge chạy qua junction `C:\Users\admin\.kvpv-edge-link` với `--remote-debugging-port=9222`; `Default` = actor `10228867268946`, gg_id `3495fd15a0a1f981`; `Profile 3` = actor `10228867268941`, gg_id `3495fdcf53b37981`. Lệnh chi tiết ở `AI_CONTEXT/HANDOFF.md` mục 20. Tab mới thường không tự attach: gọi `attach(tabId)` trong KVPV extension service worker tương ứng (hàm global của `background.js`), rồi verify `__KVPV_OWN_ACTOR_ID` + `__KVPV_LIVE_BUILD` trên cả 2 tab. Nếu chưa có CDP 9222 thì restart Edge với flag trước.

## Build/runtime
- Source `esm/modules/*.mjs`; `npm run build`→FULL/ESM/MANIFEST + Edge core, `node build-android.cjs`→Android userscript/ZIP; `src/` snapshot; ext loads FULL.
- Host rebuilds ~150ms: declare before use, `receive()` try/catch, `__safeInit`, errors in `KVPV_INIT_ERRORS`; never `delete window.KVPV_*`; `stop()` clears timers. Force `04-engine`→`05-event-manager`.
- No 3.7MB paste; ext/F5. `maintenance.lock` holds build; no verify. Native: queued writes; reload ext for `edge-addon/*`. `edge-addon/core.js` là file sinh từ `live/core.cjs` bởi `build-edge-addon.cjs` — mọi sửa core phải sửa `live/core.cjs` rồi build, nếu không `npm run build` sẽ ghi đè fix.
- CDP self-click: `edge-addon/input-click.js` đặt `window.__KVPV_SELF_CLICK={stamp,x,y,at}` trong game frame trước `Input.dispatchMouseEvent`; `01-parallel-actions.userInput` chỉ bỏ qua `pointerdown` trusted khớp marker (<1000ms, <4px), mọi input thật vẫn set `__KVPV_USER_UI_UNTIL` 5s.
- Edge attach/restore phải lấy URL từ `chrome.debugger.getTargets()` (`tab.url` rỗng khi chỉ có `activeTab`); `pump()` fallback `entry.adapter.url`, không tự detach vì URL rỗng. `desiredTabs` lưu `storage.local` (session bị xoá khi worker idle); chỉ xoá tab khi `chrome.tabs.get` báo tab đóng. `GameBridge.attach()` phải probe session cached bằng `Runtime.evaluate`, nếu stale thì `removeSession()` + attach + `Runtime.enable` lại, nếu không bridge giữ context/frameId cũ và không nạp build mới sau reload.
- TQ frozen exit: verify chạy trước cap; exit unverified trả slot cap và tính riêng `farStageUnverifiedExits` (tối đa 2/level) để retry không bị `level_cap` khoá; status `stageExit.unverified/unverifiedCap`.
- Stale actor: 60s reload keyed `sessionId|actor|reason`; only `contextActors.ready` actionable. 72 ignores legacy keys `skillCooldowns|eventDays|outsideVisualSpeed`; rejection voids TQ 306/50ms.
- Scheduler status APIs (`KVPV_DAILY`, `KVPV_V9`, `KVPV_EVENTS13`, `KVPV_EVENTS25`) print only with `status(true)`; default quiet during combat.

## Strict minimal code policy
- Extend existing source before creating anything new; no wrapper/manager/factory/adapter/registry/utility duplicate, no extra module for one function, no style-only rewrite. Deletion requires proof across static imports, index fan-out, manifest schema/bootstrap, runtime registration, dynamic imports, reflection, and generated bundle. Preserve public API/order/gates; no tests (removed by user order), validate via build + source review. `CODEBASE_AUDIT.md` / `OPTIMIZATION_REPORT.md` are the only allowed new report files.

## Policy/arbitration
- No KNB/fee/GM/forced holy proc; `allowKNB=false`. Keep `MAP_SKILL_SWEEP(_COMMIT)`, `GAP_SKILL_RETREAT`, `PLAYER_ASK_AT`, `ENTRY_POLICY.manual`, `EVENT_PRIORITY`. Host 98 ON; saved `false` wins.
- `KVPV_SCENE_ENTRY_GUARD` **không còn bọc `rqEtScene`** (bỏ ở `a280627`): `status()` là stub `installed:false`, không hold/không chặn đổi map. `exit(reason)` là API thoát phó bản duy nhất: cần `isInMission`, qua native `checkEnterScene(0,false)===true` rồi `rqEtScene(0,1)`; chặn dead/user_ui/manual/event_hold. Beast 48 holds 3h cooldown.
- Scenarios: config → generated module → `KVPV_MODULE_SCENARIOS`; dashboard edits regen only; explicit build+rollback; `npm run scenarios:check`.
- Combat lanes `player|companion|movement`; win movement lane before mover/speed; `forceClaim()` emergency-only. Watchdog repairs `waiting_ready_skill_thuong_or_tuyet_hoc`/`combat_dispatch_wait`. TH300 start always `HITRUN_AUTO.rearm()`.

## Combat/movement
- One package `W.KVPV_SKILL_PACKAGE.applyToScope()` from `50-companion-combat`; no alternates. `ASK_GAP=50`, TH 12 basics AND 5000ms.
- Self-invincibility `90` learned skills, `hpPct=35`, skip self-target >35% in TQ/LL/PV. Budgets 12/5/4@15ms.
- `84-basic310`/`71` claim movement before move/boost. `KVPV_TH300.recoverFarRing()`: one 306/307 radial `moveTo` off-band or `fastCast()` on band; rearm retries 600ms. Watchdog uses physical scope.
- Band 300..310, TQ 306, LL/PV 307, stand still; radial recovery 1500ms/eps .001. `09-range-keeper310` never withdraws in `ringRecovery()`; stall <0.5/1200ms → radial retry. Profiles 306/307 @50ms main.
- `reacquireFarTarget()` `selectTar(1,-1)` ≤1/s, no steal; key has `occ/id`; release HitRun before reselect; target-id change = clean handoff. TQ eligibility also keys on `(id,occ)` pair: same id + new occ is a new generation. Watchdog 4s/5s repairs target/TH300/HitRun/package.
- `KVPV_TQ_SCOPE`: `inside` latch map type-35 đã chứng minh trong 8s (`stickyInside`, `insideAgeMs`) vì `isInMission` lật theo từng đợt quái; đổi map là mất latch ngay, actor không thuộc extension thì không latch. Không có latch này thì far-ring/keeper/frozen-exit mất `inside` giữa wave.
- TQ tự vượt chỉ ghi `m.auto`; trong ải native `challenge(cfg[0])` bị chính `checkEnterScene` từ chối khi `isInMission` còn true (noti "Trong phó bản không thể đổi sang phó bản khác"). Gate 3 wave (`tuVuotWaveReady`) **chỉ áp cho press trong ải**; `enterFromCommon` (từ OUTSIDE) bỏ qua gate này (`stageGate(...,entry=true)`) vì sau chết/reset `curWare=1` sẽ khoá acc ngoài map vĩnh viễn. Gate `waiting_stage_spawn` chặn press khi `isInMission && 0 quái`. `09-modes.frozenStageExit` (1 lần/giây, gọi trước cửa sổ no-cast): TQ + `TQ_AUTO_CONTROL.requested` + `curWare>=cfg[2]` + 0 quái; **fast path** `curLv` vừa đổi **trên cùng map** + 12s (`FAR_STAGE_EXIT_FAST_MS`); **slow path** dùng đồng hồ **scene rỗng** `lastStagePopulatedAt` (cập nhật trước mọi policy gate) + 60s (`KVPV_FAR_FROZEN_EXIT_MS`) — KHÔNG dùng no-cast vì caster rỗng target vẫn bump `castAttempts`. Cooldown 180s chỉ cho slow path; cap 2/level; status `farWatchdog.stageExit={level,exits,cap,emptyMs,levelUpAgeMs,verifying}`. Exit được **verify sau 3s** (`FAR_STAGE_EXIT_VERIFY_MS`): vẫn `isInMission` → `exit_unverified`, bỏ cooldown và retry 1 lần trong cùng luồng (cap vẫn chặn tổng). `exit()` phải **huỷ retry `_sgt`** + `auto=false` trước `rqEtScene(0,1)`. Ải kẹt (`curSceneId=2011` lệch `currentID=299x`) chỉ F5 mới chắc chắn sạch.

## Features/dashboard
- TQ focus OFF default; ON blocks LL/PV auto-entry. Beast `23`: scene 48 (3 bosses/3h + hold), 49 quests, Long Phách 60s; Phượng Huyết red-dot.
- Linh Lung 922 guard 5s on real mismatch; `fighting` = `scope_ok`. `already_entered` skips until map change/force.
- Marry arena (`65`) pending ACK tối đa 30s rồi `release()` lease `daily` + backoff 30s (`retryAfter`); nếu không, ACK bị nuốt sau đổi map sẽ renew lease vĩnh viễn và chặn `canStage` của TQ. Yêu Vương (`51`) cũng có pending exit timeout 30s + backoff, giữ nguyên reason `waiting_exit_ack_no_retry` để khỏi đụng scenario.
- Standalone `dashboard/server.cjs` (127.0.0.1:8765). `Chỉ TQ`=12 modules+`scopeLock:'THIEN_QUAN'`; `Bật hết`=98/98+ALL; `Tất acc`=`actor:'*'`; `72` accepts `scopeLock`; `09-modes` refuses non-TQ.
- `91-free-tq-rewards.js` holds `_Ba._j6._yeh` "Nhận(10)" countdown only inside TQ, restores native `_meh` on leave/stop, never calls `pickTpRwd()`; dashboard category `far`.
