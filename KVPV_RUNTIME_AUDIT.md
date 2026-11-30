# KVPV — Runtime Audit

> Trạng thái: **READ-ONLY AUDIT**. Không source file nào bị sửa. Chưa triển khai thay đổi.

## 1. Phạm vi

Audit lifecycle automation, dispatcher ownership, scheduler/event cleanup và CPU/memory risk dựa trên `esm/modules/*.mjs`. Số liệu benchmark được trích từ `OPTIMIZATION_REPORT.md` (proxy Node, không phải in-game profiling) và được ghi rõ là như vậy. Không tuyên bố đo được FPS/CPU thật.

---

## 2. Automation lifecycle

| Khía cạnh | Implement | Nhận xét |
|---|---|---|
| Boss detection | Scope/eligibility `00-far-scope.mjs:81-165`; scan `KVPV_TH300.start('SCAN')` `08-range-evidence.mjs:3700`; watchdog `09-modes.mjs:675-755` | Detection và execution tách nhau có chủ đích. Không dùng dispatcher để detect. |
| Target selection | `09-combat-engine.mjs:270-288` đọc `combat.target`, kiểm tra `stale`, `selectTar(1,-1)` khi cần; `08-range-evidence.mjs:3762-3770,3834-3895` center-probe | `reacquireFarTarget()` đã có key `(id,occ)` để tránh steal. Không đổi thứ tự. |
| Combat state transitions | `09-combat-engine.mjs:236-381` — tick serialize, ask-gap `:337,347,363`, `KVPV_MAP_SKILL_SWEEP` `:338-343`, transform `:334-374` | Một sender duy nhất cho player lane. Giữ nguyên. |
| Skill execution lifecycle | observer `00-skill-async-observer.mjs:123,159,185,353-374,407,416`; pacing `00-skill-pacing.mjs`; catalog `SKILL_CATALOG_API` | Observe/pace/send là 3 trách nhiệm riêng; cancel path độc lập dispatcher. |
| Player ownership | `09-combat-engine` claim `:294` prio 70; nhiều module prio 30-100 (xem bảng caller) | Hầu hết không `withdraw`, dùng TTL 1200ms. |
| Companion ownership | `50-companion-combat.mjs:651` prio 10; `76-trutien-pvp.mjs:138` prio 100 | Lane riêng, không tranh player. |
| Movement ownership | `09-combat-engine.mjs:261` prio 60 claim; `08-range-evidence.mjs:3785,3909,3925` prio 90 `forceClaim` + withdraw `:3811,3915,3935`; `84-basic310-universal.mjs:125` prio 50 | **Contention** giữa persistent claim và forceClaim/withdraw lặp. Xem F4. |
| Cooldown synchronization | Native `combat.isCooldown()` `09-combat-engine.mjs:307,332,346`; `50-companion-combat.mjs:649`; token chung `W.KVPV_PLAYER_ASK_AT` ghi ở `09-combat-engine.mjs:364` và `08-range-evidence.mjs:2739`; floor `00-skill-pacing.mjs:57` | Token chung là global state, nhưng là contract đã xác minh. Không đổi. |
| Target invalidation | stale check + `(id,occ)` generation key; watchdog `09-modes.mjs:689-715` | Đã có chống stale latch. Giữ. |
| Map transitions | Dispatcher `refreshContext()` clears 3 lane khi context key đổi (`02-scene.mjs:89-92`); `KVPV_MODE.watchMap()` 250ms (`:531-537`) | Reset của **lazy**, không event-driven. Xem F1. |
| Reconnection | `09-modes.mjs:762-770` đổi `initialActor` từ settled OFF; `02-scene.mjs:229` dùng `const initialActor` | **Không cùng actor source.** Xem F1. |
| Combat cancellation | `00-skill-async-observer.mjs:309,407,416` (`cast_threw`/`cast_canceled`/`cancelCast`) | Không đi qua dispatcher; đúng thiết kế. |
| Recovery after runtime errors | `09-combat-engine.mjs:375-379` catch/finally restore movement + reschedule; `09-modes.mjs:679-688` clear `combat_dispatch_wait`; `18-supervisors.mjs:160,202-220` 3 failures → 120s cooldown | Có recovery, nhưng watchdog có thể hijack lane. Xem F2. |

---

## 3. Combat dispatcher deep dive

