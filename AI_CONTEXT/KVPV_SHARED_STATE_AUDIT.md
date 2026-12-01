# KVPV — Shared State Ownership Audit

> Chế độ: **READ-ONLY**. Không source file nào bị sửa. Không có runtime trace từ game-frame nên stale-state có thể xảy ra về mặt source được tách bạch khỏi stale-state đã reproduce.

---

## 1. Phân loại

- `CONFIRMED`: cấu trúc source chứng minh multi-writer/không ownership/đường stale tồn tại.
- `LIKELY`: source cho phép và có cơ chế reset không đầy đủ, nhưng chưa reproduce.
- `POSSIBLE`: điều kiện biên cần external trigger.
- `NOT REPRODUCED`: guard/immutability rõ ràng; không có evidence vi phạm.

---

## 2. Global mutable state chính

| State | Declaration / owner | Reads | Writes / mutation | Reset | Lifetime | Verdict |
|---|---|---|---|---|---|---|
| `W.__KVPV_OWN_ACTOR_ID` | `runtime-v1.js:119-120`, `Object.defineProperty(writable:false,configurable:false)`; mirror trong `build.cjs:195` | ~90 module, ví dụ `00-account-policy.mjs:58`, `02-scene.mjs:279`, `09-modes.mjs:111/773` | Không ai write sau boot | Không cần | Page/session | `NOT REPRODUCED` stale |
| `W.KVPV_MODE` + `S.mode` | `09-modes.mjs:111`, API đóng băng `:1113-1115`; sole writer `09-modes` | `71:230`, `84:81-82`, `17:152`, `31-map-radar:239/257`, `72:225`, `90:303`, `42:170` | `syncMap()` `:429/447/460`, `start()` `:1039/1081/1097`, `stop()` `:943` | `syncMap()` `:460` on map/scope/floor; `stop()` | Page | `NOT REPRODUCED` stale nếu `syncMap()` chạy |
| `W.KVPV_TH300_RUNNING` | Không declaration; de-facto owner `08-range-evidence` (`initialize :4236-4239`) | `71-kiem-khieu-basic.mjs:231`, `84-basic310-universal.mjs:80` | `08:3703=true`, `08:3972=false` | Chỉ `stop()`; **không reset trên map change** | Page | `CONFIRMED` stale on failed start; `LIKELY` stale across context |
| `W.KVPV_PLAYER_ASK_AT`, `W.KVPV_PLAYER_ASK_OPEN` | Plain window props, **không owner** | `08:1636-1637/2100/2111/2181/2734`, `09-combat-engine:347/363`, `71:245`, `78:219` | `08:1638/2182/2206(restore)/2739`, `09-combat-engine:364/367`, `09-modes:676`, `71:246`, `78:220` | `09-modes:676` external reset; `08` restore trong `finally` | Page | `CONFIRMED` multi-writer không contract |
| `W.KVPV.core.scene` lease/lanes/stage | `02-scene.mjs:227` `W.KVPV`; state `:233`; dispatcher `:237`; stage ownership `:252-253` | `71:222/237`, `84:83`, `47-boss-team:212/272`, mọi claim caller | Chỉ `02-scene` + API wrappers `:454-463` | dispatcher `reset()` `:159`, `state.lease=null` `:514` | Page | Lanes context-bound `NOT REPRODUCED`; lease/stage TTL-only `LIKELY` stale |
| `native combat.target` | Game component; KVPV không declare owner | `07-tuyet-hoc:353/359`, `08:1541/2287/2325/2647/2843/2913/2978/3129`, `09-combat-engine:270/309/314/341`, `04-engine:34175` | `09-combat-engine:273 combat.setTarget(boss)` | Không có release semantics do KVPV | Game session | `CONFIRMED` shared write; `POSSIBLE` stale damage |
| `W.__KVPV_TQ_FOCUS_ON_HOOKS` | Global array; không owner duy nhất | `17-linh-lung-th:51/62`, `00-far-scope:347`, `16-phu-van-th:49`, `25-rune-boss:133` | 4 module push/remove | `17` remove bằng `indexOf(focusHook)` `:61-66` | Page | `LIKELY` duplicate/stale hook sau re-init |
| `W.KVPV_MAP_TASK_ROUTER.R.key` | `31-map-task-radar.mjs:157-164` từ handoff | `:299-300`, `routerStatus() :282` | `:316` unconditional | Map change tạo key khác; không reset khi no-executor | Page | `CONFIRMED` stale latch sau `no_verified_executor` |
| `lane.pending` (`KVPV_FOUR_SCANS`) | `31-four-async-scans.mjs:87-91` từ handoff | `:169-175`, `_handoff :258-261` | `:186` latch trước execute; `:173` clear khi confirm true | Không clear trên error/`stop()` | Page/generation | `CONFIRMED` thiếu failure/cancel cleanup |
| `chain.pending` | `00-skill-async-observer.mjs:66` | `:290/303/315/331/411` | `chainArm :325-328`, `resetChain :350` | `resetChain()` global | Page | `CONFIRMED` multi-owner reset (xem F-07 diagnostic plan) |

