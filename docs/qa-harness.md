# KVPV QA harness mô phỏng (làn 12)

> **Snapshot lịch sử:** các dòng `07-hitrun-compat` / `KVPV_HITRUN*` đã bị xóa; không còn phản ánh runtime hiện tại (`AGENTS.md` + `esm/manifest.json`).

Harness chạy bundle thật `KVPV_V1_FULL.js` trong Node `vm` với thế giới game
giả deterministic: actor/scene/panel/socket `W._v.ins`/Laya timer/storage/
document, đồng hồ ảo và RNG có seed. Không mở game/live/browser, không network
(`fetch` bị reject và đếm), mọi native call chỉ ghi trong bộ nhớ.

Mục tiêu là baseline Abigail chốt 2026-12-20: **tự động hoá toàn bộ, không cần
con người can thiệp**. QA không chỉ kiểm “không crash”: trạng thái chờ/kẹt phải
có chủ sở hữu, deadline/retry và đường tự thoát/chuyển việc. Chết, mất mạng,
đổi map, actor đổi rồi quay lại, panel kẹt và pending module đều phải tự hồi
phục trong cửa sổ scenario.

## Chạy scenario

```bash
npm run qa          # boot full profile 92 module + 60s ảo
npm run qa:day      # ngày dài nén 24h, step 60s, checkpoint qua reset/event/nửa đêm
npm run qa:fuzz     # chaos deterministic seed 12, 30 phút ảo + recovery 180s
npm run qa:perf     # frame advance 1 phút ảo, frame 16.7ms
node tools/qa-simulation.cjs --scenario chaos --seed 7 --minutes 10 --json
node tools/qa-simulation.cjs --scenario boot --strict   # fail cả known failure
```

Exit code: `0` không có failure mới (known failure được liệt kê), `1` có
failure mới hoặc `--strict` còn known failure, `2` lỗi CLI/harness.

## Ba chế độ thời gian

| Mode | Semantics | Chứng minh được | Không chứng minh |
|---|---|---|---|
| `advanceExact(ms)` | Hàng đợi sự kiện chronological, mọi period đều fire theo due-time/handle | Thứ tự timer, deadline ngắn, retry | Lag thật của tab game |
| `advanceFrames(ms)` | Batch theo frame (mặc định 16.7ms), timer due trong frame fire một lần cuối frame | Frame overrun, callback/batch p50/p95/p99/max, hottest timer | Thứ tự trong một frame |
| `advance(step, steps)` coarse | Nhảy step lớn, mỗi timer due fire một lần/step | Ngày dài nén, recovery/deadline ở mức checkpoint | Thứ tự sub-second, số period thật |

`advanceAsync` chia chunk và yield `setImmediate` để flush Promise microtask
(IndexedDB/async module). Console/native capture có trần nhưng counter tổng
vẫn chính xác, nên chạy ngày dài không phình bộ nhớ.

## Scenario

- **boot**: boot ở 05:00 VN, advance 60s coarse, snapshot toàn bộ 92 module
  selectable (exists/start/stop/enabled/running/reason), desktop pending/
  startErrors, bot-manager, freeze/daily/red-dot, timer population.
- **day**: bắt đầu 04:55 VN, nén 24h. Checkpoint: reset 05:00, chết/hồi sinh,
  mất mạng/reconnect, panel kết quả thua 23, vào map no-touch 2301 rồi tự
  thoát, actor đổi rồi quay lại, cửa sổ event tối, nửa đêm, recovery cuối ngày.
- **chaos/fuzz**: mỗi phút ảo một mutation deterministic theo seed (dead/alive,
  socket, map common/mission/no-touch, actor, hidden/focus, Laya scale, panel
  23/675, skill rows rỗng, boss HP, target, scene ACK tắt/bật, user-UI), rồi
  recovery 180s với thế giới lành. Cùng seed cho cùng chuỗi mutation.
- **perf**: frame advance, báo callback/batch duration, frame overrun, timer
  theo delay bucket và hottest timer kèm source (bundle line đăng ký timer).

## Invariant

- `moduleSet = 92`, không init error/uncaught/console error mới.
- Pending/start-error phải được classify; pending lạ là failure.
- Không `rqEtScene` vào map no-touch (2301/2311/2321/2331/2721/2081/2071).
- Không cast khi chết hoặc socket chưa OPEN (khi quan sát được qua fake combat).
- Timer population bounded; không gọi network.
- Sau recovery: panel đóng, socket OPEN, actor đúng, freeze không halted,
  module không còn `actor_or_session_changed`.

