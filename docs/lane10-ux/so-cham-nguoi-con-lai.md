# Sổ chạm người còn lại — tổng kết vòng 50 (2026-12-21)

Theo bằng chứng hiện tại, chạm người còn lại xếp theo tần suất:

1. **Sự kiện manual-only**: bot chỉ nhắc, người tự vào — chờ Abigail
   chốt baseline có ghi đè ranh giới manual-only không.
2. **Kho quiz chưa kết nối file**: đúng 1 chạm chọn file (quyền
   trình duyệt), sau đó sao lưu tự động 0 chạm.
3. **Hệ nhận miễn phí chưa phủ**: SaveDesk, đổi lễ hội, mini-game
   task reward, festival login reward — mỗi hệ là chạm lặp lại
   tới khi làn chủ kiểm chứng ACK và code.
4. **Xem quảng cáo video**: client có `getSurplusWacthVideoCount`,
   `oneKeyGetVideoReward`, `onWatchVideoAdvertisementEnd` — xoá
   được nhiều chạm nhưng rủi ro chính sách quảng cáo/tài khoản;
   chỉ triển khai khi Abigail quyết riêng.
5. Đã xoá khỏi sổ: reload extension/F5/duyệt cập nhật (auto-update
   + watchdog, vòng 46–47), điểm danh miễn phí (module 89), quà 7
   ngày (01-red-dot phủ một phần).

Prototype làn 10: 11 module quyết định trên snapshot chung, test
71/71, phủ mã lý do tĩnh 503/503. Chờ tích hợp: bản vá monitor
(che ID khi xuất + 8 trường + digest một dòng).

## Rà vòng 53: event-plan theo chuỗi tối

Chuỗi sự kiện tối đã kiểm chứng (19:45 Vinh Dự → 20:00 Kiếm Khiếu
→ 20:30 Tu La → 20:45 Hồng Hoang → 21:00 Thiên Thể → 21:30 BOSS
Chiến Tuyến) cách nhau ≥15 phút; nhắc manual-only trước 10 phút
của event-plan không chồng sự kiện trước. Lưu ý tích hợp: event
thiếu `autoEnterAllowed` bị tính remind/chạm người — monitor xuất
events phải kèm cờ này từ lịch làn 7, nếu không sổ chạm phồng giả.

## Cổng planner live (cập nhật vòng 64)

Planner làn 21 chỉ bàn bật live khi đủ: ≥20 mẫu hiệu dụng, ≥10 mẫu
sai số, MAE ≤5 phút, EV dương, streak đạt cổng ≥3 phút, độ tin
Wilson ≥50%. Thiếu bất kỳ điều kiện nào thì giữ shadow và digest
nêu rõ thiếu gì; không hứa trọn khi chưa verify live.

Planner hiện là consumer live có giới hạn (lệnh Abigail 20:40 VN
2026-12-21): EV âm thì fallback thứ tự cũ, không sender thứ hai,
không chiếm quyền module chủ, luật cứng/tier vẫn thắng. Thẻ sức
khoẻ coi investigate là cảnh báo bot tự xử lý, không tính chạm người.
