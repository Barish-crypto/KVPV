# Tình huống game phạm vi UX — tự hỏi và giải quyết

1. Planner investigate + dòng tóm tắt dài: cảnh báo bị cắt trần ký
   tự? Giải: chèn ngay sau phần đầu (vòng 69).
2. Hai nhân vật planner khác verdict: digest lấy row đầu có planner;
   nếu lệch nhau thật cần nêu cả hai — chờ dữ liệu monitor.
3. Daily còn + sự kiện manual-only sắp đóng + quiz chưa sao lưu:
   thứ tự hiển thị quiz (chạm thật) trước preset; event nhắc riêng.
4. Build rollback + planner ready: rollback đứng đầu, không bị cắt.
5. Snapshot cũ + mọi thứ ok: health warn dữ liệu cũ, không báo ổn.
6. Linh Lung/Phù Văn manual-overlay-only (Abigail 2026-12-21): không
   bao giờ tự bật/vào, chỉ nhắc; event-plan nhận manualOverlay như
   manualOnly. Rank mới: sự kiện lớn 5 < thí luyện 6 < dung luyện
   túi đầy 7 < popup 10.
7. Phó bản EXP/Thủ Hộ Thủy Tinh/Boss Tinh Thần-Ma Thần: acc chính
   tạo phòng + mời, acc phụ chỉ nhận mời của chính; digest phải nêu
   ai đang chờ mời thay vì báo cả hai rảnh. Thủy Tinh mặc định Chu
   Tước Cảnh (suy từ thứ tự client, chưa verify live).
8. Lời mời người lạ đến trước lời mời acc chính: chỉ xét mời từ acc
   chính đã cấu hình (làn 19 vòng 87), digest không báo chờ mời lạ.
9. Popup thông báo khi vào boss cặp: OK cả hai acc, nhưng nội dung
   tiêu KNB vẫn chặn; digest không báo popup thường là lỗi.
10. Leader cặp offline giữa phiên: giữ pending, digest nêu leader
    offline thay vì báo phiên xong (làn 12 vòng 92).
11. Khởi động lại với trạng thái dở dang: unknown không báo xong,
    pending cũ phải park hoặc verify lại trước khi gửi tiếp.
12. Qua mốc reset 05:00 VN giữa phiên: daily cũ không tính xong
    cho ngày mới, đếm ngược reset phải nhảy sang ngày kế.
    Audit mã lý do vòng 87: 503/503 trên clone local (behind
    origin), cần rà lại sau tích hợp.
    Kiểm chứng vòng 88: 04:59 còn 1 phút, 05:01 còn 23 giờ 59 phút.
13. Chết giữa boss cặp Tinh Thần/Ma Thần: digest nêu acc chết,
    acc còn lại không báo xong phiên.
14. Boss hồi sinh trong lúc nghỉ farm dài: cửa sổ boss mở thì
    preset boss, không ngủ qua lượt; ETA boss là tín hiệu yếu
    không kéo farm đang tiến triển.
    Nghỉ farm căn theo ETA boss, sàn 60 giây (làn 8 vòng 15).
15. Túi đầy giữa boss cặp: dung luyện rank 7 tại chỗ, không rời
    bãi/phòng, không cắt boss HP đang tụt.
    Guard giá trị vật phẩm vẫn giữ, không dung luyện đồ giá trị.

Tổng kết gần 100 vòng: 12 module prototype, 7 tài liệu, 15 tình
huống, gói tích hợp 12 entry/22 export, test prototype xanh.
16. Mất kết nối giữa sự kiện lớn: safety rank 0 thắng, tự reconnect
    rồi mới xét việc còn hạn.
17. Popup timed rank 10 chen thí luyện rank 6 đang vào scene:
    thí luyện giữ scene, popup chờ; chỉ big event rank 5 chen được.
18. Red-dot rank 35 giữ ui khi daily rank 30 tới: daily thắng,
    red-dot chờ, không cướp lại.
19. Cast rank 20 giữa dung luyện rank 7: dung luyện xong type
    đang ACK mới cast, không chen gửi type thứ hai.
20. Supervisor rank 45 chen misc rank 50 giữ cast: misc unknown
    không chặn band thật.
21. Hai job cùng rank tranh scene: ai tới trước giữ tới khi nhả,
    không nhảy qua lại.
22. Lease hết hạn giữa vào scene: peer rank thấp vào ngay, holder cũ
    nhả muộn không rớt lease peer (generation fencing).
23. Manual-only Linh Lung/Phù Văn EV cao: vẫn excluded, không vào
    plan/next, manual-only thắng planner.
24. Safety chặn job rank 5 tốn kém: job bị excluded khỏi next,
    không tiêu KNB.
25. Hai tab báo trùng source:id: gộp deadline chặt hơn và EV thật,
    không bỏ bản sau.
26. Job đã đóng cửa sổ EV cao: hạ rank 50 trừ safety, không chặn
    daily còn cứu được.
27. Gap-fill trước sự kiện lớn: job rank thấp xong trước giờ mở
    lấp khoảng trống, sự kiện vẫn bắt đầu đúng giờ.
    Filler dài hơn gap kể cả travel thì không dùng.
28. Filler chọn rank chặt hơn: red-dot 35 thắng farm 40 dù EV farm cao.
29. Live 22/12: kẹt map lạ 2616 và Thiên Quan 3/3 không tự vào,
    digest phải nêu unknown map + stack đủ mà chưa vào.
30. Movement flap hai owner bằng ưu tiên: hysteresis giữ owner hiện
    tại, digest nêu đi qua lại trong thành là kẹt chứ không phải chạy việc.
    Nếu owner gọi moveTo trực tiếp bỏ dispatcher, hysteresis không cứu.
31. Boss tối bị night_pause/untimed_window chặn: boss miễn cửa sổ
    05-17h, dispatch trước train, digest nêu lỡ boss là lỗi.
32. Map thường không mục tiêu quá 15 giây: digest nêu idle kẹt,
    bot phải nhặt việc mới.
33. Watchdog treo không heal: không tiến triển quá 60 giây mà không
    lý do stall là watchdog không bắn, digest nêu kẹt.
34. Boss Chiến Tuyến lỡ giờ tối: digest nêu lỡ sự kiện, không báo ổn.
35. Thí luyện panel mở còn lượt mà không vào: lỗi, cap cooldown 15
    phút và cướp scene lease việc thường.
36. Thí luyện phải chạy mọi map roster còn lượt, không chỉ 2-3 map;
    digest nêu map còn lượt bị bỏ sót.
