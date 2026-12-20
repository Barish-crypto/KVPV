# Làn 10 — Đề xuất tính năng mới / UX (vòng 1)

Phạm vi làn: docs + prototype an toàn. Không đụng file của 9 làn kia,
không sửa bundle, không thêm guard chặn, không mở game/live.
Tính năng rủi ro chỉ đề xuất, chờ Abigail chốt.

## Hiện trạng đã có (không đề xuất trùng)

- Dashboard module (`dashboard/server.cjs` + `live/module-dashboard.cjs`):
  bật/tắt module theo actor, preset Thiên Quan, bật/tắt hàng loạt,
  undo, lưu/khôi phục "bản tốt", so sánh + copy profile giữa actor,
  kịch bản module, build trên đĩa + pending/quarantine, dark mode.
- Monitor (`monitor-local.cjs`): trạng thái từng nhân vật, build đang
  chạy trong tab, hàng đợi/lease với lý do chờ dễ đọc, xuất snapshot JSON.
- `03-timeline` (lịch sự kiện), `00-daily-clock` (reset 05:00 Asia/Saigon),
  `00-bot-manager` (hàng đợi ưu tiên + aging + deadline).

Khoảng trống lớn nhất: dữ liệu có nhiều nhưng rời rạc và thiên về JSON/
trạng thái tức thời. Abigail vẫn phải tự ghép: "hôm nay còn gì chưa xong,
cái gì đang kẹt, build trong tab có phải bản mới không, dữ liệu này cũ
chưa". Các đề xuất dưới đây xếp theo giá trị/công sức.

## Đề xuất xếp hạng

### 1. Báo cáo ngày "còn gì trước reset" — ĐÃ PROTOTYPE (chỉ đọc)

Một trang/bản text duy nhất: xong / đang chạy / chờ / kẹt (kèm lý do) /
chưa rõ, việc quá hạn xếp trước, đếm ngược tới reset 05:00, cảnh báo
build đĩa ≠ build tab, commit chờ duyệt/quarantine, chưa nhận diện nhân
vật, dữ liệu cũ. Trạng thái chưa rõ không bao giờ tính là đã xong.

- Giá trị: trả lời câu hỏi hằng ngày trong 5 giây, thay cho việc đọc
  popup + dashboard + đoán. Gửi kèm khi báo bug cũng rõ hơn screenshot.
- Rủi ro: thấp nếu chỉ đọc snapshot sẵn có. Lưu ý `AGENTS.md` ghi
  report pipeline cũ đã bị gỡ và không được đưa lại — tích hợp thật cần
  Abigail chốt rõ là thay quyết định đó, và giữ dạng chỉ-đọc, có giới
  hạn, không ghi file lịch sử vô hạn.
- Prototype: `prototype/lane10-ux/daily-report.mjs` (hàm thuần + CLI,
  có test). Chưa nối runtime.

### 2. Panel "Vì sao bot đang làm việc này?" (chỉ đọc)

Một dòng giải thích tại chỗ trong monitor: ai đang giữ lượt (lease
holder), việc nào chờ và chờ vì sao (đã có lý do dạng
`waiting_priority_tier<N>_<file>`), farm đang nghỉ nhường daily còn bao
lâu, sự kiện sắp tới nào đang được giữ chỗ. Thuần hiển thị từ
`00-bot-manager` + `03-timeline` status sẵn có.

- Giá trị: hết cảnh "bot đứng im không hiểu vì sao" — nguyên nhân số một
  của các vòng báo lag/kẹt.
- Rủi ro: thấp (chỉ đọc). Cần làn popup/UI + hạ tầng phối hợp vì đụng
  `monitor-local.cjs`.

### 3. Thẻ sức khoẻ một-nhìn (health card)

Gộp 5 đèn xanh/đỏ: nhận diện nhân vật · build tab = build đĩa ·
pending/quarantine · governor (level/drift, chỉ đo) · lỗi gần nhất.
Hiện các mảnh này nằm ở popup, dashboard và monitor khác nhau.

- Giá trị: sau mỗi lần pull/reload/F5 biết ngay đã đúng bản chưa.
- Rủi ro: thấp, chỉ đọc. Đụng monitor/popup nên cần phối hợp làn UI.

### 4. Đếm ngược sự kiện + nhắc trước giờ (chỉ nhắc, không tự vào)