### 3.1 Cơ chế

`createCombatDispatcher({now, context, settleMs=250, ttlMs=1200})` tại `02-scene.mjs:74-162`:

- `lanes: Map<channel,{candidates:Map,owner,ownerSince}>` `:81,85-100`; channels `player|companion|movement` `:107`.
- `contextKey` từ actorId, `currentID`, `intoSce[0]`, `curScene`, scope kind/current/floor `:239-250`. Đổi key → `refreshContext()` xóa cả 3 lane `:89-92`.
- `claim(sender,priority,channel)` `:104-113`: prune TTL, select winner theo `priority desc → firstSeen asc → sender name asc` `:94-102`, chỉ trả `true` nếu winner là sender **và** `at-ownerSince >= settleMs`.
- `forceClaim` `:119-130`: cùng select nhưng đặt `ownerSince = at - settleMs`, bypass settle window.
- `withdraw(sender,channel)` `:132-141`: xóa 1 candidate rồi select lại; lane absent → no-op.
- `reset()` không public; chỉ `core.stop()` gọi `:509`.

### 3.2 Mọi caller

| Lane | Caller | Priority | Ghi chú |
|---|---|---:|---|
| player | `08-range-evidence.mjs:2631,2659,2690,2736` | 80 | TH300 evidence |
| player | `09-combat-engine.mjs:294` | 70 | Serialized sender |
| player | `12-basic-outside.mjs:860` | 30 | |
| player | `23-beast-island.mjs:887` | 85 | |
| player | `71-kiem-khieu-basic.mjs:237` | 100 | |
| player | `76/77/78/80/81-*` | 100 | PVP |
| player | `84-basic310-universal.mjs:108` | 60 | |
| player | `85-le-hoi-khu-thu-boss.mjs:78` | 85 | |
| player | `86-dinh-cao-basic-combo.mjs:214,223` | 90 | |
| player (forceClaim) | `09-modes.mjs:687` | 80 | Watchdog, chỉ 08 được giữ |
| companion | `50-companion-combat.mjs:651` | 10 | |
| companion | `76-trutien-pvp.mjs:138` | 100 | |
| movement | `09-combat-engine.mjs:261` | 60 | persistent, không withdraw |
| movement | `71-kiem-khieu-basic.mjs:222` | 60 | |
| movement | `84-basic310-universal.mjs:125` | 50 | |
| movement (forceClaim) | `08-range-evidence.mjs:3785,3909,3925` | 90 | rồi withdraw ngay |
| withdraw | `08-range-evidence.mjs:3811,3915,3935` | — | movement |
| withdraw | `81-tranh-ba-tu-phuong-pvp.mjs:147` | — | player, yield |
| withdraw | `09-modes.mjs:685` | — | bulk player clear |
| withdraw | `09-range-keeper310.mjs:93` | — | **không có claim tương ứng** |

### 3.3 Phát hiện có bằng chứng

| ID | Mức | Vấn đề | Bằng chứng |
|---|---|---|---|
| F1 | **Cao** | Relogin actor divergence: `09-modes` đổi `initialActor` qua `refreshActor()`, nhưng `02-scene.mjs:229` giữ `const initialActor`. `actorValid()` `:272-282` so với actor cũ → dispatcher `claim/forceClaim` trả false vĩnh viễn sau relogin, dù lane vẫn được clear theo context key. Mọi module rơi vào `combat_dispatch_wait`. | `09-modes.mjs:417,762-770,940`; `02-scene.mjs:229,272-282,451,454` |
| F2 | **Cao** | Watchdog hijack: `09-modes.mjs:683-687` withdraw **mọi** player candidate trừ `08-range-evidence`, rồi forceClaim 08 ở prio 80. Điều này tước owner prio 100 của PVP 76/77/78/80/81 ít nhất một tick; sender bị loại trừ không bị withdraw nhưng vẫn bị override bởi forceClaim. | `09-modes.mjs:679-688`; caller table trên |
| F3 | Trung | TTL-only release: hầu hết player/companion claimer không `withdraw`, owner string vẫn tồn tại trong `status()` cho tới lần `select()` tiếp theo. Không phải leak, nhưng làm `status()` có thể lưu owner đã hết hạn. | `02-scene.mjs:94-102,132-141` |
| F4 | Trung | Movement contention: `09-combat-engine` claim 60 persistent vs `08-range-evidence` forceClaim 90 rồi withdraw ngay → speed boost bị force restore lặp. `09-range-keeper310.mjs:93` withdraw lane chưa từng claim. | `09-combat-engine.mjs:261,263,377-378`; `08-range-evidence.mjs:3785,3811,3909,3915,3925,3909`; `09-range-keeper310.mjs:93` |
| F5 | Trung | Settle dead-zone: owner mới có priority cao hơn vẫn phải đợi 250ms trước khi `claim()` trả true; chỉ `forceClaim` bypass được. Đây là semantics hiện tại, **không được đổi mà không verify**. | `02-scene.mjs:100,112,128` |
| F6 | Thấp | Boss-log/session overlap: `00-boss-session`, `00-boss-recovery`, `18-supervisors` cùng quan sát phase/RETREAT nhưng read-only, không tranh ownership. Giữ nguyên. | Header các module; `18-supervisors.mjs:160,202-220` |

