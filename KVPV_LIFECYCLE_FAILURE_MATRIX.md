# KVPV — LIFECYCLE FAILURE MATRIX (READ-ONLY)

> Không sửa source. `NN:` = `esm/modules/NN-*.mjs`. Mọi dòng đối chiếu source hiện tại.
>
> **CONFIRMED** = đường thực thi nguồn chứng minh được; **LIKELY** = cơ chế hợp lý, chưa reproduce; **POSSIBLE** = cần trigger ngoài; **REJECTED** = old claim không còn đúng.

---

## 1. Live patch: cái gì thực sự chạy lại

```text
build.cjs:179-187  prepareUpdate (stop-list tay)
build.cjs:197/201  full bundle: prepareUpdate + runtimeCode + moduleInitializers
build.cjs:211/215  patch console: cùng prepareUpdate + runtimeCode

live/runtime-bundles.cjs:24-25   bootstrap = initializedModules - selectable (+ red-dot)
live/runtime-bundles.cjs:85      chỉ bootstrap được __kvpvSafeInit(...) khi nạp runtime
live/runtime-bundles.cjs:87      initializeDefaultProfile → KVPV_DESKTOP_CONTROL.receive(...)
72-desktop-control.mjs:280-288   receive/tick chỉ gọi install() KHI API global bị thiếu
72-desktop-control.mjs:291-317   nếu API cũ còn: start() trên API CŨ, targets.update
```

| Module | Bootstrap? | Có `old.stop()` trong `initialize()`? | Hậu quả live patch | Class |
|---|---:|---:|---|---|
| `43-context-brain` | CÓ (`manifest.json:31`, `runtime-bundles.cjs:24-25`) | **KHÔNG** — init `:20`, state mới `:33`, `initializeAutoPve():323` → `:154-157` → `startAutoPve():115-128` | Timer mới arm; timer cũ vẫn chạy; cả hai ghi `W.KVPV_CONTEXT_BRAIN` tại `:320` | **CONFIRMED source** duplicate timer |
| `11-auto-tianquan` | KHÔNG (selectable) | **KHÔNG** — init `:18`, `requested=false,timer=null :30`, `armTimer():164` | Không re-init trong patch thường; instance cũ giữ timer và `W.KVPV_TQ_AUTO_CONTROL :165`. Nếu initialize() bị gọi lại bằng tay → timer cũ sống | **CONFIRMED** stale-instance; duplicate **LIKELY** |
| `17-linh-lung-th` | KHÔNG (selectable) | **KHÔNG** — init `:36`, `timer=null,focusHook=null :44`, `armTimer();armFocusHook();autoArm() :158` | Như trên; thêm hook cũ dư trong `__KVPV_TQ_FOCUS_ON_HOOKS` nếu init lặp | **CONFIRMED** stale-instance + hook **LIKELY** |
| `31-map-task-radar` | KHÔNG (selectable) | **CÓ** — `const W=window,old=__getKVPV5(),carry=old?._handoff?.();old?.stop?.(); :50` | Old claim **REJECTED**; radar timer cũ bị clear tại `stop():119-122` | REJECTED |
| `00-skill-async-observer` | KHÔNG (selectable) | **CÓ** — `old=__getKVPV0();old?.stop?.(); :44`, `KVPV_COMBAT_VISUAL?.stop?.() :45` | Old claim **REJECTED**; visual timer hook cũng stop tại `:261-266` | REJECTED |

> `build.cjs:184-186` stop-list KHÔNG chứa `KVPV_TQ_AUTO_CONTROL`, `KVPV_LINHLUNG_TH`, `KVPV_MAP_TASK_RADAR`, `KVPV_SKILL_ASYNC_OBSERVER`, `KVPV_CONTEXT_BRAIN` (đã test `LIFE-STATIC-3` PASS). Vì 4 module selectable không được re-init, việc thêm chúng vào stop-list sẽ **chủ động dừng automation đang chạy** — không được làm mà không có phê duyệt hành vi.

---

## 2. Ma trận lifecycle theo module

