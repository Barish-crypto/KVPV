# KVPV — MASTER ROOT CAUSE INVESTIGATION (READ-ONLY)

> Trạng thái: **FORENSIC ONLY**. Không sửa source production, không build, không commit, không mở game, không phát lệnh gameplay.
>
> Nguồn chứng cứ: 4 báo cáo gốc (`KVPV_SHARED_STATE_AUDIT.md`, `KVPV_SCHEDULER_AUDIT.md`, `KVPV_RACE_CONDITION_REPORT.md`, `KVPV_DISPATCHER_TRACE.md`) đọc toàn bộ, đối chiếu trực tiếp với `esm/modules/*.mjs`, `esm/index.mjs`, `esm/manifest.json`, `build.cjs`, `live/runtime-bundles.cjs`, `live/desktop-controls.cjs`, `runtime-v1.js`.
>
> Mức tin cậy: **CONFIRMED** = có đường thực thi/source chứng minh được; **LIKELY** = cơ chế hợp lý + bằng chứng hỗ trợ nhưng chưa tái hiện runtime; **POSSIBLE** = rủi ro, thiếu bằng chứng; **REJECTED** = đã kiểm tra và không còn đúng với source hiện tại.

---

## 1. Kết luận điều hành

Không có một nguyên nhân đơn lẻ giải thích được mọi triệu chứng. Bằng chứng hiện tại ủng hộ **ba nhóm nguyên nhân độc lập**, trong đó nhóm lifecycle/live-patch là ứng viên mạnh nhất cho hiện tượng "nhiều chức năng bất thường cùng lúc":

1. **LIVE-PATCH LIFECYCLE ASYMMETRY — CONFIRMED (source), runtime CHƯA XÁC ĐỊNH.** `build.cjs:179-187` chỉ dừng một danh sách tay; runtime block được nạp lại tại `build.cjs:197/201` và `build.cjs:211/215`. Chỉ module nằm trong `bootstrap` (`live/runtime-bundles.cjs:24-25/85/102`) được gọi `initialize()` lại. Trong 5 module nghi vấn, chỉ `43-context-brain.js` là bootstrap; 4 module kia là dashboard-selectable nên `72-desktop-control.receive()` chỉ gọi installer khi API global **bị thiếu** (`72-desktop-control.mjs:280-288`). Hệ quả:
   - `43-context-brain` tạo timer mới mà không dừng timer cũ (`43-context-brain.mjs:323` → `:154-157` → `:128`), và chúng ghi chung `W.KVPV_CONTEXT_BRAIN`/trạng thái profile. **CONFIRMED source**.
   - `11-auto-tianquan`, `17-linh-lung-th`, `31-map-task-radar`, `00-skill-async-observer` **không được khởi tạo lại** trong live patch thông thường; instance cũ tiếp tục chạy, code mới không được áp dụng cho đến reload tab. Đây là **stale-instance**, không phải orphan-loop do patch. **CONFIRMED source**.
   - `31-map-task-radar.mjs:50` và `00-skill-async-observer.mjs:44-45` đã có `old?.stop?.()`. Kết luận "orphan loop CONFIRMED" của báo cáo cũ cho 2 module này bị **REJECTED**.

2. **DISPATCHER ADMISSION-ONLY + CLEANUP GAPS — CONFIRMED source; triệu chứng runtime LIỆU CHƯA XÁC ĐỊNH.** `createCombatDispatcher()` (`02-scene.mjs:74-162`) chỉ trả boolean, không có token/revoke/revalidate; candidate được ghi **trước** khi xét verdict (`:110-112`, `:125-127`); `firstSeen` cũ sống qua TTL; 14 sender không `withdraw`; `forceClaim` backdate `ownerSince` (`:128`). Các cơ chế này đã tái hiện 28/28 trong harness. Tuy nhiên mọi đường claim→native command đã trace đều nằm trong **một JS turn đồng bộ** (ví dụ `08-range-evidence.mjs:2631→2636`, `09-combat-engine.mjs:294→343`, `50-companion-combat.mjs:651→783`), nên không có bằng chứng lệnh thật bị gửi sau khi mất ownership.

3. **STALE LATCH / CLEANUP THIẾU — CONFIRMED source.** `KVPV_TH300_RUNNING` gán `true` trước khi throw (`08-range-evidence.mjs:3703` trước `:3705`) và `71:231` / `84:80` self-yield theo flag này; `R.key` radar bị latch dù `no_verified_executor` (`31-map-task-radar.mjs:278` → `:316` → `:299-300`); `ST.busy` có thể kẹt vĩnh viễn nếu native getter ném trước `try` (`04-engine.mjs:32992/32994/32996` trước `:33012`, caller `void execute(op)` tại `:33108`).

---

## 2. Bảng phân loại nguyên nhân

