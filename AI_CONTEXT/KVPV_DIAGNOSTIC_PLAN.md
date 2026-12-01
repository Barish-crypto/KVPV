# KVPV — Error Propagation, Temporal Correlation and Diagnostic Plan

> Chế độ: READ-ONLY. Chưa cài instrumentation. Không thêm manager, timer, localStorage log hay retry/delay để che lỗi. Thiết kế dưới đây chỉ là đề xuất chờ authorization.

---

## 1. Error propagation

| ID | File/function | Vấn đề | Hệ quả sang module khác | Classification |
|---|---|---|---|---|
| E-01 | `04-engine.mjs:32986-33036` `execute()` | `ST.busy=true` `:32992`; `bag()` `:32994` và `getItemCountById` `:32996` nằm trước `try` `:33012`; caller `void execute(op)` `:33108` | Native getter throw → unhandled rejection, `finally` `:33034` bị skip, `ST.busy` dính true → mọi tick sau return `:32990` | Structural `CONFIRMED`; native throw `LIKELY`; occurrence `NOT REPRODUCED` |
| E-02 | `runtime-v1.js:36-52` | `diagnostics.record()` tồn tại (100-entry ring) nhưng **zero callers** trong `esm/` | Mọi lỗi chỉ nằm trong `reason/lastError` riêng hoặc `catch(_){}`: `00-far-scope:303/310/348`, `09-modes:692/694`, `01-red-dot:1766/1780` | `CONFIRMED` |
| E-03 | `08-range-evidence.mjs:3700-3713` | Flag true trước throw `:3703` | `71:231`, `84:80` yield nhầm | `CONFIRMED` |
| E-04 | `31-four-async-scans.mjs:144-193` | Stale gate + pending latch | Task cũ chặn task mới, UI gate có thể bị bỏ qua | `CONFIRMED` structural; timing `NOT REPRODUCED` |
| E-05 | `31-map-task-radar.mjs:287-321` | `R.key` ack sai | Radar im lặng `already_entered` | `CONFIRMED` |
| E-06 | `04-engine.mjs:39173-39181` | `stop(false)` | Controller vẫn có thể running | `CONFIRMED` |
| E-07 | `build.cjs:179-187` + `04-engine:6383-6389`, `05-event-manager:1070/1548` | Stop-list không theo lifecycle | Listener/timer orphan sau reload | `LIKELY` |
| E-08 | `08-range-evidence.mjs:2220`, `00-skill-async-observer.mjs:350` | `resetChain()` global | PvP strict-chain token bị xóa | `LIKELY` |
| E-09 | `50-companion-combat.mjs:805-808` | Restore selector trong `catch(_){}` | Mutated `_rtt/onlyCommon` leak sang companion sau | `POSSIBLE` |
| E-10 | `60-quiz-auto.mjs:259-270` | `reconnect_required` → `fileHandle=null` `:264`, handler `void` `:314/356` | Run tiếp tục "thành công" nhưng write im lặng dừng | `POSSIBLE` |
| E-11 | `00-skill-async-observer.mjs:289-295/347/350` | Chain backoff chỉ reset khi disable/resetChain | Cooldown completion gặp hold còn hoạt động | `POSSIBLE` |

Kết luận: **có**, một module fail có làm module khác inconsistent. Các cầu nối là global flag, latch, hook, controller state và chain token — không phải exception lan trực tiếp.

---

## 2. Temporal correlation

| Trigger | Shared state sẽ đổi | Module bị ảnh hưởng đồng thời |
|---|---|---|
| Boss spawn/despawn, target switch | `08` position/target, `09-modes` reacquire `:697-707`, native `combat.target` | `08`, `09-combat-engine`, `71`, `84`, PVP |
| Map/scene transition | dispatcher context clear `02-scene:89-92`; `R.key` đổi `31-map-radar:292-316`; cast token scene `00-skill-observer:392-395`; `KVPV_MODE.syncMap :460` | gần như mọi combat/scan module |
| Skill cooldown ready | `void tick()` `09-combat-engine:233`; `KVPV_MAP_SKILL_SWEEP_COMMIT`; chain reset | `08`, `09-combat-engine`, PVP `chainArm` |
| Companion change | companion lane `50:651`, selector restore `:805-808` | `50`, `76-support`, `47-boss-team` |
| Reconnect / repeated init | `build.cjs:179-217`, listeners `04-engine:6387`, hooks `05-event-manager:1070/1548`, timers S-01 | nhiều subsystem cùng lúc |
| Dispatcher reset | `core.stop()` `:512-514` clear context/stage | mọi claim caller |

### Smallest shared cause

`LIKELY` — **Context/ownership invalidation không rollback work và flag đã publish**.

