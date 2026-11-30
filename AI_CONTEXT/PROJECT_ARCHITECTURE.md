# PROJECT_ARCHITECTURE — KVPV

> Mô tả kiến trúc hiện tại đã đối chiếu source. **CONFIRMED** = có path/line; **LIKELY** = cơ chế source hợp lý; **UNKNOWN** = chưa có trace runtime; **REJECTED** = nhận định cũ không còn đúng.

---

## 1. Kiến trúc tổng thể

```text
Dashboard / native host profile
  -> live/desktop-controls.cjs (host validation)
  -> 72-desktop-control.mjs::receive/tick (browser validation + installers)
       -> 09-modes.mjs            KVPV_MODE (mode, map sync, moveTo wrapper)
       -> 08-range-evidence.mjs   KVPV_TH300 (far ring, native hooks, skill sweep)
       -> 02-scene.mjs            KVPV.core.scene (lease + combat dispatcher)
       -> 09-combat-engine.mjs    player-lane serialized sender
       -> 50-companion-combat / 84-basic310 / PVP modules -> claim + native command
```

**CONFIRMED** — `KVPV_ARCHITECTURE_AUDIT.md:32-45`, `AGENTS.md:102-115`; source: `72-desktop-control.mjs:181-317`, `09-modes.mjs:413-525`, `02-scene.mjs:74-162`, `09-combat-engine.mjs:236-381`.

Nguyên tắc then chốt: dispatcher **chỉ arbitration**, không gửi lệnh; `09-combat-engine` là sender player nối tiếp; controller không có lane thì không select/cast/move. **CONFIRMED** — `02-scene.mjs:74-162`, `AGENTS.md:104-107`.

---

## 2. Build/runtime flow

1. `build.cjs:177` gọi `compileModuleRuntime(root,null,catalog).code` từ `live/runtime-bundles.cjs`.
2. `build.cjs:179-187` `prepareUpdate`: stop-list tay, chặn actor/session mismatch.
3. `build.cjs:189-217` nhúng runtime vào FULL/ESM/patch; `build.cjs:219` validate `new vm.Script(fullBundle)`.
4. `live/runtime-bundles.cjs:80-106` tạo imports, `moduleInitializers`, `installOrder`, `__kvpvSafeInit(...)` cho bootstrap, rồi default desktop profile `receive(...)`.
5. `72-desktop-control.mjs:280-288` chỉ gọi `install()` khi API global bị thiếu; nếu API còn thì `start()` trên API cũ (`:291-317`).

**Hệ quả live patch (CONFIRMED source):**
- Bootstrap modules chạy `initialize()` lại. Trong 5 module từng nghi vấn, chỉ `43-context-brain.js` nằm bootstrap (`esm/manifest.json:31`, `live/runtime-bundles.cjs:24-25/85/102`).
- `43` tự arm timer mới (`43-context-brain.mjs:323→154-157→128`) mà không dừng timer cũ → duplicate timer/callback.
- `11-auto-tianquan.js`, `17-linh-lung-th.js`, `31-map-task-radar.js`, `00-skill-async-observer.js` là selectable → thường **không re-init** khi patch; instance cũ tiếp tục chạy.
- **REJECTED**: "mọi patch chạy lại mọi initializer" và "31/00 orphan loop" (`31:50`, `00:44-45` có `old.stop()`).

---

## 3. Quan hệ module theo subsystem

### 3.1 Safety/policy
`00-account-policy`, `00-spending-policy`, `00-manual-entry-policy`, `62-event-priority` cung cấp gate chung: `allowKNB=false`, `ENTRY_POLICY.manual`, `EVENT_PRIORITY.hold/canStageNow`. Reader tiêu biểu: `11-auto-tianquan.mjs:59-61`, `17-linh-lung-th.mjs` focus gates. **CONFIRMED** — `AGENTS.md:89-91`, source grep.

### 3.2 Scene + dispatcher
`02-scene.mjs` sở hữu:
- `W.KVPV.core.scene` tại `:227`, `state` `:233`, `dispatcher` `:237`, `stageOwnership` `:252-253`.
- `createCombatDispatcher({settleMs=250,ttlMs=1200})` `:74-78`.
- `refreshContext()` `:89-92`: đổi context key → `lanes.clear()`.
- `select()` `:94-102`: prune expired `:95-96`, sort `priority desc → firstSeen asc → sender asc` `:97-99`.
- `claim()` `:104-113`, `forceClaim()` `:119-130` gọi `select(lane,at)` trước `previous` (P2-8) và xoá candidate mới thua verdict (P2-9, build `c00bc6266d16`); `withdraw()` `:132-141`, `status()` `:143-157`, `reset()` `:159`, freeze `:161`.
- `actorValid()` `:272-287` dùng immutable `W.__KVPV_OWN_ACTOR_ID` (commit `8cc83fb`).
- Wrappers `scene.combat`: claim `:455-457`, force `:458-460`, withdraw `:461`, status `:462`; claim/force gate `actorValid()&&opts.enabled`, withdraw/status không.