`esm/api.mjs:4-264` chỉ expose getter, không giữ state. `live/runtime-bundles.cjs:10` `bundleCache` là Node-process state, bounded 32 entries (`:148`), không phải page state. `runtime-v1.js:32-56` `errors/intervals/timeouts` do frozen V1 API sở hữu.

---

## 3. Transition analysis theo nhóm

### 3.1 Boss target

- `09-combat-engine.mjs:271-273` có thể gọi `combat.setTarget(boss)` trong EXPEDITION; không restore target cũ.
- `08-range-evidence` bind target bằng `(targetKey, scene, occ)` tại `:1541`, `:2287`, `:3129`, nên damage cũ khó áp nhầm.
- `09-combat-engine:314/341` re-check `combat.target!==target` ngay trước cast.
- Verdict: stale target damage là `POSSIBLE` trong cùng synchronous cast window; `NOT REPRODUCED` across ticks.

### 3.2 Current map / scene

- Dispatcher context key `02-scene.mjs:239-249` gồm actor, `currentID`, `intoSce[0]` (2 lần), `curScene`, scope `kind/current/floor`.
- `refreshContext()` `:89-92` clear **mọi lane** khi key đổi.
- Ngược lại `state.lease` `:233` chỉ check TTL `:341` `opts.leaseMs=4000` `:231`, không check context. `stageOwnership` TTL 15s `:168/:205`.
- Verdict: lane stale `NOT REPRODUCED`; lease/stage stale `LIKELY`.

### 3.3 Combat mode

- `KVPV_MODE` có một writer và reset trên `syncMap()` → `NOT REPRODUCED` stale.
- `KVPV_TH300_RUNNING` không reset cùng `KVPV_MODE`; `71/84` đọc flag thay vì mode → hai nguồn có thể mâu thuẫn. `CONFIRMED` divergence source.

### 3.4 Player / Companion / Movement state

- Player lane: priority 30/60/70/80/100 tùy sender; không có owner token cho caller giữ.
- Companion lane: `50-companion-combat:651` priority 10; `76-trutien-pvp:138` priority 100 support.
- Movement lane: `09-combat-engine:261` prio 60, `84:125` prio 50, `08` recovery prio 90.
- Movement boost/speed được giữ trong local flags (`S.movement`, `movementOwner`, `ownPath`) không re-check dispatcher sau khi mất lane → `POSSIBLE` boost tồn tại sau ownership loss.

### 3.5 Skill execution state

- `09-combat-engine.mjs` `S` là module-private `:101`, nhưng `S.sweep` bị mutate bởi external globals `W.KVPV_MAP_SKILL_SWEEP(_COMMIT)` tại `:338-340`.
- `stop()` `:384-386` không clear `busy/sweep/casts/lastTargetType/MOVE.obj`.
- `08-range-evidence` `ST` `:870-881` clear target/casts trong `unlisten()` `:2843`, position trong `start()` `:3709`, nhưng `ST.c/ST.s/lastBossKey/lastBossPos/mixed.*` không clear trong `stop()` `:3972`.
- Verdict: stale sweep/boss evidence after stop/context = `POSSIBLE` (`LIKELY` nếu không có `unlisten`).

### 3.6 Dispatcher context

- Lanes được clear trên context change; nhưng caller nhận `true` rồi mới gửi command, không có re-validation (xem `KVPV_DISPATCHER_TRACE.md`).
- `withdraw/status` không bị `actorValid()/opts.enabled` gate (`02-scene:461-462`), còn `claim/forceClaim` thì có (`:456/459`).
- Verdict: context key consistency `CONFIRMED`; stale admitted command `POSSIBLE/NOT REPRODUCED`.

---

## 4. Ownerless multi-writer flags — xếp hạng

1. `KVPV_PLAYER_ASK_AT/OPEN` — 5 writers, không contract, có nested reservation giữa `08` và `09`.
2. `KVPV_TH300_RUNNING` — 1 writer, 2 external readers, không reset cùng mode/map.
3. `__KVPV_TQ_FOCUS_ON_HOOKS` — 4 writers, remove by identity only.
4. `S.sweep` — private object bị global function mutate.
5. `native combat.target` — `setTarget` không release.

---

## 5. Kết luận

Shared-state corruption không phải do một biến duy nhất. Mẫu chung là **publish-before-validate**, **latch-without-cancel** và **context invalidation không rollback in-flight state**. Đây là ứng viên gốc chung giải thích nhiều failure đồng thời, nhưng cần trace runtime có sequence number để xác nhận thứ tự (xem `KVPV_DIAGNOSTIC_PLAN.md`).