| Module | Init | Start | Timer / listener | Stop | Restart | Cleanup | Stale callback |
|---|---|---|---|---|---|---|---|
| `43-context-brain` | `:20-33`, tự `initializeAutoPve():323` | `startAutoPve():115-137`, guard `autoPve.enabled :116` | `setInterval(autoPveTick,1000) :125-128`; guard là closure-local `autoPve.enabled` | `stopAutoPve():139-152` clear timer `:143`, `ownedStage :145-149`, flag `:150` | Init mới tạo object `autoPve` mới → guard cũ không có tác dụng với timer cũ | Timer/hook mới + cũ; **không có generation** | **CONFIRMED source**: callback cũ ghi profile/state chung |
| `11-auto-tianquan` | `:18-30`, tự `armTimer():164` | `control.start():98-107` → `armTimer():99` | `schedule(...) :31/35-38`, guard `timer!=null :34` | `:108-114` → `stopTimer():40-43` | Global `W.KVPV_TQ_AUTO_CONTROL :165` bị overwrite nếu init lại; closure cũ vẫn giữ `requested` | Không listener; không busy; có `rearmAfterInternalStop:145-162` gọi `control.start():161` | **LIKELY** nếu init lặp: timer cũ còn gọi `autoVuotTick` |
| `17-linh-lung-th` | `:36-44`, tự arm `:158` | `start():87-100` arm + hook `:89` | timer `:47`, hook push `:49-59`, `W.__KVPV_LINHLUNG_APPLY_PROFILE :79` | `stop():102-105` → `stopTimer():48`, `stopFocusHook():61-66` | `focusHook=null :44` ở instance mới → push hook mới `:59`; hook cũ không bị xoá | Có stop đúng trong API, **không có old.stop() trong init** | **CONFIRMED source** hook trùng nếu init lặp; **LIKELY** runtime |
| `31-map-task-radar` | `:45-50` old stop + handoff | `start():125-130`, guard `S.timer!==null` | `setInterval :127`, `S.busy :52/88/115`, `R.busy :288/312/320` | `:119-122` clear timer, **không clear `S.busy`** | Router `_handoff :327`, `routerStart :323` | Old radar bị dừng đúng tại `:50` | REJECTED orphan; `S.busy` tự clear trong `finally` (cần xác nhận từng path) → POSSIBLE |
| `00-skill-async-observer` | `:39-45` old stop + visual stop | `start():582` / `startVisual():261-266` | scan timer `:352/585`, visual 100ms `:274`; token `:290` | `:582` clear timer + detachRole/detachHit; `busy :49/553/578` **không clear** | Old instance bị dừng đúng | `chain.pending` có token + timeout `:310` | REJECTED orphan; stale chain bị chặn |
| `31-four-async-scans` | init có `old.stop :82`, tự `start():262` | `:248-254` | 4 timer `:252`, `busy :88/149`, `generation :87` | `:244-245` `generation++`, clear timer, **không clear busy/pending** | `start()` mới gọi `scan(key)` ngay `:252` nhưng bị busy chặn | `finally:193` clear busy; pending chỉ clear tại `:173` | **CONFIRMED** miss 1 scan (RC-02); pending **CONFIRMED** (RC-03) |
| `09-combat-engine` | state `S :101` | `schedule():229-239` clear-before-set; `tick():236-381` | `void tick()`; `S.busy :239/379`; **0 `await` trong toàn file** | `:384-386` không clear `busy/sweep/casts/lastTargetType/MOVE.obj` | Re-arm theo schedule | Không overlap theo RC-06 | REJECTED (RC-06) |
| `04-engine execute()` | controller `ST :32292` | `tick():33070` → `void execute(op) :33108` | `ST.busy :32992`; `sendWithAck :32890-32905` | `stop():33200` **không clear busy** (comment `:33208`) | `start():33246` từ chối nếu busy | `finally:33034` chỉ chạy nếu không throw trước `:33012` | **CONFIRMED structural** stuck vĩnh viễn (RC-08) |
| `05-event-manager` | hooks `:1070/1548` | start/plugin `:1252-1268` | `pollMs` timer, `notify.on` **không `notify.off`**, comment `:1265` cố ý giữ | `stop():1259-1266` chỉ toggle registration | Guard version `:342/876/1340` | Callback vẫn mutate ACK counters sau stop | **CONFIRMED** callback-after-stop; duplicate **NOT REPRODUCED** |
| `72-desktop-control` | clock `:64` `old?.stop?.()` | `tick():240-389`, timer `:400` | Tick synchronous, 0 `await` | `:392`, `stopEnabledModules :248-258` | `receive():181-209` → `tick()` | Có handoff | REJECTED overlap |
| `19-account-features` | `install():532-542` stop cũ | `start():1497` guard `state.running` | `lane():1206-1230` while `!signal.aborted && generation===state.generation`; `loop():864-899` `belongs():869-875` | `:1485-1489` generation++ + abort | Guard running | `epoch++ :1082` redundancy | NOT REPRODUCED (RC-10) |
| `04-engine` unified scheduler | install guard `:6063-6069` | `every():6071-6381` | 1 native alarm, `waking :6079/6164/6206/6261`, tối đa 12 callback/pump `:6231-6235` | `cancel():6305-6312`; actor change `slots.clear():6192-6194` | Re-arm theo `safePeriod :6094-6100` | Sync callback `:6244` | POSSIBLE nếu callback async (S-04) |
| `04-engine` HitRun auto | `rearm():39353-39365` | `scanImpl():39173` | timer guard `:39331-39347` | `stop(false) :39179` giữ controller theo thiết kế | `rearm():39361` | Half-stop **CONFIRMED structural**, có chủ đích | Không phải orphan |