Lane claimants (verified): `08-range-evidence.mjs:2631/2659/2690/2736` (80/player), `:3785/3909/3925` (90/movement force), `09-combat-engine.mjs:261` (60/movement), `:294` (70/player), `12:860` (30), `23:887` (85), `50:651` (10/companion), `71:222/237` (60/100), `76:138/358` (100), `77:148`, `78:255`, `80:251`, `81:163` (claim-fail/cast-success withdraw từ P2-11), `84:108/125`, `85:78`, `86:214/223`; watchdog `09-modes.mjs:694`; dead withdraw `09-range-keeper310.mjs:93`. **CONFIRMED** — dispatcher trace + source recheck.

### 3.3 Mode/map/watchdog
`09-modes.mjs` state `S.mode` `:113`, global `:1119`, API freeze `:1113-1115`; `syncMap()` `:413-525` gọi `stopOwners :429/447/460/483`, `start :494/518`, sync boss/watchdog `:523`. Watchdog `combat_dispatch_wait` `:679-695`: đọc `status()`, withdraw owner <80 `:692`, forceClaim `08-range-evidence` prio80 `:694`, guard `priority>=80` `:687-688` (commit `0a1f8a7`). `reacquireFarTarget()` `:554/582`, gate 1000ms `:566`, key `:571/700-702`. **CONFIRMED**.

### 3.4 Far ring / target evidence
`08-range-evidence.mjs` owns `KVPV_TH300`: `ST` `:870-881`, API `:4236-4239`, start `:3700-3711`, stop `:3972`, scan timer `:813`, native hooks `:2404-2452/2941/3076`, sweep bridge `W.KVPV_MAP_SKILL_SWEEP(_COMMIT)` `:2223-2224`. Target identity key `(id,occ,scene)` tại `:2850/3276/3291`; centre probe `:3834/3887`. `W.KVPV_TH300_RUNNING` gán `:3703`, đọc bởi `71:231`, `84:80`. **CONFIRMED**.

`00-far-scope` cung cấp scope kind/current/floor; `00-skill-pacing` giữ stillScopes; `09-range-keeper310` và `84-basic310` giữ band 300..310. **CONFIRMED** — `AGENTS.md:145-152`.

### 3.5 Combat/skill pipeline
- `09-combat-engine.mjs`: `async tick()` `:236-381` nhưng **0 await**; `S.busy` `:239/379`; revalidate target/range/cooldown `:314-341`; `combat.combat` `:343/374`; stop `:384-386`. **CONFIRMED** → RC-06 REJECTED.
- `50-companion-combat.mjs`: claim companion `:651`, `selectSkill :773`, `combat.combat :783`, 1039 subscriber `:848`, package `applyToScope :1152-1178`. **CONFIRMED**.
- `84-basic310-universal.mjs`: priority `:75-88`, `TH300_RUNNING` read `:80`, claim player `:108`, movement `:125`, `scheduleTick` `:92` (P2-12: null timer arm riêng, pollMs no-op giữ nguyên).
- `71-kiem-khieu-basic.mjs`: movement claim `:222`, player claim `:237`, TH300 yield `:231`, `PLAYER_ASK_AT` write `:246`, `scheduleTick` `:210` (P2-12 như `84`).
- Native `selectSkill()` delegates `_f7t()` and mutates readiness; preview phải read-only (`AGENTS.md:100/106`). **CONFIRMED**.
- `04-engine` ACK/scheduler: `sendAndWait :31469-31501` dùng owner riêng + `done` guard, chỉ event `5081`/`6365`; scheduler `every :6271`, callback sync (`ACK-SCOPE-STATIC`, `SCHEDULER-SYNC-STATIC`). BUG-11 POSSIBLE / BUG-12 INERT.

### 3.6 Radar / four scans
- `31-map-task-radar.mjs`: init handoff + `old.stop()` `:50`, radar timer `:125-130`, stop `:119-122`, `runGeneric` `:265-280` (`no_verified_executor :278`), `dispatch` `:287-322`, `R.key=key` `:316`, same-key skip `:299-300`, router `:323-329`. Read-only, no RPC/spending. **CONFIRMED**.
- `31-four-async-scans.mjs`: adapters `:103-143`, `scan()` `:144-193`, `interrupted` `:152-154`, `await inspect :164`, `pending :186/173`, `stop :244-245`, `_handoff :258-261`. **CONFIRMED**.

