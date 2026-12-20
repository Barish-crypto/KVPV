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
| 2 | BOSS Chiến Tuyến Lv.1300 (12:00–12:25, 21:30–22:00), Lãnh Địa BOSS (12:30–12:45), Thiên Thể 8 Tầng (21:00–21:30 CN/T2/T4/T6) |
| 3 | Tranh Bá Đỉnh Cao (21:00–21:30 T3/T5/T7 máy trưởng thành) |
| 4 | Tu La Lôi Đài (20:30–20:45) |
| 5 | Tiên Tôn Đấu Kỹ (19:30–19:45) |
| 6 | Đảo Nguyên Dao Trì (19:00–19:30), Chiến Trường Vinh Dự (19:45–20:00) |
| 7–9 | Diệt Thổ Hào, Tiên Ma, Tiên Duyên, Tranh Bá Tứ Phương, Chiến Đội, Sa Thành, Tầm Tiên |
| 6 | Đua Thuyền Rồng (15:00–15:30, auto) |
| 20 | Sự kiện tiên phúc, hộ tống, triệu hồi + 10 event client bổ sung (không tự vào) |

Tsự kiện trùng giờ được xếp theo: đang mở trước → kết thúc sớm hơn → rank nhỏ hơn → key. Reservation chỉ chặn **công việc mới**, không cướp trận đang đánh (`02-scene.mjs`). `KVPV_EVENT_PRIORITY.hold()`pause stage/Tiên Quan, `KVPV_MODE.stop()` khi cần nhường.

## Tự động vào sự kiện

`KVPV_EVENT_PRIORITY.enterOpening()` tự vào **chỉ** các sự kiện có đường vào đã xác minh trong code:

- `tien_ma` → `rqEtScene(2191)` (có gate svrTime/limitTime)
- `diet_tho_hao` → `rqEtScene(2411|2412, 1)`
- `tien_duyen_tac_chien` → `KVPV_TIEN_DUYEN_DAI_CHIEN.start()`

Riêng `diet_tho_hao`, `KVPV_EVENT_PRIORITY` là **entry owner duy nhất**. Module
`80-diet-tho-hao-auto` kiểm tra `hold.key`/`eventEntry.key` và nhường khi event
đang được reserve hoặc đang retry (`event_priority_entry_owner`), nên bật all-on
không gửi trùng `rqEtScene`.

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
- `KVPV_DESKTOP_CONTROL.eventDays(key)` → runtime đọc optional-chained để lọc thứ trong ngày; **dashboard hiện chỉ hiển thị lịch và retry ở chế độ chỉ đọc**, chưa có giao diện chỉnh `eventDays`
- `W.__KVPV_USER_UI_UNTIL`, actor ownership, scene lease, `enableEventSchedule` được kiểm tra lại ở mỗi lần thử

Trạng thái xem qua `KVPV_DAILY.lichData()` (active/upcoming) và `KVPV_EVENT_PRIORITY.status()`. Dashboard (`http://127.0.0.1:4177`) có panel **"Lịch sự kiện"** chỉ đọc: giờ VN, event đang mở/sắp mở, toàn bộ 30 lịch (thứ/giờ/điều kiện server-day), event đang giữ ưu tiên, và số lần thử vào/next retry/`lastReason`. Panel này **không gửi lệnh vào game**.

## Đối chiếu với file client game thật

Nguồn: `client-files-game/configs_yuenan.mpacks` (ZIP → `res` = MessagePack map, key = MD5 tên config). Resolve được 709/737 key. Ba config quyết định lịch:

| Config | MD5 key | Vai trò |
|---|---|---|
| `activity_all` | `82e6be5ae9653a6d5cdb0bdd2ab42674` | tên sự kiện tiếng Việt, chuỗi "Thời gian:", funcId, map, thứ |
| `scene_limittime` | `184fb0f28237806583c281906709a677` | lịch máy: `[scene, name, type, days, pre, open, close, …, serverDayMin, serverDayMax]` |
| `scene` | `1e7f604b86415ade94e15fef8627609b` | map ID → tên scene |

Quy ước thứ trong `scene_limittime`: `1=Thứ 2 … 6=Thứ 7, 7=CN` → JS `day % 7`. Mỗi scene có **nhiều bản** theo `serverDayMin–Max`; bản ≥30/45 ngày là bản máy trưởng thành.

### Lịch đã đối chiếu

