# Debug tools: Eruda + Chii

Module `KVPV_DEBUG_TOOLS` (trong `esm/modules/43-context-brain.mjs`), mặc định
**TẮT**. Bật/tắt ở panel **⚙ Module** (dòng `DEBUG_TOOLS`); nút Bật/Tắt tất cả
không đụng vào nó. Tắt là gỡ Eruda, đóng socket relay Chii và gỡ thẻ script; phiên Chii trực tiếp (không relay) chỉ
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
4. Websocket tới server loopback đi qua **relay của extension** (live
   25/12/2026: code nạp được nhưng trang Chii vẫn 0 Target vì Chrome
   Local Network Access chặn trang HTTPS mở `ws://127.0.0.1` trực tiếp).
   Module debug shim `WebSocket` cho URL loopback và chuyển frame qua
   content script `edge-addon/chii-relay.js` tới service worker, nơi giữ
   socket thật tới server Chii trên máy — không cần cấp quyền Local
   Network Access cho trang game. Relay phải gắn vào **iframe game**
   `kvpv-tjqy-center.choingay.vn` (nơi bundle/panel chạy), không chỉ
   frame trên cùng `play.choingay.vn/1046`: manifest khai cả hai origin
   với `all_frames: true` (live 25/12/2026 vòng 4, relay chỉ khớp frame
   trên cùng nên ping không gặp nhau, target mở `ws://127.0.0.1` thẳng
   và bị chặn). Cần extension bản mới (tự reload khi
   file trên đĩa đổi) và **tải lại tab game một lần** để content script
   relay được gắn. Tắt `DEBUG_TOOLS` là đóng socket relay thật, không
   cần tải lại trang. Frame relay đi qua DOM CustomEvent, **không** qua
   `window.postMessage`: iframe game log mọi postMessage nhận được
   (`收到数据2：` + payload), nên frame relay từng bị console.log lại,
   Chii bắt console gửi ngược qua relay, game log tiếp — đệ quy vô hạn
   (live 25/12/2026: 3605 frame/7,7MB trong 1,26 giây, console
   116.712 messages, không một dòng log thật). Shim còn chặn frame
   console nào nhắc tới marker relay để cắt vòng lặp nếu game log
   thêm đường khác.
5. Mở trang Chii (`http://localhost:8080` hoặc URL tunnel), chọn tab game,
   bấm inspect để vào DevTools từ xa. Trạng thái trên panel phân biệt rõ:
   `chii:connected_relay` = websocket đã nối thật, target phải hiện;
   `chii:code_loaded_ws_connecting` = code đã nạp, đang nối;
   `chii:ws_failed` kèm `loi:…` = relay không nối được server (kiểm tra
   `npx chii` còn chạy ở cổng 8080);
   `chii:code_loaded_ws_unverified` = không thấy relay (extension cũ,
   tab chưa tải lại, hoặc Chrome giữ extension chờ chấp nhận quyền
   loopback mới) — panel hiện hướng dẫn ngay dưới ô URL: chạy `git pull`
   trong thư mục repo extension, vào `chrome://extensions` kiểm tra cảnh
   báo quyền mới/lỗi đỏ ở extension KVPV (chấp nhận quyền nếu có), tải
   lại extension, tải lại tab game, bật lại `DEBUG_TOOLS`;
   `chii:blocked_or_timeout` = nạp code thất bại hẳn.

Kiểm tra trạng thái: `KVPV_DEBUG_TOOLS.status()` trả
`{enabled, eruda, chii, chiiUrl, error}`.
