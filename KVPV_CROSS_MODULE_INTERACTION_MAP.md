# KVPV — CROSS-MODULE INTERACTION MAP (READ-ONLY)

> Không sửa source. Mọi dòng được đối chiếu với `esm/modules/*.mjs` hiện tại. Đường dẫn viết tắt `NN:` = `esm/modules/NN-*.mjs`.
>
> Ký hiệu: **C** = CONFIRMED source path, **L** = LIKELY, **P** = POSSIBLE, **R** = REJECTED.

---

## 1. Bản đồ nhanh

```text
                    ┌──────────────────────┐
                    │  build.cjs 179-217  │  live patch / stop-list
                    └──────────┬───────────┘
                               │ re-init chỉ bootstrap (43)
              ┌────────────────┼─────────────────┐
              ▼                ▼                 ▼
      43-context-brain   11/17/31/00      02-scene dispatcher
      timer cũ + mới     instance cũ      lanes / lease / stage
              │                │                 │
              ▼                ▼                 ▼
       profile/stage     target/flag       claim/force/withdraw
              └────────┬───────┴────────┬──────────┘
                       ▼                ▼
              09-modes watchdog   09-combat-engine
              (reselect/lane)     (target + cast)
                       │                │
                       └───────┬────────┘
                               ▼
              08-range-evidence / 84 / 71 / 50 → native combat & mover
```

---

## 2. Cặp module ↔ tài nguyên dùng chung

