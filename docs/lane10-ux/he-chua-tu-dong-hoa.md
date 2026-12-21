# Làn 10 — Hệ game chưa tự động hoá (đào từ client 17,6MB)

Ngày: 2026-12-20. Nguồn: `e320d56d-..._modo.bin` (bundle game chính),
`docs/client-architecture.md`, `docs/native-hooks.json`. Đo theo
baseline: giảm bao nhiêu lần người phải chạm vào.

## Cách đào + giới hạn bằng chứng

- Bundle không chứa chữ tiếng Việt thô: nhãn UI nằm dạng `\uXXXX`
  (44.696 escape) và phần lớn text thật ở gói ngôn ngữ/config ngoài
  bundle. Giải mã được 4.167 chuỗi tiếng Việt phân biệt.
- Ba đường đào: (1) namespace asset `modules.n_*` (59 hệ), (2) nhãn
  tiếng Việt giải mã đối chiếu corpus `esm/modules/*.mjs` (chuẩn hoá
  bỏ dấu), (3) tên method đọc được sau `.ins.` (3.268 method phân
  biệt; 2.030 method đọc được không xuất hiện trong bot).
- Panel id: client có 1.178 id phân biệt trong `.open(N)` nhưng không
  kèm nhãn trong bundle, nên không gán tên hệ theo panel id ở đây.
- **Giới hạn**: "không xuất hiện trong bot" không chứng minh hệ còn
  sống ở bản VN, còn mở theo cấp/server, hay có phần thưởng miễn phí.
  Mỗi ứng viên cần làn sở hữu kiểm chứng bằng red-dot catalog/config/
  RPC thật trước khi code. Đây là danh sách đào, không phải đặc tả.

## Đã chạm một phần (không tính là chưa tự động)

Parkour (red 1493), recall award (1461/1462), Shura arena task reward,
topPk data, Đồ Giám Dị Thú (red 85–88), đào khoáng Quần Hùng
(mining trong 01), StarsSecret (3 file bot). Các hệ này nếu còn chạm
tay thì là việc của làn sở hữu tối ưu tiếp, không phải hệ mới.

## Ứng viên chưa chạm, xếp theo chạm giảm được

### Nhóm A — nhận thưởng miễn phí, chạm lặp lại

1. **Quà 7 ngày / quà đăng nhập ngày mai / lưu game nhận thưởng**
   (`n_seve_day_gif`; nhãn "Mai mai đăng nhập được nhận",
   "Lưu game để nhận thưởng"). Dạng free-claim giống red-dot handler
   sẵn có. Chạm xoá: 1 lần/ngày mỗi hệ khi còn hạn. Kiểm chứng:
   red id + RPC claim + điều kiện SVIP (nhãn "Nhận thưởng cần SVIP"
   cho thấy một phần bị khoá SVIP — phần khoá thì bỏ).
2. **Đổi thưởng lễ hội** (`getFestivalExchangeCfg`,
   `festivalExchangeRemind`). Tiền sự kiện hết hạn không đổi là mất;
   bot tự đổi món miễn phí tốt nhất trước hạn xoá chạm canh hạn mỗi
   sự kiện. Rủi ro: chọn món là quyết định giá trị — cần quy tắc mặc
   định Abigail chốt một lần.
3. **Mini-game** (`addSmallGameNoti` 131 lượt, `recordSmallGame` 35,
   `enterByGameType` 104, `SmallGame` 206). Đào tiếp 2026-12-20:
   `enterByGameType(N)` với N số nguyên, thấy ít nhất các type
   1–19 và 30 — tức khung small-game có hàng chục loại game con,
   vào bằng một cửa `enterByGameType(gameType)`. Tên/thưởng từng
   type nằm ở config (mpacks thiếu trong bộ file) nên chưa gán được
   game nào là lượt ngày miễn phí. Nếu có lượt ngày, một handler
   theo gameType xoá chạm chơi tay mỗi ngày.
4. **Xem quảng cáo nhận thưởng** (`n_watchVideoAdvertisement`, 32
   lượt — namespace lớn thứ hai sau túi đồ). Chạm giảm tiềm năng lớn
   nhưng **rủi ro chính sách/tài khoản cao**: tự động xem/giả lập xem
   quảng cáo có thể vi phạm điều khoản nền tảng quảng cáo. Làn 10 chỉ
   ghi nhận, không đề xuất làm khi chưa có chốt riêng của Abigail.

### Nhóm B — hệ xã hội, chạm ngày nhưng cần người khác