| ID | Root cause / yếu tố | Bằng chứng (file:line, caller→callee) | Module bị ảnh hưởng | Confidence | Severity |
|---|---|---|---|---|---|
| RC-A | Live patch tạo timer `43-context-brain` thứ hai; timer cũ vẫn ghi state chung | `build.cjs:179-187,197,201,211,215`; `live/runtime-bundles.cjs:24-25,85,102`; `43-context-brain.mjs:33,115-128,139-152,320-323`; `esm/manifest.json:31` | 43-context-brain, mode/stage owner | CONFIRMED source; runtime CHƯA XÁC ĐỊNH | HIGH |
| RC-B | Selectable module giữ instance cũ sau live patch (code mới không chạy) | `72-desktop-control.mjs:280-288,291-317`; `live/runtime-bundles.cjs:26-29`; `build.cjs:184-186` | 11, 17, 31, 00 + mọi module selectable | CONFIRMED source | HIGH |
| RC-C | Dispatcher candidate write-before-verdict, `firstSeen` sống qua TTL | `02-scene.mjs:94-102,110-112,125-128`; test D-02/D-05 | 14 claim-only senders, watchdog `09-modes:679-695` | CONFIRMED (đã reproduce dispatcher) | MEDIUM-HIGH |
| RC-D | 14 sender không withdraw → starvation tới TTL | `KVPV_CALLER_CLEANUP_MATRIX.md`; `02-scene.mjs:111`; test D-01/D-07 | 08, 09-combat, 12, 23, 50, 71, 76, 77, 78, 80, 84, 85, 86 | CONFIRMED code; runtime LIKELY | MEDIUM |
| RC-E | `forceClaim` nhiều sender cùng thành công, backdate settle | `02-scene.mjs:119-130`; caller `08:3785/3909/3925`, `09-modes:694`; test D-03/T-09 | far-ring recovery, watchdog, movement lane | CONFIRMED mechanism; runtime LIKELY | MEDIUM |
| RC-F | Movement lane bị nhả trước khi `moveTo` kết thúc | `08-range-evidence.mjs:3785→3797→3811`, `:3909→3914→3915`, `:3925→3932→3935`; `CENTRE_TAP_*_MS=1800/2200` tại `:3824`; test D-07 | 08, 84:125, 71:222, 09-combat:261 | CONFIRMED source; runtime LIKELY | MEDIUM-HIGH |
| RC-G | Stale `KVPV_TH300_RUNNING` sau start thất bại | `08-range-evidence.mjs:3703` rồi `:3705` throw; reader `71:231`, `84:80`; test T-08 | 71, 84, mode ownership | CONFIRMED source | HIGH |
| RC-H | `ST.busy` kẹt vĩnh viễn nếu getter native ném trước `try` | `04-engine.mjs:32986-33036` (busy `:32992`, `bag()` `:32994`, `getItemCountById` `:32996`, `try` `:33012`, `finally` `:33034`), caller `:33108`; test T-01/RC-08-STATIC | 04-engine item/holy/pet controller | CONFIRMED structural; native throw LIKELY | HIGH |
| RC-I | Radar latch `R.key` dù không có executor | `31-map-task-radar.mjs:265-280` → `:316` → `:299-300`; test T-05/RC-04-STATIC | 31-map-task-radar, event/quest route | CONFIRMED | MEDIUM |
| RC-J | `interrupted`/`pending`/`busy` sống qua await/cancel | `31-four-async-scans.mjs:152-154,164,179,186,188,191-193,244-245`; test T-02/T-03/T-04 | 31-four-async-scans | CONFIRMED mechanism | LOW-MEDIUM |
| CF-1 | `__KVPV_TQ_FOCUS_ON_HOOKS` push không dedupe | `16-phu-van-th.mjs:49-50`, `17-linh-lung-th.mjs:51-59`, `25-rune-boss.mjs:133-134`; removal chỉ theo identity `17:61-66` | 16, 17, 25, 00-far-scope:347 | LIKELY | MEDIUM |
| CF-2 | `W.KVPV_PLAYER_ASK_AT/_OPEN` 5 writer | `08:1638/2182/2206/2739`, `09-combat:364/367`, `09-modes:676`, `71:246`, `78:220` | 08, 09-combat, 09-modes, 71, 78 | CONFIRMED multi-writer; **không** phải xung đột — pacer chủ đích | LOW |
| CF-3 | `scheduleTick()` có thể mất re-arm sau cancel | `84-basic310-universal.mjs:92`, `71-kiem-khieu-basic.mjs:210`: `if(S.timer===null||S.pollMs===ms)return` | 84, 71 | LIKELY | MEDIUM |
| SX-1 | `09-combat-engine.tick()` async nhưng không có `await` | `09-combat-engine.mjs:236-381`, grep `await` = 0 | — | REJECTED (RC-06) | — |
| SX-2 | Radar/observer orphan loop do init không stop cũ | `31-map-task-radar.mjs:50`, `00-skill-async-observer.mjs:44-45` có `old?.stop?.()` | — | REJECTED (S-01 cũ) | — |
| SX-3 | `KVPV_MODE` stale / multi-writer | `09-modes.mjs:113` state, writer `:390/429/447/460/943/1039/1081/1097`, reset `syncMap:460`, API frozen `:1113-1115` | — | REJECTED | — |

