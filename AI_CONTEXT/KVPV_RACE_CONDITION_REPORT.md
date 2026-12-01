# KVPV — Race Condition Report

> Chế độ: READ-ONLY. Mọi timeline được kiểm tra với source. `CONFIRMED` ở đây nghĩa là **interleaving được source cho phép**, không có nghĩa đã reproduce trong game-frame. Các trường hợp cần external actor/adapter bất thường được hạ xuống `POSSIBLE`.

---

## 1. Tổng quan

| ID | Path | Timeline có thể? | Classification |
|---|---|---|---|
| RC-01 | `31-four-async-scans.scan()` stale `interrupted` qua `await` | Có nếu adapter async | `POSSIBLE` |
| RC-02 | `lane.busy` sống qua `stop()/start()` | Có, mỗi lane miss 1 scan | `CONFIRMED` |
| RC-03 | `lane.pending` giữ sau execute error / generation đổi | Có | `CONFIRMED` |
| RC-04 | `31-map-task-radar.dispatch()` latch key sau no-executor | Có, không cần async | `CONFIRMED` |
| RC-05 | TH300 hook install/uninstall overlap | Có chặn bởi `thStopping` | `NOT REPRODUCED` |
| RC-06 | `09-combat-engine.tick()` stale snapshot | Không có await thực | `NOT REPRODUCED` |
| RC-07 | `04-engine.sendAndWait()` ACK không correlate | Có nếu cùng event code | `POSSIBLE` |
| RC-08 | `04-engine.execute()` throw trước `try` | Có | `CONFIRMED` (structural), native throw `LIKELY`, occurrence `NOT REPRODUCED` |
| RC-09 | `04-engine` loop/single-flight/cancel | Guard đúng | `CONFIRMED sound`, race `NOT REPRODUCED` |
| RC-10 | `19-account-features` async loops | Guard đúng | `NOT REPRODUCED` |
| RC-11 | `05-event-manager` notify callbacks | Guards đúng | `NOT REPRODUCED` |
| RC-12 | `72-desktop-control.tick()` overlap | Tick synchronous | `NOT REPRODUCED` |

---

## RC-01 — Stale `interrupted` across awaits

- File/function: `esm/modules/31-four-async-scans.mjs:144-193` `scan(key)`.
- Timeline:
  - T1 `scan('tui')` qua guard `lane.busy` `:146`; `token=generation` `:149`.
  - T2 `interrupted=false` chụp tại `:152-154`.
  - T3 `await adapter.inspect()` `:164` suspend.
  - T4 user click đặt `__KVPV_USER_UI_UNTIL` hoặc `EVENT_PRIORITY.hold()` hoạt động.
  - T5 inspect resolve; `:165` token vẫn hợp lệ.
  - T6 `:179` đọc `interrupted` cũ = false → `:186-188` latch và execute native action dù đang bị gate.
- Evidence: `:155`, `:160`, `:179` đều đọc biến chụp trước await.
- Giới hạn: 4 adapter built-in tại `:118-143` là sync; `await` chỉ resolve trên microtask, thường trước user-event macrotask. Adapter đăng ký qua `registerAdapter()` `:103-107` có thể async.
- Classification: `POSSIBLE` (cấu trúc đúng, timing chưa reproduce).

## RC-02 — `busy` latch survives stop/start

- File/function: `31-four-async-scans.mjs:146/149/193/244-253`.
- Timeline:
  - T1 gen0 scan `lane.busy=true` `:149`, suspend tại `:164`.
  - T2 `stop()` `enabled=false`, `generation++` `:244`, clear timer, **không clear busy**.
  - T3 `start()` `enabled=true` `:248`, `void scan(key)` `:252`.
  - T4 scan mới return tại `:146` vì busy vẫn true.
  - T5 old continuation gặp `token!==generation` tại `:165`, return; `:193` finally clear busy.
- Hệ quả: miss đúng 1 scan/lane mỗi lần stop/start; tự hồi ở interval kế (1.2–1.9s).
- Classification: `CONFIRMED`.

## RC-03 — Pending latch không có failure/cancel cleanup

- File/function: `31-four-async-scans.mjs:169-193`, `:244-261`.
- Timeline:
  - T1 `lane.pending={key,action,at}` `:186`.
  - T2 `await adapter.execute()` `:188` throw hoặc `stop()` đổi generation.
  - T3 `catch` `:191-192` chỉ ghi `error/reason`; `stop()` không clear pending; `_handoff` `:258-261` vẫn expose pending.
  - T4 restart/scan tiếp theo vào `:169-175`, chờ confirm cho task key cũ.
- Evidence: `:173` là nơi duy nhất clear pending (confirm true).
- Classification: `CONFIRMED`.

## RC-04 — Radar key latch sau dispatch không có executor

- File/function: `31-map-task-radar.mjs:265-280`, `:287-321`.
- Timeline:
  - T1 `tick()` `:85-116` gọi `dispatch({map:X})`.
  - T2 `runGeneric()` `:265-280` trả `{action:'none',reason:'no_verified_executor'}` `:278`.
  - T3 `:316` vẫn gán `R.key='map:X'`.
  - T4 tick sau gặp `:299-300`; `needsSameKeyRecovery('map:X')` `:251-252` trả false → `already_entered`.
  - T5 Không retry cho đến đổi map hoặc `force:true`.
- Không có await trong `dispatch()`; `R.busy` là sync re-entry guard.
- Classification: `CONFIRMED`.

