# Debug tools: Eruda + Chii

Module `KVPV_DEBUG_TOOLS` (trong `esm/modules/43-context-brain.mjs`), mặc định
**TẮT**. Bật/tắt ở panel **⚙ Module** (dòng `DEBUG_TOOLS`); nút Bật/Tắt tất cả
không đụng vào nó. Tắt là gỡ Eruda và thẻ script Chii; phiên Chii đang nối chỉ
đóng hẳn khi tải lại trang.

Cả hai đều MIT: [Eruda](https://github.com/liriliri/eruda) (console trong tab
game, nạp bản ghim `eruda@3.4.3` từ jsDelivr khi bật) và
[Chii](https://github.com/liriliri/chii) (remote DevTools, thay console-relay).

## Bật Eruda

Bấm ⚙ Module → tick `DEBUG_TOOLS`. Nút Eruda hiện trong tab game; bấm vào để
xem console/network/storage. Bỏ tick là gỡ. Dòng `DEBUG_TOOLS` hiện trạng
thái `eruda:… chii:…` và có ô nhập Chii URL ngay dưới, dán URL tunnel vào đó
là đủ, không cần mở console.

## Nối Chii (Muse đọc console live)

1. Chạy server Chii ở máy của Muse (hoặc máy bất kỳ tới được từ tab game):

   ```bash
   npx chii start -p 8080
   ```

2. Nếu server không nằm trên chính máy chạy game, mở tunnel HTTPS tới cổng
   8080.
3. Trong panel ⚙ Module, dán URL server vào ô Chii URL dưới dòng
   `DEBUG_TOOLS` (mặc định `http://127.0.0.1:8080/target.js` khi server chạy
   cùng máy với game), rồi tick `DEBUG_TOOLS`. Code target nạp từ jsDelivr
   HTTPS (`chii@1.15.5/public/target.js`) vì trang game HTTPS chặn script
   `http://127.0.0.1` trực tiếp (CSP/private-network, gặp live 25/12/2026:
   Eruda qua CDN chạy, Chii kẹt `loading`, trang Chii báo 0 Target);
   `window.ChiiServerUrl` trỏ websocket về server đã cấu hình. Đổi URL lúc
   đang bật sẽ nạp lại Chii target.

   URL được lưu ở `localStorage` khóa `kvpv_debug_chii_url`.
4. Mở trang Chii (`http://localhost:8080` hoặc URL tunnel), chọn tab game,
   bấm inspect để vào DevTools từ xa. Trạng thái `chii:on_check_target_list`
   nghĩa là code target đã nạp; nếu trang Chii vẫn 0 Target thì websocket
   tới server bị chặn (quyền local-network của Chrome) hoặc server chưa
   chạy. `chii:blocked_or_timeout` kèm `loi:…` trên panel là nạp code thất
   bại hẳn.

Kiểm tra trạng thái: `KVPV_DEBUG_TOOLS.status()` trả
`{enabled, eruda, chii, chiiUrl, error}`.
