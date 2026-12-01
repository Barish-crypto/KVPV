# KVPV — Scheduler and Event Subscription Audit

> Chế độ: READ-ONLY. Không đổi timer, priority hay listener. Không có `requestAnimationFrame` trong `esm/modules/*.mjs`; chỉ `setInterval`, `setTimeout`, native `notify.on`, DOM listener và `04-engine` unified scheduler.

---

## 1. Timer infrastructure

| Owner | File/function | Trigger | Interval | In-flight behavior | Cancellation / cleanup | Verdict |
|---|---|---|---|---|---|---|
| `KVPV_V1.timers` | `runtime-v1.js:56-114` | Module opt-in | Theo caller | Không dedupe; `setTimeout` tự remove khi fire `:78-96` | `clearInterval/clearTimeout` `:70-76/98-104`; registry không reset trên live patch | `CONFIRMED` registry growth nếu orphan |
| `__KVPV29` unified scheduler | `04-engine.mjs:6071-6381` | `every()` từ engine + sub-controller | `safePeriod` 16…2147483647ms `:6094-6100` | Một native alarm, `waking` flag, tối đa 12 due callback/pump `:6162-6265/6231-6235`; callback sync | `cancel()` `:6305-6312`; actor change clear all slots `:6190-6204` | Cancellation `CONFIRMED sound`; async overlap `POSSIBLE` nếu callback async |
| `SHARED_SCHEDULER` HEALTH34 | `04-engine.mjs:26911-27279` | init/start | 3000ms | `S.timer` non-null guard `:27129` | `stop()` `:27147-27160` | `NOT REPRODUCED` duplicate |
| `05-event-manager` | `:735-766`, `:1252-1268`, `:1712-1731` | start/plugin | `pollMs` | `S.timer` guard | clear interval; hooks intentionally kept `:1266` | Callback sau stop `CONFIRMED`; duplicate subscription `NOT REPRODUCED` |
| `31-four-async-scans` | `:86`, `:144-193`, `:244-254` | `start() :262` | 1500/1700/1200/1900ms | `lane.busy` + `generation` check sau mỗi await | `stop()` clear 4 timer + generation++; **không clear busy/pending** | RC-02/RC-03 `CONFIRMED` |
| `31-map-task-radar` + router | `:119-130`, `:156-164`, `:323-330` | init/start | 1000ms | `S.busy`/`R.busy` guards | radar `stop()` clear timer; router handoff không stop old radar | Orphan radar `CONFIRMED` |
| `72-desktop-control` | `:240-389`, `:392/400` | init | 1000ms | `tick()` synchronous | `old.stop()` `:66`, `stop()` `:392`, clear timer | `NOT REPRODUCED` overlap |
| `11-auto-tianquan` | `:30-43`, `:98-115`, `:164` | init + start | 1000ms | `timer` guard | `stopTimer()`; **không `old.stop()`** | Orphan loop `CONFIRMED` |
| `17-linh-lung-th` | `:44-67`, `:89`, `:104`, `:158` | init + focus + start | 1000ms | `timer` guard | `stopTimer()`/`stopFocusHook()`; **không `old.stop()`** | Orphan loop + stale hook `CONFIRMED` |
| `20-daily-trial` | `:303`, `:568`, `:588` | copy hook + start | 0ms `setTimeout` + `pollMs` | 250ms throttle | `copyTimer` clear trong stop | `NOT REPRODUCED` leak |
| `01-red-dot-module` | `:5552-5565`, `:5707-5737` | init/watchdog | `redScanMs`, 1000ms stage, 5000ms watchdog | Watchdog re-arm missing/stalled timer | `old.stop()` `:1180`; `stop()` clear 3 timer + `notify.off` `:5713-5715` | Double init mitigated `NOT REPRODUCED` |
| `00-skill-async-observer` | `:274`, `:585`, `:623-626` | init auto-start | 100ms visual + `pollMs` scan | `S.timer` guard | `stop()` `:582`; **không `old.stop()`** | Orphan loop `CONFIRMED` |
| `43-context-brain` | `:115-131`, `:154-157` | init auto-start | 1000ms | `autoPve.enabled` guard | `stopAutoPve` `:139-151`; **không `old.stop()`** | Orphan loop `CONFIRMED` |
| `18-supervisors` | `:482`, `:526-568` | init auto-start | adaptive timeout self-reschedule | `state.running` | `old.stop :136`, listener removal `:532-534` | `NOT REPRODUCED` duplicate |
| `19-account-features` | `:534-542`, `:794`, `:3406-3416` | install guard | 10s monitor + per feature | per-feature guards | `install()` stops old; `detach()` off 5464 | `NOT REPRODUCED` duplicate |
| `09-combat-engine` | `:229-239` | adaptive | `pollInterval()` | `void tick()`; tick async keyword nhưng zero await; `S.busy` | `schedule()` clear-before-set; `stop()` `:384` | Overlap `NOT REPRODUCED` |
| `04-engine` HitRun auto | `:39353-39363`, `:39331-39347` | rearm/scan | `scanMs` | timer non-null guard | `stop(false)` branch `:39179` để controller chạy | Half-stop `CONFIRMED` |

