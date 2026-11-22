# Lịch sự kiện hạn giờ — ưu tiên và thử lại

## Nguồn lịch duy nhất

`03-daily-core.mjs` → `EVENT_SCHEDULE` là danh sách lịch duy nhất, dùng chung cho:
- `KVPV_DAILY.lichData()` / `lichEvents()` / `eventScheduleStatus()`
- `KVPV.timeline` (`setSchedule`, `reservation`)
- `KVPV_EVENT_PRIORITY` (`hold`, `enterOpening`)

Không tạo lịch riêng trong module khác. Giờ tính theo `Asia/Ho_Chi_Minh` (VN, UTC+7, không DST). `KVPV_DAILY_CLOCK` (mốc reset 05:00) **chỉ** dùng cho hạn ngạch ngày, không dùng cho cửa sổ sự kiện.

## Độ ưu tiên

`priority` trong `EVENT_SCHEDULE`: số nhỏ hơn = ưu tiên cao hơn.

| Rank | Sự kiện |
|---|---|
| 1 | Hồng Hoang Bí Bảo (11:30–12:00, 20:45–21:00) |
| 2 | BOSS Chiến Tuyến Lv.1300 (12:00–12:30, 21:30–22:00), Lãnh Địa BOSS (12:30–12:45) |
| 3 | Tranh Bá Đỉnh Cao (21:00–21:30), Thiên Thể 8 Tầng (21:00–21:30) |
| 4 | Tu La Lôi Đài (20:30–20:45) |
| 5 | Tiên Tôn Đấu Kỹ (19:30–19:45) |
| 6 | Đảo Nguyên Dao Trì (19:00–19:30), Chiến Trường Vinh Dự (19:45–20:00) |
| 7–9 | Diệt Thổ Hào, Tiên Ma, Tiên Duyên, Tranh Bá Tứ Phương, Chiến Đội, Sa Thành, Tầm Tiên |
| 20 | Sự kiện tiên phúc, đua thuyền, hộ tống, triệu hồi (không cần chiếm ưu tiên đánh) |

Tsự kiện trùng giờ được xếp theo: đang mở trước → kết thúc sớm hơn → rank nhỏ hơn → key. Reservation chỉ chặn **công việc mới**, không cướp trận đang đánh (`02-scene.mjs`). `KVPV_EVENT_PRIORITY.hold()`pause stage/Tiên Quan, `KVPV_MODE.stop()` khi cần nhường.

## Tự động vào sự kiện

`KVPV_EVENT_PRIORITY.enterOpening()` tự vào **chỉ** các sự kiện có đường vào đã xác minh trong code:

- `tien_ma` → `rqEtScene(2191)` (có gate svrTime/limitTime)
- `diet_tho_hao` → `rqEtScene(2411|2412, 1)`
- `tien_duyen_tac_chien` → `KVPV_TIEN_DUYEN_DAI_CHIEN.start()`

Các sự kiện `notice` **không có RPC đã xác minh** (Tranh Bá Tứ Phương, Chiến Đội, Sa Thành, Tầm Tiên) vẫn chỉ giữ chỗ + báo để người chơi tự bấm. Không bịa opcode.

## Thử lại có giới hạn

Mọi lần vào dùng chung một state machine trong `62-event-priority.mjs`:

- `maxAttempts = 3`, `retryMs = 15000`, `ackTimeoutMs = 30000`
- ACK = **thay đổi scene/state thật**, không phải giá trị trả về của `rqEtScene()`
- Timeout → `attempts++`, `nextRetryAt = now + min(30000, 15000 × attempts)`
- Đổi key/ngày/khung giờ → reset counter
- Hết 3 lần → dừng thử trong khung đó, báo `entry_retry_limit`
- Trình trạng thái: `KVPV_EVENT_PRIORITY.status().eventEntry` (`attempts`, `nextRetryInMs`, `lastReason`)

Hai handler ngoài `62` cũng đã được sửa cùng nguyên tắc:
- `01-red-dot-module.mjs` frontline (12:00/21:30): timeout 45s → retry 10/20/30s, reset mỗi khung
- `86-tien-duyen-dai-chien.mjs`: timeout 30s → clear `entryPending`, retry 10/20/30s

## Điều khiển của người chơi

- `KVPV_ENTRY_POLICY.manual = true` → không giữ chỗ, không tự vào, không retry
- `KVPV_DESKTOP_CONTROL.eventDays(key)` → bật/tắt theo thứ tự trong ngày (xem dashboard)
- `W.__KVPV_USER_UI_UNTIL`, actor ownership, scene lease, `enableEventSchedule` được kiểm tra lại ở mỗi lần thử

Trạng thái xem qua `KVPV_DAILY.lichData()` (active/upcoming) và `KVPV_EVENT_PRIORITY.status()`.