---

## 4. Scheduler / event cleanup

### 4.1 Inventory thô

| Primitive | Số token | File | Ghi chú |
|---|---:|---:|---|
| `setInterval` | 251 | 93 | Đa số là guard `typeof owner?.setInterval==='function'`; registration thật đi qua alias `set.call`, `SHARED_SCHEDULER.every`, `KVPV_V1.timers`. |
| `clearInterval` | 252 | — | Tương tự, nhiều alias. |
| `setTimeout` | 56 | 13 | 14 direct call sites. |
| `clearTimeout` | 31 | — | |
| `addEventListener` | 14 | 6 | 11 direct call sites. |
| `removeEventListener` | 10 | — | |
| `requestAnimationFrame` | 0 | 0 | Không dùng. |
| `MutationObserver` | 0 | 0 | Không dùng. |
| `WebSocket` | 0 | 0 | Không dùng. |
| `BroadcastChannel` | 1 | 1 | `46-team-coordinator.mjs:553`, đóng ở `stop()` `:531`. |
| `Promise.allSettled` | 1 | 1 | `04-engine.mjs:32172`, có `groupAbort.abort()` trước `:32166`. |

### 4.2 Cleanup mismatch có bằng chứng

| File | Vấn đề |
|---|---|
| `11-auto-tianquan.mjs:151-155` | `setInterval(...,1000)` fire-and-forget, không lưu handle, không clear. Tiếp tục poll `FAR_SCOPE.status()` sau khi feature tắt. |
| `17-linh-lung-th.mjs:134-143` | `setInterval(autoArm,1000)` fire-and-forget; push hook vào `W.__KVPV_TQ_FOCUS_ON_HOOKS` nhưng không remove. |
| `04-engine.mjs:6383-6389` | `visibilitychange` + `focus` listeners cài vĩnh viễn, không có `removeEventListener`. So sánh `18-supervisors.mjs:533-534,554,556` có pair remove — inconsistency thực sự, dù chỉ 2 listener. |
| `01-red-dot-module.mjs:1370,5556-5734` | 3 timer độc lập: scan 10s, stage 1s, watchdog 5s; có guard chống duplicate nhưng nhiều site schedule → stale drift có thể xảy ra. |
| `04-engine.mjs:26841,27135,28085` | `SHARED_SCHEDULER.every` tồn tại song song với `KVPV_V1.timers` ở phần lớn module khác. |
| `05-event-manager.mjs:828,1286,1785`, `03-daily-core.mjs:4847` | `setTimeout(0)` cho `URL.revokeObjectURL`, không track nhưng short-lived — **không đáng đổi**. |
| `60-quiz-auto.mjs:379`, `62-event-priority.mjs:166-172` | DOM listeners có guard/pair đúng. Không có duplicate DOM listener. |

---

## 5. CPU / memory

### 5.1 Có bằng chứng (proxy benchmark, không phải in-game)