Phân biệt: **Root cause** = RC-A..RC-I; **Contributing factor** = CF-1..CF-3 và RC-J; **Symptom** = `combat_dispatch_wait`, `movement_dispatch_wait`, `other_combat_owner`, `already_entered`, skip 1 scan/lane; **False positive** = SX-1..SX-3 và "PLAYER_ASK gây damage sai".

---

## 3. Sơ đồ nguyên nhân → hệ quả

```text
LIVE PATCH (build.cjs:179-217)
  ├─ stop-list thủ công: TH300, MODE, COMBAT_ENGINE, BASIC310, ... (không có 43/11/17/31/00)
  ├─ runtime block thay thế → initializer chạy lại CHỈ cho bootstrap (43)
  │    └─ RC-A: 43 timer cũ + timer mới → state profile/lồng nhau bị ghi chéo
  └─ selectable modules: API global cũ còn → receive() không install (72:280-288)
       └─ RC-B: code mới không hoạt động, instance cũ giữ timer/target/flag cũ

CONTEXT CHANGE (map/actor/mode/scope)
  ├─ 02-scene refreshContext (:89-92) clear lanes → mọi claim phải settle lại
  ├─ 09-modes syncMap (:429/447/460/483) stop/start owner
  └─ TH300_RUNNING KHÔNG reset → RC-G: 71:231 / 84:80 tự yield

DISPATCHER (02-scene:74-162)
  ├─ candidate write trước verdict (:110-112/:125-127) ─┐
  ├─ firstSeen sống qua TTL (:110/:95-96) ─────────────┤→ RC-C/D: combat_dispatch_wait
  ├─ forceClaim backdate (:128) ───────────────────────┘   → watchdog clear owner thấp (09-modes:687-694)
  └─ movement withdraw ngay (:3811/:3915/:3935) → RC-F: moveTo thứ hai trong lúc moveTo thứ nhất còn chạy

SCHEDULER / LATCH
  ├─ 04-engine execute(): throw trước try → RC-H: ST.busy=true vĩnh viễn
  ├─ 31-map-radar: no_verified_executor vẫn latch R.key → RC-I: already_entered tới đổi map
  └─ 31-four-scans: busy/pending/interrupted sống qua stop/await → RC-J: miss 1 scan, pending chờ confirm cũ
```

---

## 4. Đối chiếu lại các phát hiện cũ

