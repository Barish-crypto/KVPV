# Tự cập nhật code vào game

> **Đã ngừng dùng (26/11/2026):** luồng watcher `live/start.ps1` + `live/watch.cjs` đã bị xóa. `BAT_TU_CAP_NHAT.bat` giờ chỉ in hướng dẫn, không khởi động gì. Cách hiện tại: cài native host (`CAI_DONG_BO_EDGE.bat` hoặc `CAI_DONG_BO_CHROME.bat`), bật đồng bộ tab trong tiện ích; Native Host sẽ đẩy bundle mới mỗi lần build. GitHub auto-sync dùng `CAI_GITHUB_AUTO_SYNC.bat`. Phần dưới chỉ còn giá trị lịch sử.

1. Chạy `BAT_TU_CAP_NHAT.bat` trong thư mục dự án.
2. Đăng nhập game trong cửa sổ Chrome riêng vừa mở. Acc chính và clone dùng tab/cửa sổ game riêng.
3. Giữ bộ theo dõi chạy nền. Mỗi lần sửa và lưu module ESM trong `esm/modules/`, nó tự build, xác thực artifact và nạp bản mới vào các game-frame đang đăng nhập. Không copy/paste, Snippet, F5 hay reload extension.

Việc cập nhật diễn ra sau vài giây khi build và xác thực artifact thành công, đồng thời game sẵn sàng. Lỗi cú pháp/build/xác thực không thay bản đang chạy; sửa lỗi và lưu nguồn sẽ tự xử lý lại. Nhân vật chết sẽ chờ hồi sinh trước khi cập nhật. Đừng sửa trực tiếp file FULL được sinh tự động.

Cửa sổ riêng dùng profile `.kvpv-live/browser-profile` và cổng debugging chỉ trên máy (127.0.0.1). Không sao chép cookie từ Chrome thường. Chrome yêu cầu profile riêng cho remote debugging. Đăng nhập được giữ trong profile này cho những lần mở sau. Không cần mở DevTools.

Xem kết quả nạp trong `.kvpv-live/watcher.log`: `BUILD READY` rồi `LOADED … actor …`.

Muốn dừng đồng bộ, chạy `TAT_TU_CAP_NHAT.bat`. Chỉ tắt bộ theo dõi; code đã nạp và game vẫn tiếp tục chạy. Để mở lại cửa sổ chuyên dụng sau khi đã đóng, dừng rồi bật bộ theo dõi lại.

Chuyển hẳn nhân vật trong cùng một game-frame vẫn bị khóa như FULL; mở tab game mới cho account khác. Không cần cài tiện ích trình duyệt.

Mọi mã chạy từ thư mục máy này; không cần thuê server hoặc API AI để duy trì đồng bộ. Chỉ thay đổi file đã lưu ở đúng dự án này mới được đồng bộ.