- `09-combat-engine` scope-status: 12 calls/tick = `0.06137 ms/tick` → 5 calls/tick = `0.0254 ms/tick` (−58.6% **riêng thành phần scope-status**, không phải tổng CPU). Snapshot đã ở `:244`; `ring()` default vẫn re-probe ở `:82,328`.
- `08-range-evidence` unbounded maps: 8.000 entry ≈ 48,5 MB → `boundMap(64)` ≈ 5,7 MB trong mô phỏng 1.000 spawn × 8 skill.
- `08-range-evidence:1495-1507`: ~108 `getSkillVariety` calls/sweep ở floor 16ms ≈ 6.700 native calls/s/tab; đã có `varietyMemo`.
- `20-daily-trial.mjs:303` fire-and-forget `setTimeout(0)` đã được track thành `S.copyTimer` và clear ở `stop()`.

### 5.2 Chưa mitigate nhưng có evidence trong source

- `09-combat-engine.mjs:240-375` ở cadence 1-4ms (`pollInterval()` `:209-217`): đọc `combat.target`, `property.get('type'/'hp')`, `isValidRange()`, `isCooldown()` hai lần mỗi tick (`:276-308` vs `:347-361`); allocate `rowsBefore`, `knownBefore`, `known`, `enabledIds` và 4 array `.filter()` (`:300-304,347-350`). Final pre-cast revalidation phải giữ; phần đọc trước claim có thể xem xét **sau khi đo**.
- `71-kiem-khieu-basic.mjs:239-247,273`: tick 16ms (~62Hz), spread `[...sel._rtt,...sel._wet]`, `filter`, `rankAdaptive`.
- `09-boss-unified.mjs:67-75,95`: poll 250ms nhưng tick chỉ ghi reason string — wakeup giá trị thấp.
- `09-range-keeper310.mjs:213`: scope cached + liveScope/liveInside/liveMap — dual view là diagnostic contract, không đổi vội.

### 5.3 Trông chậm nhưng không đáng đổi

- `01-red-dot-module.mjs`: nhiều `getRole/filter/Set` nhưng chạy 10s (0.1Hz).
- `82-move-visual99.mjs` / `83-movement-observer.mjs`: timer 1000ms, tween rẻ.
- `00-boss-session.mjs` / `00-combat-metrics.mjs`: deep clone trong `status()`, bounded và tần suất thấp.
- Hot combat modules có **zero console call**; `04-engine.mjs` 462 console call nhưng phân bố trên 46k LOC lifecycle.
- Không có unbounded Promise fan-out; `while(valid())` + `{once:true}` abort listener + generation guard đã có.

---

## 6. Runtime risk register

| ID | Risk | Severity | Trạng thái |
|---|---|---|---|
| F1 | Dispatcher actor invalid sau relogin | Cao | Chưa sửa; cần authorization |
| F2 | Watchdog forceClaim tước priority-100 owner | Cao | Chưa sửa; cần authorization |
| F3 | Stale owner trong `status()` sau TTL | Trung | Chưa sửa; không ảnh hưởng gửi lệnh |
| F4 | Movement lane forceClaim/withdraw lặp | Trung | Chưa sửa; cần đo trước |
| F5 | Settle 250ms dead-zone | Trung | Giữ nguyên cho tới khi verify semantics |
| S1 | Timer 11/17 không cleanup | Trung | Chưa sửa; rollback dễ |
| S2 | Listener 04-engine không teardown | Trung | Chưa sửa; chỉ 2 listener |
| S3 | Scenario checker bỏ qua `expectDenied` | Trung | Xem plan; scope semantics, không scope code |

---

## 7. Verification capability trong audit này

- `npm run scenarios:check`: đã chạy read-only, `ok:true`, 32 module / 4 scenario. **Caveat quan trọng**: checker bỏ qua `expectDenied`/`holdOwner` (`tools/module-scenarios.cjs:52-73`); `autoHold` đều `false`; `02-scene.mjs:250-266` hardcode guard đã gỡ (`installed:false, allow:true, holds:[]`). Nó chứng minh generated-file freshness và global-name presence, **không** chứng minh scene arbitration.
- `npm run build`: không chạy trong audit vì ghi artifact. Khi được authorize, build chứng minh catalog/schema/syntax/Rust hash, không chứng minh runtime.
- Bounded VM smoke: `tools/runtime-console.cjs:14,247-256,320-335,372-391`, 30s, stub game globals. Chứng minh boot path, không chứng minh server acceptance/performance. Giới hạn đã biết: `_C is not defined` do stub.
- Không có test suite tự động; mọi thay đổi sau này cần build + static integrity + VM smoke + fixture được thiết kế riêng, và phải ghi rõ giới hạn.