| Cặp / tài nguyên | Caller → Callee (file:line) | Xung đột | Class |
|---|---|---|---|
| 09-modes ↔ native `selectTar` | `09-modes.mjs:554` định nghĩa `reacquireFarTarget`, ghi tại `:582`; caller `:296` (`floor_changed`), `:297` (`tower`), `:362` (`wave_changed`), `:363` (`tian_quan`), `:703` (`watchdog_*`) → `W._Ba._rJ._O$.ins.selectTar(1,-1)` | Nhiều module cùng chọn target; gate 1000ms tại `:566`, key `lastFarForcedKey` `:571` | C (multi-caller), L (sai target) |
| 09-modes TRU_TIEN reselect | `09-modes.mjs:283` → `selectTar(1,-1)`; gate `lastTruAcquire:281` | Cùng actor với far-target gate | C |
| 09-combat-engine ↔ target | `09-combat-engine.mjs:283-284` reselect; `:273` `combat.setTarget(boss)` **không restore**; recheck `:309/314/341` | Shared write native, không release semantics | C (write), P (stale damage) |
| Các caller `selectTar` khác | `12-basic-outside.mjs:773-774/802/831/846-848`; `03-daily-core.mjs:1383`; `04-engine.mjs:7825`; `15:140/162`, `16:173/187/199`, `20:313`, `51:73`, `61:97`, `64:101` | Không có target owner tập trung | C |
| Latch generation target | `09-modes.mjs:294-295/314/360-361/368/700-702`; `08-range-evidence.mjs:880/2850/3276/3291/3834/3887` | Key khác nhau: `(id,occ,scene)` vs `(kind,current,floor,occ,id,counter)` → cùng target nhưng generation khác nhau | C (divergence), L (retry nhầm) |
| Watchdog re-entry | `09-modes.mjs:703` `selectTar` → `:706` đọc lại `combat.target` → `:715/751` gọi `08.recoverFarRing` | Re-entry đồng bộ trên cùng tick | C |
| Movement lane | `09-combat-engine.mjs:261` prio 60; `84-basic310:125` prio 50; `71:222` prio 60; `08:3785/3909/3925` `forceClaim` prio 90 → `02-scene.mjs:104-130` | Nhiều claimant cùng lane | C |
| Movement early release | `08:3797` `r.m.moveTo(x,y)` → `08:3811` `withdraw`; `08:3914→3915`, `08:3932→3935`; native `CENTRE_TAP_IN_MS=1800/OUT_MS=2200` tại `:3824` | Lane rảnh trong khi native move còn chạy; `84/71/09-combat` có thể claim lại | C source, L runtime |
| Movement bypass | `23-beast-island.mjs:887` claim **player** prio 85 → `:895` `moveTo`; `85-le-hoi-khu-thu-boss.mjs:78`; `86-dinh-cao-basic-combo.mjs:214/223` | Không đi movement lane, dùng local `restoreMove()` | C source, P conflict |
| Hook `mover.moveTo` | `09-modes.mjs:247` owner `KVPV_MODES` (`guardEntryMove:158`); `09-range-keeper310.mjs:147` owner `KVPV_RANGE_KEEP310` (`guardApproach:103`) | Hai wrapper trên cùng native mover; restore theo identity (`:154`, `:98-99`) | C (stack), P (stale wrapper) |
| Local boost sau mất lane | `09-combat-engine.mjs:80/186-200` (`MOVE`, restored `finally:377`); `71:70/176-185`; `09-range-keeper310.mjs:55/94` (`ownPath`, `ownMovePending`); `08:3796-3797` (`ST.ownMove`) | Flag local không re-check dispatcher sau khi mất lane | P |
| `KVPV_TH300_RUNNING` | Writer `08:3703 true` / `:3972 false`; reader `71:231`, `84:80`; `09-combat-engine:264` đọc `TH300.status().running` thay vì flag; `09-modes:643-651/726/729/751` đọc status/gọi start | Hai nguồn "owner còn sống"; flag có thể đúng `true` sau throw `08:3705` | C (divergence + stale source) |
| `PLAYER_ASK_*` pacer | Writer `08:1638/2182/2206/2739`, `09-combat:364/367`, `09-modes:676`, `71:246`, `78:220`; reader `08:1636-1637/2100/2111/2181/2734`, `09:347/363`, `71:245`, `78:219` | 5 writer nhưng là pacer 50ms có chủ đích; `guardedNative` lồng nhau qua `playerAskDepth` `08:1633` | C multi-writer, R (nguyên nhân damage sai) |
| Skill package | `09-modes.mjs:624`, `08:3777` → `50-companion-combat.mjs:1152-1178 applyToScope()` | Hai nơi áp cùng profile vào scope | C (shared profile write) |
| Native 1039 cast event | `08:1274` `a.on(1039,…)`; `50-companion-combat.mjs:848` `role.on(1039,S,onPlayerCast)` → `:588-604` → `followBurst:815` → `follow:636` → `combat:783`; `00-skill-async-observer.mjs:385` subscriber thứ 3 | 3 subscriber, guard nội module `50:590/601`, không guard liên module | C (stack), P (double cast) |
| Native 1012 damage | `71:110` `target.on(1012,…)`; `00-skill-async-observer.mjs:515` cùng event | Callback channel dùng chung | C |
| Dispatcher watchdog | `09-modes.mjs:680-694`: `status()` → `withdraw(row.sender,'player')` `:692` → `forceClaim('08-range-evidence',80,'player')` `:694`; gọi `02-scene.mjs:132-141` → `:89-92` → `:119-130` | Clear owner <80 rồi chiếm; guard `ownerRow.priority>=80` `:687-688` | C, L (starvation) |
| Core stop ↔ TH300 stop | `08:3977` HITRUN1.stop; `08:867-869` + `09-modes:147/932-955` latch `thStopping` | Đệ quy stop đã được latch | R (race) |
| `syncMap` fan-out | `09-modes.mjs:413-525`, export `:526`, timer `:535`; caller `17:105`, `25-rune-boss:110`, `42-world-eye:170`; `syncMap` → `stopOwners:429/447/460/483` → `start:494/518` → `syncTowerBoss/syncTianQuanBoss/watchdog:523` | Một map change kích hoạt stop/start nhiều owner | C, L (context chưa rollback) |
| Radar router ↔ radar/timer | `31-map-task-radar.mjs:50` `old._handoff()` + `old.stop()`; router `_handoff:327`, `routerStart:323`, `routerStop:324`; `start():125-130`, `stop():119-122` | Router KHÔNG giữ timer; radar cũ đã bị dừng bởi `old.stop()` | R (orphan radar) |
| Four scans handoff | `31-four-async-scans.mjs:257-261` `_handoff` chứa `pending`; `stop():244-245` generation++ nhưng không clear pending; `31-map-radar:275-276` gọi `refreshOpportunities()` | Pending từ generation cũ được expose sang generation mới | C, L (chờ confirm cũ) |

---

## 3. Shared state — ai tạo / đọc / ghi