Một scene/actor/reload transition đổi context key hoặc generation và clear **một phần** state (`02-scene:91`, `02-scene:514`, `31-four-async-scans:244`) nhưng để lại flag/latch/hook/timer cũ (`08:3703`, `31-four-async-scans:186`, `R.key`, `04-engine:6387`, S-01 orphan loops). Cơ chế này giải thích cùng lúc:

- stale yield do `KVPV_TH300_RUNNING`,
- radar `already_entered` dù chưa dispatch,
- pending latch chặn scan,
- duplicate listener/timer sau patch,
- PvP chain token bị reset,
- nhiều function abnormal mà không có một subsystem riêng lỗi.

`NOT REPRODUCED` vì chưa có trace có sequence number từ game-frame thật. Đây là lý do chính cần diagnostic plan tối thiểu dưới đây.

---

## 3. Minimal diagnostic logging design (chưa implement)

### 3.1 Reuse trước khi tạo

- Dùng lại buffer `runtime-v1.js:36-52` `diagnostics.record()` (100 entries hiện tại). Không tạo manager/module/timer/log file mới.
- Mở rộng capacity lên 256 entry nếu cần ring buffer đủ cho transition burst; đây là thay đổi một hằng số trong infrastructure hiện có, không abstraction mới.
- `KVPV_INIT_ERRORS` (`live/runtime-bundles.cjs:96-99`) là precedent cho boot-time error record.
- Không ghi `localStorage`, không gửi mạng, không log packet/game payload.

### 3.2 Record shape

```js
{
  ts,              // Date.now()
  seq,             // monotonic counter, bắt buộc để order cùng ms
  module,          // ví dụ '31-four-async-scans'
  operationId,     // counter tăng dần mỗi module/task
  contextKey,      // lấy từ 02-scene.mjs:89-92, không tự dựng key khác
  targetId,        // (id,occ) khi có, theo 09-modes:700-702
  lane,            // player|companion|movement|null
  action,          // claim|forceClaim|withdraw|start|stop|cast|scan|dispatch|...
  result,          // ok|wait|denied|error|stale
  durationMs,
  error            // message/name, không stack đầy trừ khi error event
}
```

### 3.3 Events cần log (state transitions only)

| Site | Event |
|---|---|
| `02-scene.mjs:91/159` | context clear / dispatcher reset |
| `02-scene.mjs:104/119/132` | claim/forceClaim/withdraw result + lane |
| `09-modes.mjs:687-694` | watchdog decision, owner priority, TTL |
| `08-range-evidence.mjs:3703/3709/3972` | TH300 flag publish/start/stop |
| `31-four-async-scans.mjs:149/173/186/188/191/244` | scan start, confirm, pending latch, execute, error, generation bump |
| `31-map-task-radar.mjs:299/316` | `already_entered` / key write |
| `09-combat-engine.mjs:294/343/374` | claim result và cast start/end |
| `00-skill-async-observer.mjs:313/350/416` | chain arm/reset/cast throw |
| `04-engine.mjs:32992/33032/33034` | execute start/error/end (partial-state guard) |
| `build.cjs:179-187` | reload stop-list entry/exit |

**Không log** mọi tick 250ms/1s, mọi `FAR_SCOPE.status()`, mọi red-dot poll.

### 3.4 Global error hooks

Mirror pattern hiện có trong `KVPV_CHAN_DOAN_MAT_KET_NOI.js:64-66`:

- `window.addEventListener('error', ...)`
- `window.addEventListener('unhandledrejection', ...)`
- Cả hai chỉ `diagnostics.record({module:'global', action:'error'|'unhandledrejection', error})`, không suppress.

### 3.5 Gating và exposure

- Default OFF. Chỉ bật khi user/host đặt flag diagnostic (tên cụ thể sẽ chọn khi có authorization).
- Expose `status()`/`export()` trên API hiện có, không global mới.
- Ring buffer fixed 256; `shift()` khi đầy; mọi record có `seq` để tái dựng timeline dù `ts` trùng ms.
- Không instrumentation vĩnh viễn trước khi được duyệt.

---

## 4. Cách dùng trace để xác nhận largest hypothesis

Nếu bật log trong 1 phiên có instability:

1. Lọc theo `seq` quanh event `context_clear`.
2. Kiểm tra có `start/claim ok` trước `context_clear` mà không có `withdraw/end` sau đó không? → xác nhận D-01.
3. Kiểm tra `pending latch` tồn tại qua `generation_bump` → xác nhận RC-03.
4. Kiểm tra `R.key` ghi với `result=no_verified_executor` → xác nhận RC-04.
5. Kiểm tra số `scan start` tăng sau mỗi `reload` → xác nhận S-01.

Nếu trace không cho thấy các pattern trên, hạ `LIKELY` xuống `NOT REPRODUCED` và chuyển điều tra sang ACK correlation (`RC-07`) hoặc native getter throw (`E-01`).

---

## 5. Trạng thái

```text
Instrumentation installed: NO
Source modified: NO
Authorization required: YES
```