## Known failure hiện tại (base `341c0a17`, build `9df77c84b472`)

Known failure không bị giấu và không nới invariant; `--strict` fail khi còn.

1. `62-resume-stage.js` pending: quest-first deferred
   (`quest_first_unknown_remaining_work`) bị desktop coi là start failure,
   kéo desktop reason thành `waiting_module_api`.
   Owner: lane7-event/lane3-daily + lane9-infra.
2. `07-hitrun-compat.js` pending ở một số mốc boot: standby chờ boss
   (`KVPV_HITRUN1` OFF) bị schema coi là chưa start trong khi
   `KVPV_HITRUN_AUTO` enabled + timerActive.
   Owner: lane1-combat + lane9-infra.
3. `[HITRUN] Character is dead` / `Scene changed` log `console.error` kèm
   stack cho trạng thái bình thường. Owner: lane1-combat (+ lane5-scene).
4. Actor đổi tạm thời: `UNIVERSAL35` log yêu cầu F5/nạp lại; sau khi actor
   quay lại, một số module vẫn `actor_or_session_changed`, freeze-heal
   `blocked/halted`, panel 23 không tự đóng. Trái baseline tự hồi phục.
   Owner: lane9-infra + lane6-ui.

## Regression intake từ làn khác

Khi làn khác tìm thấy lỗi: thêm mutation/scenario nhỏ nhất tái hiện vào
`tools/qa-simulation.cjs` hoặc pin vào `tests/logic/qa-harness.test.mjs`, ghi
lane chủ và trạng thái kỳ vọng. Runtime chưa fix thì classify `known_failure`
với owner/reason; fix xong thì xoá classification để invariant tự siết lại.
Làn 12 không sửa module runtime của làn khác để làm harness xanh.

## Đọc metrics lag/frame

- `callbackDuration.p95/p99/max`: callback đơn lẻ đắt nhất; `timers.hottest`
  chỉ ra timer nào ăn tổng thời gian và source đăng ký trong bundle.
- `batchDuration` + `frameOverruns`: batch vượt ngân sách frame là lag người
  chơi cảm nhận được. Số đo trong Node vm là tín hiệu tương đối để so sánh
  giữa các build, không phải FPS thật của tab game.
- `timers.byDelay`: nhiều timer `<50ms` là dấu hiệu poll dày; đối chiếu với
  governor floor thay vì thêm guard chặn.
- `consoleCounts`/`nativeCounts` tăng trưởng theo giờ ảo cho thấy log/native
  call spam; capture có trần nên counter mới là số thật.

## Semantics client đã mô phỏng

- Laya timer: `scale<=0` đóng băng `currTimer/currFrame`, resume không burst
  catch-up; `scale>1` tăng tốc clock Laya. Bot timer (`KVPV_V1.timers`) vẫn
  chạy khi Laya đóng băng — hai nhịp này phải đo riêng.
- Tab hidden: RAF dừng, document/window/stage nhận `visibilitychange`;
  focus/blur và online/offline cũng dispatch event thật vào fake world.
- Socket: `reconnect()` giữ queue/session, `relogin()` xoá; handler
  onopen/onclose được gọi khi `readyState` đổi.
- Panel `openTable` giữ panel đã đóng như client `_H$t`; chỉ `isOpened()`
  mới cho biết panel đang mở.

## Socket opcode / notify ACK

Client `send(opcode, tuple)` chỉ enqueue; flush theo frame với ngân sách
8/16/32/64/1000ms theo độ dài queue, queue >600 bị recordError. Gửi xong
không phải ACK. Harness mô phỏng queue/flush/stats, `register()` trùng opcode
throw, và mutation `notify`/`server-message` để fuzz ACK (5078 bag, 5225
compose, 5410/5411 xianfu) cùng opcode lạ.

Scenario `stuck` (`npm run qa:stuck`) kiểm baseline tự thoát: scene ACK kẹt +
socket send throw 5 phút, halt 1 phút, rồi recovery 180s. Freeze còn halted
sau recovery là known failure của lane 9.

Scenario `event` (`npm run qa:event`) chạy cửa sổ 19:00–22:00 VN với notify
quiz/arena. Classify còn kiểm policy không tiêu KNB + smelt guard; thiếu
item-use guard là known failure lane 15 cho tới khi tích hợp.