5. **Sư đồ** (nhãn "Sư phụ", "Mời Sư Đồ", "Đạo Sư"), **Kết Nghĩa Kim
   Lan**, **thân mật** (`getQinmiInfo`), **tặng quà** ("Đến tặng",
   "Mời hảo hữu"). Nhiệm vụ/quà xã hội hằng ngày nếu có sẽ xoá chạm
   ngày, nhưng phụ thuộc người chơi khác và dễ thành spam mời — cần
   chốt ranh giới xã giao trước.

### Nhóm C — hệ trang bị/tiến trình phụ

6. **Ngọc Bội, Trang Sức, Danh hiệu, Khảm nhanh** (nhãn xuất hiện,
   bot 0 file), **trang bị phụ** (`n_secondEquip`, `n_thirdEquip`,
   `n_extenrior_equip`, `n_foursymbolsequip`, `n_gold_beast_equip`,
   `equipment_zu_hun`, `hualing`). Nhận/kích hoạt miễn phí thì tự
   động được; nâng cấp thì vướng chính sách "level-up tắt trừ khi
   Abigail yêu cầu" và 7 hệ no-touch phải tránh tuyệt đối.
7. **Nội thất / xây dựng dinh thự** (`getFurnitureInfo`,
   `getBuildDataByAreaId`, `ChangeOneKeyFeedSetting`). Tiến trình
   phụ, chạm không đều; "one-key feed" gợi ý có sẵn nút một-chạm
   trong game mà bot có thể gọi thay người.

### Nhóm D — chế độ chơi chưa rõ lịch/điều kiện

8. **Hải Chiến, Luyện Ngục** (nhãn), `n_decisive`, `n_localtyrant`,
   `towerDefensePer`, `n_egg`, `n_gossip`, `getGodnessIds`/
   `getGodnessDevelopZQ`. Chưa đủ bằng chứng là hoạt động ngày/tuần
   còn mở; cần làn event/farm kiểm chứng lịch + phần thưởng trước
   khi xếp hạng thật.

### Bỏ qua

- WeChat (`n_wx_invite`, `n_wx_search_sign`, `n_wechatshare`,
  `wxShare`): tính năng bản Trung, gần như chắc chắn chết ở bản VN.
- Chi tiền: `n_one_yuan_pet`, "Đầu tư ngay cần SVIP", "TKP đầu tư",
  nạp/VIP config (`getRecharCfgByIndex` 79 lượt): ngoài baseline tự
  động hoá miễn phí, vướng chính sách chi tiêu.

## Bổ sung: đọc trọn bộ file Abigail gửi (2026-12-20)

- **Laya engine** (`fa6156d2-...bin`, 1,4MB) + **libs**
  (`0ccffbe9-...bin`, 92KB): chỉ engine/thư viện TS, không chứa tính
  năng game. Đây là lớp ổn định nhất để móc (tên không obfuscate theo
  bản game), đúng kết luận `client-architecture.md`.
- **SDK VNG** (`vnggamessdk-mini-v3.js`): đăng nhập, thanh toán
  (`supportsIap`, `payment`), chia sẻ, overlay, `reportInGameProcess`.
  Không có tính năng gameplay để tự động hoá; thanh toán/chia sẻ là
  chạm người + chính sách, giữ nguyên.
- **ThinkingData + GTM** (`thinkingdata.umd.min.js`, `gtm.js`,
  `js.bin`/`js1.bin` đều là container GTM): analytics thuần
  (`ta_page_show/hide`, auto-track click). Không đào tính năng ở đây.
  Lưu ý vận hành: log console chứa account/distinct ID — xuất log gửi
  đi phải che ID tự động (prototype báo cáo ngày đã có `--redact`;
  đích là nút xuất log 1 chạm đã che sẵn, xoá chạm xoá tay từng ID).
- **WASM** (`kvpv_rust_core.wasm`, 881 byte): core của chính KVPV,
  4 export (`kvpv_account_polling_mode`, `kvpv_boss_recovery_*`,
  `kvpv_preflight_ready`). Không phải của game.
- **Log live** (`pasted-text.txt`, 5.478 dòng): bằng chứng chạm thật
  còn sót. `quest_first_unknown_remaining_work` xuất hiện 20 lần,
  hoãn cả Thiên Quan/Linh Lung/Phù Văn/Tự Vượt — việc "chưa rõ còn
  gì" là nợ tự động hoá số một: mỗi unknown là bot đứng chờ + người
  phải chẩn đoán. Kèm `unknown_scene_2412_type_64` (map chưa nhận
  diện) và `[KVPV ATTR] ... auction_open/auction_rpc native_unknown`.
  Đề xuất theo baseline: ưu tiên phủ executor/nhận diện để unknown
  tiến về 0 trước khi thêm hệ mới; panel "vì sao" + báo cáo ngày
  phải hiện unknown thành danh sách việc cụ thể cần phủ, không chỉ
  đếm số.