## RC-05 — TH300 native hook install/uninstall

- File/function: `08-range-evidence.mjs:hook :2404`, `restore :2398`, `unbind :2458`, `attachDispatch :1274`, `invokeNative :1278-1322`, `restartScanTimer :813`.
- Timeline khả dĩ: `KVPV_MODE.stop()` → `TH300.stop()` → `KVPV_MODE.stop()` đệ quy.
- Chặn: `thStopping=false/true` tại `:867-869`; hook gate `ST.running`; `restore()` `:2398` không tháo hook bị owner khác thay.
- `invokeNative()` dùng một `dispatch.pending` global `:1288`; hai cast cùng tick sẽ overwrite, nhưng claim player prio 80 tại `:2631/2659/2690/2736` serialize.
- Classification: overlap `NOT REPRODUCED`; dual pending `POSSIBLE` nếu hook bypass claim.

## RC-06 — `09-combat-engine.tick()` stale async snapshot

- File/function: `09-combat-engine.mjs:236-390`.
- `tick()` có keyword `async` nhưng **grep `await` trong file trả 0 kết quả**. Toàn bộ thân `:236-380` chạy một lượt synchronous; `S.busy=true :239` / `false :379` không bị chen.
- Mọi revalidation (`:314`, `:315-322`, `:326-327`, `:331`, `:341`) đọc live state trong cùng lượt.
- Classification: `NOT REPRODUCED`.

## RC-07 — `04-engine.sendAndWait()` ACK không correlate

- File/function: `04-engine.mjs:31469-31501`.
- `notify.on` cài `:31491` trước `send()` `:31497`; `done` `:31479/31485`, `cleanup()` `:31481-31483` remove listener/timeout.
- Tuy nhiên `onEvent=()=>finish(null)` `:31487` bỏ payload, không correlation theo actor/skill/request id.
- Timeline: T1 request A gửi; T2 event cùng code từ UI/ACK khác tới; T3 `finish(null)` resolve A dù A chưa được server xử lý.
- Classification: double-resolve/leak `NOT REPRODUCED`; false/stale ACK `POSSIBLE`.

## RC-08 — `04-engine.execute()` throw trước `try`

- File/function: `04-engine.mjs:32986-33036`, caller `tick()` `:33108`.
- Evidence: `ST.busy=true` `:32992`; `bag()` `:32994` và `b.getItemCountById?.(op.result)` `:32996` nằm **trước** `try` `:33012`; `finally` `:33034` nằm trong try/catch. Caller dùng `void execute(op)` không catch.
- Timeline: T1 native getter throw → T2 promise reject không handled → T3 `finally` bị skip → `ST.busy=true` → T4 mọi tick sau return tại `:32990`.
- Classification: structural `CONFIRMED`; native throw `LIKELY`; occurrence trong game `NOT REPRODUCED`.

## RC-09 — `04-engine` async loop/cancellation

- `createLoop.run()` `:31505-31539`: `await work(signal)` `:31511`, `await sleep(interval(),signal)` `:31523`.
- `stopAll()` `:32162-32186`: `running=false` `:32166`, abort controller `:32168`, `await Promise.allSettled([...loops.values()])` `:32172`.
- Single-flight: `sm.running` `:31603→31617`; `ma.inFlight` `:31798→31824`; `ST.busy` `:32992→33034`.
- Classification: cancellation/serialization `CONFIRMED sound`; race `NOT REPRODUCED`.

## RC-10 — `19-account-features` async loops

- `lane()` `:1206-1230`: `while(!signal.aborted && generation===state.generation)`; `stop()` `:1485-1489` increment generation + abort; `start()` guard `if(state.running)return` `:1497`.
- `loop()` `:864-899`: guard bằng `signal.aborted` `:870/894` và `belongs()` `:872-877`; `state.epoch++` `:1082` không được loop check nhưng redundancy, không race.
- Classification: `NOT REPRODUCED`.

## RC-11 — Event callbacks

- `05-event-manager.mjs:1046-1064` observer ACK counters: `if(S.sent.k>0){...S.sent.k--}`; `confirm()` `:1440-1442` chỉ xử lý pending có sẵn; `checkExpired()` `:1446-1454` clear stale pending.
- Không có `async/await`; `setTimeout` chỉ revoke blob URL `:828/1286/1785`.
- Classification: duplicate ACK race `NOT REPRODUCED` trong module này. Lưu ý F-06 scheduler audit: hook vẫn chạy sau `stop()` do thiết kế, nhưng không tự spawn async.

## RC-12 — Desktop control tick

- `72-desktop-control.mjs:240-389` không có `await`; install/start/stop `:282-316` và `receive()` chạy một lượt synchronous dưới timer 1s `:400`.
- `installRetryAt` `:286/290/305` là backoff, không phải stale-async guard.
- Classification: interleaving `NOT REPRODUCED`.

---

## 3. Đánh giá tổng hợp

Các timeline có khả năng nhất tạo failure đồng thời là **RC-02/RC-03/RC-04** (latch giữ qua cancellation hoặc transition) và **RC-08** (partial state `ST.busy` sau exception). Chúng không cần giả định game-frame đặc biệt; đúng với yêu cầu "prefer root-cause correction over retries/delays". Không có bằng chứng cho một "old combat operation resumes after map change" dạng await trong `09-combat-engine`, vì sender thực tế synchronous.
