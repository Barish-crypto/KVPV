# Bảng bật/tắt module (Abigail 13:18 VN 22/12)

Thiết kế làn 10, làn 6 triển khai UI trong game/dashboard.

- Mở bảng: nút "Module" ở overlay góc trên-trái cạnh Linh Lung/Phù Văn/Thiên Quan, phím tắt đề xuất F9.
- Danh sách 123 module theo lớp, tên dễ hiểu + id, ô tìm kiếm lọc theo tên/id.
- Mỗi dòng: công tắc bật/tắt, trạng thái hiện tại, ghi chú.
- Áp dụng ngay không reload nếu module có start/stop; lưu bền localStorage theo profile/actor, khôi phục khi tải lại.
- Module không hỗ trợ start/stop: công tắc mờ, ghi "chưa hỗ trợ toggle".
- Linh Lung (`17-linh-lung-th`) và Phù Văn (`16-phu-van-th`): manual-overlay-only, bảng không tự bật, ghi rõ chỉ bật bằng overlay.
- Safety/anti-spend (`00-account-policy`, `00-spending-policy`): khóa, không tắt được, ghi lý do.
- Mẫu logic thuần: `prototype/lane10-ux/module-toggle-panel.mjs` + pin test.

Cập nhật 13:49 VN: lọc theo nhóm/lớp bằng chip + Tất cả, đếm module
mỗi nhóm, kết hợp tìm kiếm; giữ toggle/lưu/khóa/manual-only.
Làn 6 đã triển khai bảng, build 37887b228447 đã push theo làn chính;
cách mở ⚙ Module góc trên-phải hoặc F9. Live-unverified trong tab Abigail.