### 3.7 Events / diagnostics
- `05-event-manager.mjs`: `notify.on` `:1070/1548`, no `notify.off`, hooks giữ đến unload `:1265`; ACK counters `:1046-1064`, confirm/expire `:1440-1454`. Callback-after-stop **CONFIRMED**, duplicate subscription **REJECTED/NOT REPRODUCED** (guards `:342/876/1340`).
- `32-combat-stall.mjs`: read-only snapshot; progress cần ≥4 samples/60s; không issue command. **CONFIRMED** — `AGENTS.md:93-99`.

---

## 4. Luồng dữ liệu tiêu biểu

### 4.1 Combat cast (player)
```text
tick 09-combat-engine:236
  -> target/model snapshot
  -> scene.combat.claim('09-combat-engine',70,'player') :294
  -> revalidate target/range/cooldown :295-341
  -> native combat.combat :343/:374
```
Mọi bước nằm trong một JS turn; không await giữa claim và command. **CONFIRMED**.

### 4.2 Far-ring recovery
```text
09-modes watchdog :703 reacquireFarTarget -> 08.recoverFarRing
08:3785 forceClaim('08-far-ring-recovery',90,'movement')
  -> 08:3797 moveTo
  -> finally 08:3811 withdraw movement
```
Lane movement bị nhả trước native move 1800-2200ms (`08:3826`) → sender khác có thể claim lại. Trace runtime `runtime-trace-20261130-0943.json` cho thấy 12/56 moveTo có `mover.running()===true` (4 `08-centre-tap`, 4 `09-combat-engine`, 4 lane null) → P1-6 được mở lại. Fix P1-6: `08:3785` guard radial, `08:3907` guard centre tap trước khi claim/move; build `d91538504d1a`. Các conflicts lane null/09-combat là native path, không phải extension moveTo.

### 4.3 Map change
```text
09-modes.syncMap :413-525
  -> stopOwners :429/447/460/483 -> TH300/MODE/combat owners stop/start
  -> 02-scene.refreshContext :89-92 clear lanes
  -> KVPV_TH300_RUNNING KHÔNG reset trực tiếp
```
**CONFIRMED** divergence source; stale flag **LIKELY** across context.

### 4.4 Live patch
```text
build.cjs prepareUpdate :184-186 stop-list
  -> runtime block replace :197/:211
  -> bootstrap __kvpvSafeInit :85/102
  -> 72-desktop-control.receive :181-209 -> tick :240-389
```
**CONFIRMED**; chi tiết mục 2.

---

## 5. Điểm xung đột đã biết

| Điểm | Cặp | Class |
|---|---|---|
| Candidate tồn tại tới TTL, 14 sender không withdraw | dispatcher ↔ mọi claim caller | CONFIRMED code / LIKELY runtime |
| Watchdog clear owner <80 rồi forceClaim 80 | `09-modes:679-695` ↔ PVP/basic owners | CONFIRMED mechanism |
| Movement lane nhả sớm | `08:3811/3915/3935` ↔ `84/71/09-combat` | CONFIRMED source / LIKELY runtime |
| TH300 flag stale | `08:3703/3705` ↔ `71:231`, `84:80` | CONFIRMED source |
| Radar key latch | `31-map-radar:278/316/299` ↔ route executor | CONFIRMED |
| Timer/profile trùng | patch bootstrap ↔ `43:323/128` | CONFIRMED source / UNKNOWN runtime |
| Focus hook trùng | `16:50`, `17:59`, `25:134` ↔ `00-far-scope:347` | P3-13: identity dedupe trước push; runtime vẫn UNKNOWN |
| `ST.busy` kẹt | `04-engine:32992/33012/33034` ↔ caller `:33108` | CONFIRMED structural |

---

## 6. Kiến trúc bị loại

- Không tạo `KVPV_TH300_SCAN` global mới; nó là mode string `BOSS_TH300_SCAN` + operation `TH300.start('SCAN')` + flag mates. **REJECTED** — `KVPV_ARCHITECTURE_AUDIT.md:18-28`.
- Không gộp validator host/browser; không gộp skill observer/pacing/sender; không gộp boss/team/daily/event modules. **CONFIRMED** — `KVPV_ARCHITECTURE_AUDIT.md:49-62`.
- Không dùng `src/` làm nguồn; không merge module stub chỉ vì nhỏ. **CONFIRMED** — `AGENTS.md:29-36`, `CODEBASE_AUDIT.md:43`.