| State | Tạo/owner | Writer | Reader | Reset | Stale write? |
|---|---|---|---|---|---|
| `lanes` trong dispatcher | `02-scene.mjs:81`, dispatcher | `claim:104-113`, `forceClaim:119-130`, `withdraw:132-141`, `reset:159` | mọi caller qua `status:143-157` | `refreshContext:89-92` (đổi key), `core.stop():514` | Có: boolean admit không bị thu hồi; candidate sống tới TTL |
| `state.lease` / `stageOwnership` | `02-scene.mjs:233/252-253` | `acquire/renew/release :475/483/487`, stage `:179-201` | `71:222/237`, `09-combat:491-500` | `core.stop():514`, TTL 4s/15s (`:341/:205`) | L (TTL-only) |
| `KVPV_TH300_RUNNING` | de-facto `08` | `08:3703/3972` (1 writer) | `71:231`, `84:80` | `TH300.stop()`; `09-modes.stopOwners:822-824` | Có, nếu `start()` throw tại `:3705` |
| `W.KVPV_MODE` / `S.mode` | `09-modes.mjs:113/1119` | chỉ `09-modes:390/429/447/460/943/1039/1081/1097` | `71:230`, `84:81-82`, `17:152`, `31:239/257`, `72:225`, `90:303`, `42:170` | `syncMap:460`, `stop:943` | Không chứng minh được (single writer) |
| `R.key` (radar) | `31-map-task-radar.mjs:159` từ handoff | `:316` (duy nhất, unconditional) | `:282`, `:299-300`, `:327` | Đổi map hoặc `force:true` | Có: `no_verified_executor` vẫn latch |
| `lane.busy` / `lane.pending` | `31-four-async-scans.mjs:88-89` | busy `:149/193`; pending `:186/173` | busy `:146`; pending `:169-175`, `:258-261` | busy `finally:193`; pending chỉ khi `confirmed===true :173` | Có (pending), tự hồi (busy) |
| `chain.pending` | `00-skill-async-observer.mjs:66` | `chainArm:325-328`, `resetChain:350`, `08:2220` (COMMIT) | `:290/303/315/331/411` | `resetChain`, 500ms timeout `:310`, disable `:347` | Không: token + timeout chặn stale |
| `ST.busy` (04-engine) | `04-engine.mjs:32292` | `:32992/33034` | `:32990/33076/33188/33246` | `finally:33034`; `stop:33200` KHÔNG clear | Có, vĩnh viễn nếu throw trước `try` |
| `__KVPV_TQ_FOCUS_ON_HOOKS` | lazy array `16:49`, `17:51`, `25:133` | push `16:50`, `17:59`, `25:134`; splice `17:65` | `00-far-scope:347-348`, `17:63` | Chỉ `17.stopFocusHook:61-66` theo identity | Có, nếu init lặp (16/25 không dedupe) |
| `S.sweep` | `09-combat-engine.mjs:101` | mutate qua `W.KVPV_MAP_SKILL_SWEEP(_COMMIT)` `:338-340` ← `08:2212-2221` | `:338/340` | Không reset rõ trong `stop:384-386` | P (stale cursor/streak) |
| `native combat.target` | game component | `09-combat:273 setTarget(boss)` | `09:270/309/314/341`, `07:353/359`, `08` nhiều chỗ, `04-engine:34175` | Không có release KVPV | P (trong cùng synchronous cast) |

---

## 4. Điểm xung đột có thể giải thích triệu chứng đồng thời

1. **Một lần live patch + một lần đổi map**: 43 timer cũ/new ghi profile; 11/17/31/00 giữ instance cũ; `syncMap` stop/start owner; dispatcher `refreshContext` clear lane; `KVPV_TH300_RUNNING` không đổi. Kết quả: module A thấy "đang có owner", module B thấy "lane trống", module C vẫn chạy timer generation cũ. **L (source path đầy đủ), runtime CHƯA XÁC ĐỊNH**.
2. **Claim-only sender + watchdog**: candidate prio 100 sống 1.2s → `combat_dispatch_wait` → `09-modes:692` clear owner thấp → `:694` forceClaim. Cùng lúc `08:3785` forceClaim movement. Hai lane bị thao tác trong cùng tick. **C mechanism, L runtime**.
3. **Move recovery + basic caster**: `08:3797` moveTo rồi `:3811` nhả movement lane; `84:125` hoặc `71:222` claim lại sau 250-500ms trong khi native move 1800-2200ms. **C source, L runtime**.
4. **Radar latch**: `31:278` no executor nhưng `:316` latch key → `already_entered`; đồng thời four-scans `pending` từ generation cũ chờ confirm. **C**.
5. **Không phải xung đột**: `PLAYER_ASK_*` (pacer chủ đích), `KVPV_MODE` (single writer), `09-combat-engine.tick()` (không có await), radar/observer orphan loop (đã có `old.stop()`).

---

## 5. Ghi chú phương pháp

- Không dùng bundle `KVPV_V1_FULL.js` làm nguồn kết luận; bundle chỉ được sinh ra từ ESM.
- Không dùng `src/` làm nguồn; đây là snapshot legacy.
- Mọi "cùng điều khiển một actor" ở trên là **cùng actor logic theo `__KVPV_OWN_ACTOR_ID`**, không phải dữ liệu actor thật từ game.
- Không có test nào phát lệnh gameplay; chi tiết xem `KVPV_REPRODUCTION_TEST_RESULTS.md`.