| Báo cáo cũ | Kết luận hiện tại | Lý do / source hiện tại |
|---|---|---|
| S-01 "orphan loop CONFIRMED cho 5 module" | **Sửa thành: 43 CONFIRMED source; 11/17 chỉ là rủi ro khi initialize lặp; 31/00 REJECTED** | `31:50`, `00:44-45` có `old?.stop?.()`; chỉ `43` nằm bootstrap (`manifest.json:31`, `runtime-bundles.cjs:24-25`) |
| S-01 "mọi patch chạy lại mọi initializer" | **REJECTED** | `runtime-bundles.cjs:85` chỉ bootstrap; `72-desktop-control.mjs:280-288` chỉ install khi API thiếu |
| S-02 duplicate `notify.on` | **Callback-after-stop CONFIRMED, duplicate subscription NOT REPRODUCED** | `05-event-manager.mjs:1070/1548` không `notify.off`, comment `:1265` cố ý giữ hook; guard `:342/:876/:1340` |
| S-03 duplicate action dispatch | **LIKELY**, chưa reproduce | Hai luồng cũ/mới không chung generation, nhưng không có trace runtime |
| S-04 async overlap unified scheduler | **POSSIBLE** | `04-engine.mjs:6244` không await callback; hiện không có callback `.every()` async |
| S-05 missed re-arm | **LIKELY** | `84:92`, `71:210` `if(S.timer===null||S.pollMs===ms)return` |
| S-06 duplicate scan | **NOT REPRODUCED** | `31-four-async-scans:82/149/165/244-245` có old.stop + busy + generation |
| RC-01 | **POSSIBLE** | Adapter built-in sync (`:118-143`), `registerAdapter:103-107` có thể async |
| RC-02 | **CONFIRMED nhưng tự hồi** | Miss đúng 1 scan/lane; **không nên** clear busy trong `stop()` vì `finally:193` của callback cũ sẽ clear busy của instance mới |
| RC-03 | **CONFIRMED structural; có chủ đích** | Comment `31:185`: "never replay unknown result". Chỉ clear pending khi chứng minh được executor chưa gửi RPC |
| RC-04 | **CONFIRMED** | `31:278→316→299-300`; test T-05 PASS |
| RC-05 | **NOT REPRODUCED** | `thStopping` `08:867-869`; mutual stop đã latch |
| RC-06 | **REJECTED** | `09-combat-engine.mjs` có 0 token `await`; không có interleaving |
| RC-07 | **POSSIBLE** | `04-engine.mjs:31469-31501`, `onEvent=()=>finish(null)` `:31487` bỏ payload |
| RC-08 | **CONFIRMED structural; occurrence CHƯA XÁC ĐỊNH** | `04-engine:32992→32994/32996→33012→33034`; caller `void execute(op)` `:33108` |
| RC-09..RC-12 | **NOT REPRODUCED / guards sound** | `04-engine:31505-31539/32162-32186`; `19:1206-1230/1485-1497`; `05:1046-1064/1440-1454`; `72:240-389` |
| D-01 | **CONFIRMED latent, KHÔNG phải lỗi runtime hiện tại** | Không có await giữa claim và command; không có token, song mọi path đồng bộ |
| D-02 | **CONFIRMED mechanism / REJECTED production occurrence** | Lanes clear tại `:91`, nhưng không caller nào cache boolean qua tick |
| D-03 | **CONFIRMED** | `02-scene:455-462`: claim/forceClaim gate, withdraw/status không |
| D-04 | **CONFIRMED source** | `:128` backdate; `previous` đọc `:110/:125` trước prune `:95-96` |
| D-05 | **CONFIRMED dead call; starvation LIKELY** | `09-range-keeper310.mjs:93` không có claim cùng sender |
| D-06 | **CONFIRMED source: early release; command-after-loss REJECTED** | `08:3811/3915/3935` nhả lane trong khi move native chạy 1800-2200ms; không có await giữa claim→cast |

---

## 5. Câu trả lời cho 5 câu hỏi cuối

1. **Nguyên nhân nào giải thích tốt nhất nhiều chức năng bất thường cùng lúc?** CHƯA XÁC ĐỊNH ở mức runtime. Ở mức source, ứng viên mạnh nhất là **RC-A/RC-B (lifecycle live-patch không đối xứng)** kết hợp **RC-C/RC-D (dispatcher starvation/cleanup)**: một lần patch có thể vừa để timer cũ chạy, vừa giữ code mới không áp dụng, vừa làm lane bị chiếm tới 1.2s. Không có bằng chứng một lỗi đơn lẻ gây ra tất cả.

2. **Có bằng chứng nhiều instance/timer cùng chạy không?** **Có ở mức source cho 1 trường hợp**: `43-context-brain` được bootstrap re-init (`live/runtime-bundles.cjs:85/102`) và tự arm timer mới (`43-context-brain.mjs:323/128`) mà không dừng timer cũ. **Không có trace runtime** đo được số timer/interval. Với 11/17/31/00, kết luận cũ bị đảo ngược: live patch thường **không** tạo instance mới cho chúng.

3. **Shared state nào xung đột cao nhất?** `02-scene.mjs` dispatcher `lanes` (không token, 14 sender không withdraw, write-before-verdict), kế đến `W.KVPV_TH300_RUNNING` (`08:3703/3972`, reader `71:231`, `84:80`). `W.KVPV_PLAYER_ASK_AT/_OPEN` có 5 writer nhưng là pacer có chủ đích, không phải nguyên nhân damage sai.

4. **Có lỗi nào giữ trạng thái vĩnh viễn không?** **Có**: RC-08 `ST.busy` không reset nếu getter ném trước `try` (`04-engine:32992/33034`, `stop()` không clear tại `:33200`); RC-G flag TH300 đúng `true` sau start thất bại cho đến `TH300.stop()`; RC-I `R.key` giữ `already_entered` cho đến đổi map hoặc `force:true`. RC-J `lane.pending` tự hồi khi executor confirm hoặc generation đổi.

5. **Sửa file nào trước?** Theo thứ tự: `esm/modules/04-engine.mjs` (RC-08), `esm/modules/08-range-evidence.mjs` (RC-G), `esm/modules/43-context-brain.mjs` (RC-A), `esm/modules/31-map-task-radar.mjs` (RC-I), sau đó mới cân nhắc `esm/modules/02-scene.mjs` (RC-C) khi có phê duyệt thay đổi arbitration. Chi tiết xem `KVPV_MINIMAL_FIX_PLAN.md`.

---

## 6. Điều kiện kết thúc

Đã hoàn thành 5 báo cáo. **Không có source production nào bị sửa.** Dừng tại đây chờ phê duyệt trước khi triển khai bất kỳ thay đổi nào.
