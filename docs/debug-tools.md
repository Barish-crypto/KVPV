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
xem console/network/storage. Bỏ tick là gỡ.

## Nối Chii (Muse đọc console live)

1. Chạy server Chii ở máy của Muse (hoặc máy bất kỳ tới được từ tab game):

   ```bash
   npx chii start -p 8080
   ```

2. Nếu server không nằm trên chính máy chạy game, mở tunnel HTTPS tới cổng
   8080 (trang game HTTPS sẽ chặn script HTTP thường, trừ `127.0.0.1`).
3. Trong console tab game, trỏ bot tới server rồi bật debug:

   ```js
   KVPV_DEBUG_TOOLS.configure({chiiUrl:'https://<tunnel>/target.js'})
   KVPV_DEBUG_TOOLS.start()
   ```

   URL được lưu ở `localStorage` khóa `kvpv_debug_chii_url`; mặc định
   `http://127.0.0.1:8080/target.js` khi server chạy cùng máy với game.
4. Mở trang Chii (`http://localhost:8080` hoặc URL tunnel), chọn tab game,
   bấm inspect để vào DevTools từ xa.

Kiểm tra trạng thái: `KVPV_DEBUG_TOOLS.status()` trả
`{enabled, eruda, chii, chiiUrl, error}`.