Từ `03-timeline`: "sự kiện X mở sau 12 phút, đóng sau 42 phút" ngay
trong monitor/dashboard, tuỳ chọn nhắc khi còn N phút. Manual-only
reservations giữ nguyên là nhắc việc, không tự vào — đúng chính sách
hiện tại.

- Giá trị: không lỡ cửa sổ sự kiện ngắn.
- Rủi ro: trung bình nếu làm thông báo hệ thống (spam). Cần Abigail
  chốt: nhắc ở đâu, trước bao lâu, sự kiện nào.

### 5. Preset theo mục tiêu trên dashboard

Ngoài preset Thiên Quan hiện có: "Chỉ daily", "Farm nhẹ (daily vẫn P1)",
"Boss tối", "An toàn tối thiểu". Dashboard đã có cơ chế preset + undo +
bản tốt nên phần UI rẻ; phần khó là danh sách module của từng preset.

- Giá trị: đổi chế độ 1 bấm thay vì gạt từng module trong 123 module.
- Rủi ro: trung bình — preset tắt nhầm module quan trọng là bot đứng.
  Cần Abigail chốt danh sách module từng preset; làn 10 không tự quyết.

### 6. Checklist sau cập nhật

Sau pull: reload extension → F5 tab → sync → build tab khớp build đĩa →
nhận diện nhân vật. Hiển thị dạng checklist tự tick theo dữ liệu thật
(build/pending/actor) thay vì nhớ quy trình.