---

## 3. Kiểm tra 13 trường hợp lifecycle theo yêu cầu

| # | Trường hợp | Kết quả | Bằng chứng |
|---:|---|---|---|
| 1 | Init hai lần, timer/listener cũ còn không? | **Có với 43/11/17** (source); `31/00` được dừng | `43:323/128`, `11:164`, `17:158` vs `31:50`, `00:44-45`; test `LIFE-STATIC-1/2`, `T-06` |
| 2 | Stop trong lúc async operation pending | Cơ chế cho phép stale write | `31-four-async-scans:164/165/193`, `04-engine:33014`; test `T-02/T-07` PASS |
| 3 | Restart trước khi Promise cũ hoàn tất | New scan bị busy chặn 1 lần; old continuation trả sớm | `31:244-252/149/165/193`; test `T-02` PASS |
| 4 | Context đổi sau claim, trước native command | Dispatcher clear lane nhưng boolean cũ không bị thu hồi | `02-scene:89-92/161`; test `D-04` PASS. Production KHÔNG có caller giữ boolean qua tick |
| 5 | Exception trước try/finally | `ST.busy` kẹt vĩnh viễn | `04-engine:32992/32994/32996/33012/33034`; test `T-01` PASS |
| 6 | Hai module ghi chung shared state | `TH300_RUNNING` stale và 71/84 cùng yield; `PLAYER_ASK_*` 5 writer có chủ đích | `08:3703/3705`, `71:231`, `84:80`; test `T-08` PASS |
| 7 | Hai sender cùng priority + forceClaim | Hai `forceClaim` cùng true; backdate settle | `02-scene:119-130`; test `D-03/T-09` PASS |
| 8 | Pending/busy không cleanup sau cancel | `pending` sống qua throw/stop; `busy` tự hồi | `31:186/173/191-193/244-245`; test `T-02/T-03` PASS |
| 9 | Callback cũ ghi đè state instance mới | Cơ chế chứng minh được cho 43 (không generation) | `43:33/115-128/320-323`; test `T-06` PASS |
| 10 | Listener đăng ký trùng | `17` hook trùng nếu init lặp; `05` notify hooks có chủ đích, KHÔNG chứng minh trùng | `17:59/61-66`, `05:1070/1548/1265` |
| 11 | Stop xảy ra trong await rồi promise cũ ghi state mới | Có thể, không có token | `04-engine:33014`, `31:188`; test `T-07` PASS |
| 12 | Return sớm bỏ qua cleanup | Trong `04-engine.execute()` có (`throw` trước `try`); trong `31.scan()` KHÔNG (`finally:193`) | `04-engine:32986-33036`; `31:150-193` |
| 13 | Actor/map đổi trong lúc task chạy | Dispatcher clear lanes; TH300 flag / R.key / pending KHÔNG rollback | `02-scene:89-92`, `08:3703`, `31-map-radar:316`, `31-four-scans:186` |

---

## 4. Sửa cái gì KHÔNG được sửa

- **Không clear `lane.busy` trong `31-four-async-scans.stop()`**: callback cũ sẽ chạy `finally:193` và clear **busy của instance mới** — đổi một lỗi nhỏ (miss 1 scan) thành race lớn hơn.
- **Không clear `lane.pending` trong catch của `adapter.execute()` khi chưa biết RPC đã gửi hay chưa**: comment `31:185` "never replay unknown result" là guard chống lặp action.
- **Không xoá `KVPV_*` global trong prepareUpdate**: host rebuild ~150ms; project rule cấm `delete window.KVPV_*` và đây là nguồn của stale-instance behavior hiện tại.
- **Không thêm 4 module selectable vào stop-list `build.cjs:184-186`** khi chưa có xác nhận runtime: patch hiện tại cố tình giữ chúng chạy.

---

## 5. Kết luận

Lifecycle failure có thật ở mức source nhưng **không đồng đều**: chỉ `43-context-brain` có đường tạo timer mới chắc chắn; `31/00` đã được sửa ở source hiện tại; `11/17` là rủi ro khi `initialize()` lặp chứ không phải hậu quả tất yếu của live patch. Lỗi kẹt vĩnh viễn duy nhất được chứng minh là `ST.busy` trong `04-engine.execute()`. Mọi kết luận runtime vẫn ở mức **CHƯA XÁC ĐỊNH** vì không có trace game-frame có sequence number.