19/20 event cũ khớp client (đa số theo bản máy ≥30 ngày). Lỗi đã sửa:

- **Tranh Bá Đỉnh Cao** (`scene 2161`): bản máy <30 ngày chạy mỗi ngày; bản ≥30 ngày chỉ **Thứ 3 / Thứ 5 / Thứ 7** → `days:[2,4,6]` (bổ trợ Thiên Thể CN/T2/T4/T6 cùng 21:00). `startDinhCao` vẫn vào bất kỳ ngày nào server tự báo mở (`dcData().open`) nên máy trẻ không bị khóa; `dcPrepare` chỉ giữ chỗ ngày Đỉnh Cao hoặc khi server đã mở. (2026-12-20: `days` từng bị gỡ làm bot giữ chỗ ma 21:00 mọi đêm Thiên Thể kể cả Chủ nhật — đã khôi phục cả `03`/`04`, fallback `04` đồng bộ đủ 30 event như `03`.)

Lưu ý nguồn: file JS client 17,6MB **không chứa bảng lịch** — nó tải `assets/configs_yuenan.mpacks` lúc chạy (`_Sa.loadCfg`, `getCfg("scene_limittime")`/`getCfg("activity_all")`); bảng trên là bản decode mpacks 2026-11-22 (commit `536ece3e`). Chuỗi tối Chủ nhật: 19:00 Dao Trì → 19:30 Tiên Tôn → 19:45 Vinh Dự → 20:00 Kiếm Khiếu Quần Hùng → 20:30 Tu La → 20:45 Hồng Hoang → 21:00 Thiên Thể → 21:30–22:00 Chiến Tuyến hết.

Bổ sung 10 event còn thiếu (từ `scene_limittime`/`activity_all`) vào `EVENT_SCHEDULE` với `unlock` ghi rõ ngưỡng server-day. Chúng chỉ để hiển thị/ưu tiên; **không tự vào** nếu chưa có module chuyên trách.

### RPC / opcode vào scene

`rqEtScene(sceneId, type=1, params=[], serverId=0, notify=-1, checkFusion=true)` → opcode **`TzzV`**, payload `[sceneId, type, params, serverId]`. Reply `_U4t` ("ReqEnterSceneReply"). Cooldown native: 500ms scene khác / 3s cùng scene / 20s lúc đang gửi.

Các hàm entry native trong client (đều gọi lại `rqEtScene`, có gate riêng):

| Hàm client | Map | Gate | Module KVPV tương ứng |
|---|---|---|---|
| `_f._EQi` | 2191 Tiên Ma | config 93012 | `62-event-priority` (đã có gate svrTime/limitTime) |
| `_s._tmi` | 2151/2152 Chiến Tuyến | `getCpSceneStateByType(21)[7]` | `01-red-dot` frontline |
| `_f._xts` | 2411/2412 Diệt Thổ Hào | `getCpSceneStateByType(64)[2]===2` | `62` + `80-diet-tho-hao` |
| `_f._E1i` | 2811/2813 Tiên Duyên, 2161 Đỉnh Cao, 2162 Vinh Dự, 2164 Lãnh Địa, 8001 Tứ Phương | `getFcIsOpen(funcId)` + `enterTime` | `86-tien-duyen`, `03-daily-core.startDinhCao`, `81` PvP |
| `_o._g1h` | 3101/3102 Sa Thành | `getFcIsOpen(874)` | `05-event-manager` |
| `_s._g1h` | 7101 Thiên Thể | `getFcIsOpen(903)` | `14-eight-floor` |
| `_f._eph` | 3301 Khiêu Chiến Ma Thú | — | `48-guild-boss` |
| `_e._Poi` | 2201 Phù Văn Cấm Địa | `_joi[0]` | `25-rune-boss` |

**Không tự ghép opcode mới.** Các hàm `_xts`/`_tmi` dùng chung gate `getCpSceneStateByType` mà KVPV đã kiểm tra; các scene 3101/7101/2161 đã có module riêng tự vào. `62-event-priority` chỉ giữ reservation cho các event đó để tránh nhân đôi sender.

Opcode liên quan khác: `TqjC` = `GetSceneBrchInfo`, `TdKN` = `getSceneState`, `Tmez` = scene-state request, `TBwG` = `getFTBossInfo`, `Tqjc` = `GetInCopyAward`, `TucS` = `resetEnterCD`. Final gate vẫn là `getActIsOpen/getFcIsOpen` do server đẩy qua notify `5734`.