- **Thiếu trong bộ file**: `configs_yuenan.mpacks` (737 bảng config)
  không có ở `~/workspace/user/files/` — chưa đối chiếu được lịch/
  phần thưởng/điều kiện của nhóm A/D. Có file này là mở khoá kiểm
  chứng tĩnh cho hầu hết ứng viên ở trên.

## Đề xuất bước tiếp theo (không tự code hệ mới ở làn 10)

1. Làn red-dot/event kiểm chứng nhóm A1–A3 bằng catalog: red id, RPC
   claim, ACK server, điều kiện SVIP/cấp. Có handler miễn phí thật
   thì đó là chạm ngày xoá được rẻ nhất.
2. Abigail chốt riêng: quảng cáo nhận thưởng (A4) và ranh giới xã
   giao (nhóm B) — hai chỗ baseline tự động hoá đụng chính sách.
3. Đào tiếp mini-game theo `gameType` và nhóm D theo lịch sự kiện
   trong config khi có `configs_yuenan.mpacks` để đối chiếu.

## Kiểm chứng lại 2026-12-21 (vòng 35)

Đếm lại trên client bundle + toàn bộ `esm/modules` hiện tại: nhóm A
vẫn **0 tham chiếu trong bot** — `n_seve_day_gif` client 1,
`festivalExchange` 11, `addSmallGameNoti` 131, `enterByGameType`
104, `recordSmallGame` 35, `SmallGame` 206,
`n_watchVideoAdvertisement` 32, `getQinmiInfo` 14; bot đều 0.
Kết luận không đổi: chưa làn nào phủ các hệ này, và vẫn chưa có
`configs_yuenan.mpacks` để kiểm chứng lịch/thưởng/điều kiện tĩnh.

## Tri thức mới vòng 37: namespace chưa từng ghi

Quét lại `modules.n_*` trong client: 58 namespace phân biệt (bản ghi
cũ nói 59 — chênh do cách đếm, lấy 58 theo regex `modules.(n_*)`).
12 namespace chưa từng xuất hiện trong docs làn 10 và 0 tham chiếu
trong bot: `n_sign` (điểm danh — ứng viên nhận miễn phí ngày, cần
kiểm chứng red id/RPC/ACK như nhóm A), `n_marry`, `n_make`,
`n_stone`, `n_treasure`, `n_adventure`, `n_faction`, `n_chat`,
`n_icon`, `n_xianfu`, `n_immortals`, `n_fairy`. Chưa gán tên hệ/
thưởng khi chưa có config/live; `n_sign` xếp đầu hàng kiểm chứng
cùng nhóm A vì khả năng là chạm ngày lặp lại.

## Tri thức mới vòng 38: đào sâu `n_sign`

Client có 13 lượt `n_sign`; method liên quan: `c2sSign`,
`c2sGetSignAwd`, `reqSignAwd`, `getSign`, `todaySignTag`,
`curSignDay`, `signState`, `signNum`, `signMaxDay`, và cặp phân biệt
quan trọng `checkSignFreeAwdRp` (thưởng miễn phí) /
`checkSignPayAwdRp` (thưởng trả phí — không tự động hoá theo chính
sách chi tiêu). Bot hiện 0 tham chiếu mọi method trên. Ứng viên
handler miễn phí cần làn red-dot/event kiểm chứng: red id, điều
kiện `todaySignTag`, ACK sau `c2sSign`, và chỉ nhận nhánh Free.

**Đính chính cùng vòng 38:** kiểm tra lại cho thấy bot đã có
`esm/modules/89-free-daily-sign.mjs` dùng `curSignDay` +
`checkSignFreeAwdRp` — điểm danh miễn phí đã được tự động hoá, gỡ
`n_sign` khỏi hàng ứng viên. Ghi đính chính thay vì sửa lặng.

## Tri thức mới vòng 39: phân loại n_make/n_stone/n_treasure

`n_make` client 1 lượt, method `makeItem`, `checkCanMake`,
`getEqMakeLvBestPart`, `makeLvCurNum/MaxNum` — chế tạo/nâng cấp
trang bị, tiêu nguyên liệu, thuộc chính sách level-up, không phải
nhận miễn phí. `n_stone` client 1, method `updateStone`,
`getStoneBuyLimit`, `stoneMaxLv` — nâng cấp đá, có cả mua giới hạn,
cũng ngoài nhóm nhận miễn phí. `n_treasure` client 5 nhưng không
method `*treasure*` qua `.ins.` — chưa đủ bằng chứng gán hệ.
Cả ba hạ ưu tiên khỏi hàng ứng viên chạm ngày; nhóm A còn lại vẫn
là quà 7 ngày/save-game, đổi lễ hội, mini-game.