Phần còn lại (~80 controller) theo pattern `old?.stop?.()/prev?.stop?.()` + `_handoff`, rồi `start()` với `timer===null` guard: `00-material-reserve:40-76`, `01-quest-priority:58/157`, `29-quest-goals:77`, `57-free-daily-bag:48-130`, `83-movement-observer:41`, `84-basic310:50/92/151`, v.v.

---

## 2. Live-patch lifecycle

`build.cjs:179-187` `prepareUpdate`:

- Chặn nếu không có `KVPV_V1`, actor dead/change/halted.
- Gọi `stop()` cho danh sách cố định: `KVPV_TH300`, `KVPV_MODE`, `KVPV_COMBAT_ENGINE`, `KVPV_BASIC310_UNIVERSAL`, một loạt PVP/daily/boss controller.
- **Không** stop: `KVPV_TQ_AUTO_CONTROL`, `KVPV_LINHLUNG_TH`, `KVPV_MAP_TASK_RADAR`, `KVPV_EVENTS13/24/25`, `KVPV_SKILL_ASYNC_OBSERVER`, `KVPV_CONTEXT_BRAIN`; cũng không clear `KVPV_V1.timers` registry.
- `build.cjs:193-217` thay runtime block → mọi initializer chạy lại.

`live/runtime-bundles.cjs:24-29` đưa `01-red-dot-module` vào cả bootstrap và selectableOrder; module tự `old.stop()` `:1180`.

---

## 3. Findings

### S-01 — Orphan loops sau live patch — `CONFIRMED`

Module không có `old.stop()` trong init nhưng tự arm timer:

- `11-auto-tianquan.mjs:164`
- `17-linh-lung-th.mjs:89/158`
- `31-map-task-radar.mjs:140/330` (chỉ router được handoff)
- `00-skill-async-observer.mjs:623-626`
- `43-context-brain.mjs:154-157`

Mỗi patch để lại closure cũ chạy với state cũ; `KVPV_V1.timers.intervals` (`runtime-v1.js:64/106-112`) tăng. Đây là **shared cause** mạnh cho "nhiều function abnormal cùng lúc".

### S-02 — Duplicate/stale event subscription — `CONFIRMED` callbacks-after-stop, `NOT REPRODUCED` duplicate

- `17-linh-lung-th.mjs:49-67/89` push focusHook mới mỗi init vào `__KVPV_TQ_FOCUS_ON_HOOKS`; hook cũ (stale `enabled/focusPaused/applyProfile`) vẫn nằm trong array.
- `05-event-manager.mjs:1070/1548` đăng ký `notify.on` và **không có `notify.off`**; comment `:1266` xác nhận hooks giữ đến unload. Guard version ở `:342/:876/:1340` tái dùng API cũ nên chưa chứng minh duplicate subscription; nhưng callback vẫn mutate ACK counters sau stop.
- `04-engine.mjs:6383-6389` `visibilitychange`/`focus` listener permanent; guard `KVPV_MAIN_SOLO.installed` `:6063-6069` ngăn duplicate (`NOT REPRODUCED`), nhưng listener sống suốt tab.

### S-03 — Duplicate action dispatch — `LIKELY`

Hai TQ/Linh Lung loops cùng đánh giá `autoVuotTick` (`11:72-75`) và `autoArm` (`17:158`), ghi native `m.auto` và apply profile. Không có generation chung giữa old/new instance → hai sender có thể thấy cùng ready state trước ACK.

### S-04 — Async overlap trong unified scheduler — `POSSIBLE`

`04-engine.mjs:6244` gọi `slot.callback(...)` synchronous, không await returned Promise. Hiện không có `.every` callback async trong `04-engine`, nên latent; nếu thêm async callback sẽ phá `waking` guarantee.

### S-05 — Missed re-arm — `LIKELY`

`84-basic310-universal.mjs:92` và `71-kiem-khieu-basic.mjs:210` dùng `if(S.timer===null||S.pollMs===ms)return;`; initial arming ở `:151`/`:273`. Timer bị cancel rồi mất có thể không được tạo lại bởi `scheduleTick`.

### S-06 — Async scan guard đã đúng một phần — `NOT REPRODUCED` duplicate scan

`31-four-async-scans.mjs:82/149/165/244-245` có `old.stop`, `busy`, generation. Tuy nhiên RC-02/RC-03 trong race report vẫn là defect riêng.

---

## 4. Per-scheduler checklist

- `owner`: nêu ở bảng mục 1.
- `trigger`: init/profile/start/watchdog/event.
- `interval`: 1s (desktop/TQ/LL/radar), adaptive (combat), 3s (health), 100ms (observer visual), 1.2–1.9s (four scans), 5s/10s watchdog/monitor.
- `in-flight`: `busy`/`generation`/`S.timer`/`waking` tùy module.
- `cancellation`: `clear*`, `generation++`, `AbortController`, `thStopping`.
- `cleanup`: đầy đủ ở module có `old.stop()`; không đầy đủ ở S-01.

---

## 5. Kết luận

Scheduler layer có hai vấn đề hệ thống: **reload cleanup bằng stop-list thủ công** và **một số module self-arm timer ở init mà không stop previous instance**. Đây là nguyên nhân gốc chung khả dĩ nhất cho CPU tăng, duplicate command và trạng thái không nhất quán sau nhiều lần patch. Không fix trong forensic phase.