- Giá trị: giảm vòng "đã pull mà vẫn build cũ".
- Rủi ro: thấp. Gộp chung được với thẻ sức khoẻ (#3).

### 7. Nhắc sao lưu kho quiz

Kho Tầm Tiên Vấn Đạo đã có 321 câu trong IndexedDB của Chrome nhưng file
auto-save `not_connected`. Nhắc nhẹ trong panel quiz + nút xuất JSON
thủ công; không tự ghi file, không tự kết nối.

- Giá trị: mất profile trình duyệt là mất 321 câu đã xác minh.
- Rủi ro: thấp nếu chỉ nhắc/xuất tay. Đụng module 60 (làn event/quiz).

### 8. Thống kê phiên (EXP/giờ, daily xong/phiên, thời gian kẹt)

Hữu ích để biết farm/daily có hiệu quả không, nhưng hiện chưa có nguồn
số liệu đã xác minh cho EXP/giờ và thời gian kẹt theo việc. Không
prototype bằng số bịa; cần làn hạ tầng xác nhận nguồn đo trước.

- Rủi ro: trung bình (đo sai → quyết định sai; thêm chi phí poll).
- Cần Abigail chốt: chỉ số nào đáng đo.

### Không đề xuất

- Tự động vào sự kiện/tự chi tiêu/tự nâng cấp thêm: rủi ro tài khoản,
  ngoài phạm vi UX.
- Guard chặn mới dưới tên "an toàn UX": Abigail đã ra lệnh gỡ guard
  chặn anti-lag, không đưa lại qua cửa sau.
- Dashboard web công khai/điều khiển từ xa: bề mặt tấn công mới, không
  có nhu cầu đã nêu.

## Prototype vòng 1: báo cáo ngày

- `prototype/lane10-ux/daily-report.mjs` — hàm thuần
  `buildDailyReport(snapshot, { now, redact })` + CLI:
  - `node prototype/lane10-ux/daily-report.mjs --demo`
  - `node prototype/lane10-ux/daily-report.mjs snapshot.json --redact`
- `prototype/lane10-ux/daily-report.test.mjs` — test bằng `node --test`,
  không nối vào `npm test` để không đụng file làn khác.
- Schema snapshot ghi trong đầu file prototype. Khi tích hợp (nếu
  Abigail duyệt): adapter chỉ-đọc ghép monitor snapshot + timeline/
  daily status thành schema này, render trong monitor/dashboard.
  Không điều khiển module, không ghi lịch sử, không thêm timer poll mới
  ngoài nhịp refresh sẵn có.

## Prototype vòng 2: panel "vì sao" (đề xuất #2)

- `prototype/lane10-ux/why-panel.mjs` — hàm thuần chỉ-đọc
  `buildWhyPanel(snapshot)` + `explainReason(code)`, CLI `--demo`.
  Bảng dịch lấy từ mã lý do thật trong `esm/modules/*.mjs`
  (`waiting_server_ack`, `waiting_safe_context`, `quest_first_*`,
  `farm_rest`, `user_ui`, `waiting_priority_tier<N>_<file>`, ...).
- Mã lạ hiện nguyên văn + nhãn `[mã lạ]`, lý do cần người xem gắn
  `[cần xem]`; holder giữ lượt quá 10 phút gắn cờ "có thể đang kẹt"
  dạng dấu hiệu, không kết luận. Farm nghỉ còn bao lâu và sự kiện sắp
  tới (manual-only ghi rõ "chỉ nhắc, bot không tự vào") hiện cùng panel.
- Test: `prototype/lane10-ux/why-panel.test.mjs`. Tích hợp thật cần
  làn popup/UI (monitor) + hạ tầng (nguồn holder/waiting) phối hợp;
  làn 10 chỉ giữ prototype + bảng dịch.

## Baseline 2026-12-20: tự động hoá toàn bộ, đo bằng lần chạm giảm được

Abigail chốt: tự động hoá TOÀN BỘ tác vụ, không cần con người can
thiệp. Từ đây mọi đề xuất đo bằng số lần người phải chạm vào bị xoá
(bấm tay, F5, reload, duyệt cập nhật, dọn túi hộ, vào sự kiện hộ, đọc
console chẩn đoán hộ). Xếp hạng lại:

1. **Thẻ sức khoẻ → tự hồi phục** (gộp #3 + #6 cũ): mỗi mục fail có
   hành động bot tự làm; chạm người chỉ còn reload extension/F5/duyệt
   cập nhật. Xoá chạm chẩn đoán sau mỗi lần pull và chạm can thiệp
   khi chết/quarantine/lỗi. Prototype vòng 3 bên dưới đếm số chạm còn
   lại (`touchesRemaining`), đích tiến về 0.
2. **Preset tự động theo ngữ cảnh/lịch** (#5 cũ, nâng hạng): Abigail
   chốt danh sách module một lần, sau đó bot tự đổi chế độ, 0 chạm
   mỗi ngày thay vì gạt tay từng module.
3. **Sao lưu kho quiz tự động** (#7 cũ, nâng hạng): tự xuất file định
   kỳ thay vì nhắc tay; xoá chạm sao lưu + rủi ro mất 321 câu.
4. **Báo cáo ngày + panel "vì sao"** (#1 + #2 cũ, hạ hạng): chỉ giảm
   chạm chẩn đoán, không giảm chạm can thiệp. Prototype đã xong.
5. **Sự kiện tự vào đúng giờ** (#4 cũ, đổi đích): "nhắc trước giờ" là
   phương án thua theo baseline. Lưu ý xung đột: AGENTS.md ghi
   manual-only reservations phải giữ dạng nhắc, không tự vào — cần
   Abigail/làn chính chốt ranh giới này, làn 10 không tự quyết.
6. **Thống kê phiên** (#8 cũ): 0 chạm giảm trực tiếp, xếp cuối.

Baseline không tự gỡ hard policy đã chốt riêng: không chi KNB, 7 hệ
no-touch, không guard chặn anti-lag. Tự động qua các ranh giới đó cần
Abigail nói rõ từng ranh giới.

## Prototype vòng 3: thẻ sức khoẻ đếm lần chạm

- `prototype/lane10-ux/health-card.mjs` — hàm thuần chỉ-đọc
  `buildHealthCard(snapshot)`, CLI `--demo`. Chín mục: dữ liệu mới,
  nhận diện nhân vật, còn sống, build tab khớp đĩa, chờ duyệt,
  quarantine, sync hồ sơ, governor (chỉ đo), lỗi gần nhất.
- Mỗi mục kết luận chủ xử lý: bot tự (chết → tự hồi sinh/chuyển việc,
  quarantine → giữ bản chạy + báo làn sửa, lỗi → tự chuyển việc) hay
  người chạm (chưa nhận diện/build lệch → reload + F5; chờ duyệt →
  DUYET_CAP_NHAT.bat/pull tay). Thiếu dữ liệu = `unknown` + bot tự đọc
  lại, không đoán ổn.
- Test: `prototype/lane10-ux/health-card.test.mjs`. Tích hợp hành động
  tự hồi phục thật thuộc làn hạ tầng/UI; làn 10 giữ logic quyết định.

## Prototype vòng 4: preset tự động theo ngữ cảnh (đề xuất #2 mới)

- `prototype/lane10-ux/auto-preset.mjs` — logic thuần chọn preset
  (`daily`/`farm`/`boss`/`safe`) từ snapshot ngữ cảnh + lý do, CLI
  `--demo`. Chỉ chọn tên preset; danh sách module từng preset do
  Abigail chốt một lần, áp preset dùng cơ chế dashboard sẵn có.
- Luật: chết/túi đầy/chưa nhận diện → `safe` ngay; còn daily hoặc
  việc unknown → `daily` (P1 thắng farm/boss, phủ unknown trước);
  daily xong + cửa sổ boss → `boss`; daily xong → `farm`. Sự kiện
  manual-only sắp đóng không tự vào (chờ chốt ranh giới).
- Chống nhảy qua lại: giữ preset tối thiểu 10 phút trừ ngữ cảnh khẩn.
  Ngữ cảnh thiếu: giữ preset hiện tại, không đoán.
- Chạm xoá: mỗi lần đổi chế độ bằng tay trên dashboard; còn sót một
  lần chốt danh sách module cho 4 preset.

## Prototype vòng 5: xuất log che ID tự động

- `prototype/lane10-ux/redact-log.mjs` — hàm thuần `redactLog(text)`
  + CLI. Che trường định danh analytics (`#account_id`,
  `#distinct_id`, `#device_id`, `gg_id`, token/session/uid...), UUID,
  chuỗi số ≥15 chữ số, email. Giữ nguyên nội dung chẩn đoán: mã lý
  do, panel/scene id, cấp, build ngắn.
- Kiểm chứng trên log live thật (`pasted-text.txt`, chỉ đếm tổng):
  2.453 chỗ được che, 0 long-id/UUID còn sót, 20 dòng
  `quest_first_unknown_remaining_work` giữ nguyên.
- Chạm xoá: xoá tay từng ID mỗi lần gửi log báo bug. Tích hợp: nút
  "Xuất log" trong monitor chạy hàm này trước khi copy/tải; log gốc
  không rời máy.

## Prototype vòng 7: kế hoạch sao lưu kho quiz tự động

- `prototype/lane10-ux/quiz-backup-plan.mjs` — logic thuần quyết
  định sao lưu kho Tầm Tiên Vấn Đạo. Làn 7 đã sửa `connectFile()`
  backfill + `importJSON()` đáp án confirmed mới thay cũ; chạm còn
  sót là bấm chọn file một lần (quyền trình duyệt) và không ai kiểm
  chứng bản sao lưu còn khớp kho.
- Luật: chưa kết nối file → rủi ro cao, đúng 1 chạm người; đã kết
  nối mà chưa có mốc/học thêm ≥10 câu/sao lưu cũ >24 giờ → bot tự
  sao lưu; sao lưu nhiều câu hơn kho → kiểm chứng, không ghi đè;
  khớp + mới → ok, 0 chạm. Tên snapshot `kvpv-quiz-bank-<mốc>-<n>cau.jsonl`,
  append-only.
- Tích hợp thuộc làn event/quiz + UI; làn 10 giữ logic quyết định.

## Prototype vòng 9: tự kiểm chứng sau cập nhật

- `prototype/lane10-ux/update-verify.mjs` — gộp thẻ sức khoẻ với
  build kỳ vọng + bằng chứng daily/queue đang chạy thành một kết
  luận: đạt / chưa đạt / chưa rõ. Chưa rõ không bao giờ tính đạt.
- Xoá chạm tự nhìn console xác nhận build + nhận diện + daily sau
  mỗi lần pull/reload/F5. Tab chạy build cũ là chạm người duy nhất
  còn lại (reload extension + F5); còn việc daily mà không việc nào
  chạy thì bot tự xếp lại hàng đợi P1.

## Cần Abigail chốt (theo thứ tự)

1. Báo cáo ngày có được tích hợp thật không (thay quyết định gỡ report
   pipeline cũ trong AGENTS.md), và hiện ở monitor hay dashboard?
2. Preset theo mục tiêu: danh sách module cho từng preset.
3. Nhắc sự kiện: nhắc ở đâu, trước bao lâu.
4. Thống kê phiên: chỉ số nào đáng đo.