Lọc nhóm đã push build 248d51cb6787. Bảng còn liệt kê global cũ
TQ112-119/V8xx; mục tiêu gộp họ thành module chuẩn, bảng chỉ hiện
module chuẩn (làn 11 kiểm kê). Live-unverified trong tab Abigail.
Làn 6 đã ẩn legacy TQ/V8xx khỏi bảng và thêm Bật hết/Tắt hết theo
nhóm kèm x/y đang bật, bỏ qua safety/manual/unsupported. Làn 11
kiểm kê TQ 7 global còn sống phụ thuộc chéo. Live-unverified.
Trạng thái x/y chỉ đếm module toggle được và áp dụng thành công;
module lỗi start/stop giữ trạng thái cũ và hiện lỗi, không đếm giả.
Phụ thuộc: tắt module nền như Scene phải cảnh báo module phụ thuộc
sẽ không chạy; preset/lịch bật tắt theo giờ là bước sau, không tự
bật manual-only hay tắt safety.
Lưu theo nhân vật, reset mặc định không bật manual-only/tắt safety,
tìm không dấu, ghim module, nhật ký toggle có thời gian/người thao tác.
Đổi nhân vật không mang preset của nhân vật cũ sang.
Import cấu hình hỏng/phụ thuộc vòng tròn: từ chối toàn bộ, giữ cấu
hình cũ, nêu lỗi; import không bật manual-only hay tắt safety.
Tắt module phải dừng timer và nhả lease/job đang giữ; nếu chưa nhả
được hiện đang tắt chờ, không báo đã tắt.
Bật lại khi lease cũ chưa nhả: hủy yêu cầu tắt, giữ một chủ lease,
không chạy hai timer; trạng thái hiện rõ đang tắt chờ/đã bật lại.
Preset của nhân vật khác chỉ áp khi người dùng chọn rõ; mặc định
giữ cấu hình nhân vật hiện tại, hiện tên nhân vật nguồn.
Đang tắt chờ quá 60 giây: hiện lỗi nhả lease, giữ trạng thái chờ,
không tự báo đã tắt và không bật lại ngầm.
Lỗi nhả lease có nút thử nhả lại; thử lại không bật module và
không chạy timer thứ hai, kết quả ghi nhật ký toggle.
Catalog thiếu module: ẩn hàng hỏng nhưng hiện số module chuẩn chưa
nạp được ở chân bảng, không hiện undefined/unsupported.
Trước boss tối, preset Boss không tắt safety/manual-only và hiện
sự kiện kế tiếp; lỡ giờ hiện lỗi, không báo ổn.
Đếm ngược sự kiện dữ liệu cũ hơn 1 phút hiện chưa rõ, không hiện
số đếm giả; safety/manual-only giữ nguyên.
Preset Treo đêm hiện việc kế tiếp và giờ reset 05:00; không tự bật
manual-only, safety khóa, dữ liệu cũ hiện chưa rõ.
Qua reset 05:00 preset Treo đêm chuyển Daily khi còn việc; không
bật manual-only, safety khóa, hiện việc daily kế tiếp.
Daily xong thật mới chuyển Train; còn unknown/blocked hiện lý do,
không báo xong. Safety/manual-only giữ nguyên.
Unknown/blocked hiện lý do và giờ thử lại; quá giờ thử lại mà vẫn
im lặng hiện kẹt, không báo xong/ổn.
Kẹt quá giờ thử lại: hiện hành động tự hồi phục kế tiếp và mốc leo
thang; không im lặng, không bật manual-only/tắt safety.
Esc khi đang gõ tìm kiếm: lần đầu xoá chữ tìm, lần hai đóng bảng;
F9 vẫn mở/đóng, không đổi trạng thái module.
Tooltip nút ⚙ Module khớp hành vi thật: F9 mở/đóng, Esc xoá tìm
rồi đóng; hành vi đổi mà tooltip cũ là lỗi UX.
Đóng bảng trả focus về game; phím gõ sau đó không kẹt trong ô tìm
kiếm ẩn, trạng thái module không đổi.
Enter trong ô tìm chỉ nhảy tới kết quả đầu, không tự toggle; toggle
cần tick rõ để tránh bật/tắt nhầm safety/manual-only.
Xoá chữ tìm giữ nguyên nhóm đang lọc và trạng thái module; chỉ
reset nhóm khi Abigail chọn Tất cả rõ ràng.
Không có module khớp: hiện rõ chữ tìm và nhóm đang lọc, gợi ý xoá
tìm hoặc chọn Tất cả; không hiện vùng trắng im lặng.
Module ghim bị lọc ẩn: hiện số ghim đang ẩn bởi tìm/nhóm, không
làm Abigail tưởng mất ghim; trạng thái module không đổi.
Bỏ ghim chỉ bỏ khỏi đầu danh sách, không tắt module; nhật ký ghi
bỏ ghim riêng với tắt để tránh hiểu nhầm.
Reset mặc định giữ ghim và nhật ký, chỉ xoá trạng thái tắt đã lưu;
không bật manual-only, không tắt safety.
Build tab lệch build mới: bảng hiện đang cập nhật và build đang chạy,
toggle trên bản cũ không lưu đè cấu hình bản mới.
Bật Đánh quái thất bại: tick quay về trạng thái thật, hiện lỗi và
nút thử lại; không lưu trạng thái bật giả.
Thiên Quan không cast: trạng thái hiện lý do positioning/no_ready và
tuổi cast cuối; quá 15 giây không tiến triển hiện kẹt + hành động kế.
Đúng vòng 304/305 mà không cast là lỗi khác positioning: hiện riêng
no_ready/cast cũ, không báo đang chờ vị trí.
Hồi phục Thiên Quan hiện số lần phá positioning và re-arm cast;
số không tăng khi kẹt là dấu hiệu watchdog chưa chạy.
Boss HP đang tụt thật: trạng thái hiện đang tiến triển, watchdog
không cắt/re-arm; HP đứng yên mới tính kẹt.
HP boss đứng yên gần ngưỡng: hiện nguy cơ kẹt/pha khiên và giây còn
lại trước hồi phục, không kết luận kẹt sớm.
Không mục tiêu quá 15 giây: hiện kẹt + việc bot tự nhặt kế tiếp,
không hiện rảnh/ổn.
Thiếu context: hiện đúng trường missing và nguồn cần đọc lại;
không đoán trạng thái, không báo ổn.
Chân bảng hiện độ đủ context theo phần trăm và số trường thiếu;
100% mới ghi đủ, dưới đó liệt kê missing.
Đầu bảng hiện số việc còn lại theo rank và việc kế tiếp; rỗng thật
mới ghi hết việc, unknown ghi chưa rõ.
Danh sách việc chờ hiện tối đa 8 mục kèm +N còn lại; mục ẩn vẫn
đếm trong tổng việc còn lại.
Thiên Quan tự thoát sau khi cast: hiện lý do thoát và tuổi cast cuối;
thoát khi boss còn sống là lỗi, không báo xong lượt.
Dung luyện chờ: hiện riêng guard giữ đồ giá trị, ACK chờ hay cache
cũ; guard giữ hết không báo lỗi dung luyện.
Map 2998/default hiện đúng tên map thường; không gắn nhãn Thiên
Quan hay vòng 305 khi context chưa xác nhận.
Boss Chiến Tuyến hiện chủ entry và lý do chờ; lỡ giờ hiện lỗi,
không báo đã vào khi chưa có bằng chứng scene.
Thí luyện hiện map đã xong/còn lượt trong roster và map kế tiếp;
chưa chạy hết không báo xong ngày.
Cặp acc hiện ai tạo phòng, đang chờ mời hay chờ nhận và chờ bao lâu;
acc chính offline không báo đang chờ mời.
Kho quiz hiện số câu server-confirmed và đã nối file sao lưu chưa;
chưa nối hiện rủi ro mất kho, không báo đã sao lưu.
Đầu bảng hiện build đang chạy và nhân vật; build chưa rõ ghi chưa
rõ, không lấy build đĩa thay build tab.
Catalog chuẩn hiện số module đã nạp trên tổng chuẩn; module chuẩn
chưa nạp đếm ở chân bảng, không hiện hàng undefined.
Chân bảng liệt kê tên module chuẩn chưa nạp, không chỉ số lượng;
tên dài cắt kèm +N.
Nhật ký ghi ghim/bỏ ghim riêng khỏi bật/tắt; bỏ ghim không tắt
module.
Tooltip ghim/bỏ ghim ghi rõ chỉ đổi thứ tự, không bật/tắt module.
Tooltip Bật hết/Tắt hết nêu nhóm áp dụng và loại trừ safety khóa +
Linh Lung/Phù Văn manual-only.
Đính chính 23/12 14:09 VN: Abigail ra lệnh mở khóa hết trong panel;
safety + Linh Lung/Phù Văn bật/tắt được, tooltip bulk không còn ghi
loại trừ khóa/manual-only. Tắt safety/bật Linh Lung-Phù Văn hiện
cảnh báo rủi ro nhưng không khóa lại.
Tooltip preset liệt kê nhóm sẽ bật/tắt sau mở khóa hết; preset
chạm safety/Linh Lung-Phù Văn hiện cảnh báo rủi ro trước khi áp.
Tooltip Về mặc định ghi giữ ghim/nhật ký; reset sau mở khóa hết
hiện trạng thái safety/Linh Lung-Phù Văn sẽ về mặc định nào.
Nhật ký reset hiện “Về mặc định”, không hiện mã nội bộ __reset.
Preset đang áp hiện dấu ✓ trên nút preset; mở lại bảng vẫn thấy
preset nào đang chạy, không đoán từ trạng thái module.
Toggle tay thành công xoá dấu ✓ preset; cấu hình lệch preset không
còn báo đang ở preset đó.
Bật/Tắt hết theo nhóm cũng xoá dấu ✓ preset như toggle lẻ.
Đính chính tối 23/12: Abigail ra lệnh panel về bản đầu, Preset Chỉ
Thiên Quan đã xoá (build e0c9e728e80c đã push); không hiện lại preset
này hay dấu ✓ của nó.
Panel bản đầu chỉ giữ tìm kiếm + toggle áp dụng ngay + lưu trạng
thái; tính năng thêm sau không tự quay lại khi chưa có lệnh mới.
Mount panel không tự áp trạng thái tắt đã lưu lên module đang chạy
thật; tick theo trạng thái thật, tránh tắt ngầm Đánh quái.
Saved-off cũ từ preset đã xoá được dọn một lần; sau đó toggle tay
mới ghi trạng thái mới, không hồi sinh trạng thái cũ.
Panel chỉ hiện module canonical theo nhóm; legacy V/TQ và hàng
undefined không hiện lại sau khi về bản đầu.
Bật/Tắt hết theo nhóm bỏ qua safety khóa và Linh Lung/Phù Văn
manual-only; x/y chỉ đếm module toggle được.
Tắt module dừng timer thật và nhả lease/job; chưa nhả hiện đang
tắt chờ, không báo đã tắt.
Mỗi module hiện đang chạy/rảnh/lỗi + lý do chờ + hành động kế;
thiếu context hiện missing, không đoán ổn.
Trạng thái panel lưu theo nhân vật; đổi nhân vật không mang cấu
hình nhân vật cũ sang.
Về mặc định xoá trạng thái tắt đã lưu, giữ ghim và nhật ký; không
bật manual-only, không tắt safety khóa.
Tìm module không dấu khớp tên tiếng Việt; ghim chỉ đổi thứ tự,
không bật/tắt module.
Nhật ký toggle hiện tên tiếng Việt và thời điểm; ghim/bỏ ghim ghi
riêng khỏi bật/tắt.
Tắt module nền cảnh báo module phụ thuộc sẽ không chạy; huỷ thì
tick bật lại, không lưu trạng thái tắt oan.
Import cấu hình hỏng hoặc phụ thuộc vòng tròn bị từ chối toàn bộ,
giữ cấu hình cũ và nêu lỗi.
Esc khi đang tìm xoá chữ tìm trước, lần hai đóng bảng; F9 mở/đóng
và tooltip khớp hành vi thật.
Mở bảng tự focus ô tìm; đóng bảng trả focus về game, Enter chỉ
nhảy tới kết quả đầu không tự toggle.
Không module khớp hiện rõ chữ tìm và nhóm đang lọc, gợi ý xoá tìm
hoặc chọn Tất cả; xoá tìm giữ nhóm.
Module ghim bị tìm/nhóm lọc ẩn hiện số ghim đang ẩn, không làm
tưởng mất ghim.
Đầu bảng hiện build đang chạy và nhân vật; build chưa rõ ghi chưa
rõ, không lấy build đĩa thay build tab.
Catalog chuẩn hiện số module đã nạp trên tổng chuẩn; module chưa
nạp đếm ở chân bảng, không hiện hàng undefined.
Chân bảng liệt kê tên module chuẩn chưa nạp, không chỉ số lượng;
tên dài cắt kèm +N.
Nhật ký ghi ghim/bỏ ghim riêng khỏi bật/tắt; bỏ ghim không tắt
module.
Tooltip ghim/bỏ ghim ghi rõ chỉ đổi thứ tự, không bật/tắt module.
Xung đột unlock 14:09 23/12 vs manual-only khôi phục 02:12 24/12
chưa được Abigail xác nhận; panel phải hiện trạng thái thật +
cảnh báo rủi ro khi tắt safety/bật Linh Lung-Phù Văn, không tự
khẳng định đã đảo lệnh.
Tooltip preset liệt kê nhóm sẽ bật/tắt; preset chạm safety/Linh
Lung-Phù Văn hiện cảnh báo rủi ro trước khi áp.
Tooltip Về mặc định ghi giữ ghim/nhật ký; reset hiện safety/Linh
Lung-Phù Văn sẽ về mặc định nào.
Nhật ký reset hiện “Về mặc định”, không hiện mã nội bộ __reset.
Preset đang áp hiện dấu ✓ trên nút preset; mở lại bảng vẫn thấy
preset nào đang chạy. Preset Chỉ Thiên Quan đã xoá, không hiện lại.
Toggle tay thành công xoá dấu ✓ preset; cấu hình lệch preset
không còn báo đang ở preset đó.
Bật/Tắt hết theo nhóm cũng xoá dấu ✓ preset như toggle lẻ.
Abigail 24/12: bật tất cả module, thiết lập lại ưu tiên (dung
luyện 1, sự kiện lớn 5, thí luyện 6, popup 10, cast 20, daily 30,
red-dot 35, farm 40); panel hiện rank từng module, không lọc core.
Panel bản đầu chỉ giữ tìm kiếm + toggle áp dụng ngay + lưu trạng
thái; tính năng thêm sau không tự quay lại khi chưa có lệnh mới.
Mount panel không tự áp saved-off lên module đang chạy thật; tick
theo trạng thái thật.
Saved-off cũ dọn một lần; toggle tay sau đó ghi trạng thái mới,
không hồi sinh trạng thái cũ.
Panel chỉ hiện module canonical theo nhóm; legacy V/TQ và hàng
undefined không hiện lại.
Bật/Tắt tất cả theo nhóm (125 module, lệnh 24/12) áp mọi module
toggle được trong nhóm, x/y đếm đúng số toggle được; hàng khóa/
xám mở hết theo lệnh Abigail, overlay Linh Lung/Phù Văn bấm tay
không tự huỷ bởi lệnh mở panel.
Tắt module dừng timer thật và nhả lease/job; chưa nhả xong hiện
đang tắt chờ, không báo đã tắt.
Mỗi module hiện đang chạy/rảnh/lỗi + lý do chờ + hành động kế;
thiếu context hiện missing, không đoán ổn.
Trạng thái panel lưu theo nhân vật; đổi nhân vật không mang cấu
hình nhân vật trước sang.
Về mặc định xoá saved-off, giữ ghim và nhật ký toggle.
Tìm module không dấu; ghim chỉ đổi thứ tự, không bật/tắt module.
