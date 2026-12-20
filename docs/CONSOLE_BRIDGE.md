# Console bridge — Muse đọc console ingame

Abigail (2026-12-20): "setup extension sao cho khi mở extension là Muse ở
đây vẫn check được console ingame". Không cần mở DevTools, không cần dán
log vào chat nữa.

## Đường đi

```
Tab game (+ iframe game)
  │  chrome.debugger (CDP) — extension đã gắn sẵn để đồng bộ
  │  Runtime.consoleAPICalled · Runtime.exceptionThrown · Log.entryAdded
  ▼
edge-addon/background.js + console-bridge.js
  │  format + giới hạn (text ≤600 ký tự, gộp dòng trùng trong 1s,
  │  buffer 1000, batch 50/giây) → native messaging {type:'consoleLog'}
  ▼
edge-addon/native/host.cjs → live/console-log.cjs
  │  validate + scrub token/session, ghi .kvpv-live/console.jsonl
  │  (xoay vòng ở 5 MB → console.jsonl.old)
  ▼
bridge/server.cjs  GET /api/console?since=<ms>&limit=200&level=error
     (bearer token + tailnet/loopback như mọi route bridge)
  ▼
Muse đọc trực tiếp
```

Bắt được: mọi `console.log/warn/error/...` của game và của bot
(`[KVPV CONTEXT]`, `[KVPV ATTR]`, ...), exception chưa bắt
(`window.onerror` tương đương qua CDP), và log trình duyệt/mạng
(`Log.entryAdded`: load fail, CSP...). Không bắt được log trước khi
extension gắn vào tab, và object lồng sâu chỉ hiện preview CDP gửi kèm
(không evaluate thêm trong trang).

## Setup 1 lần (Abigail)

1. `git pull` trong thư mục KVPV trên máy Windows.
2. Mở `chrome://extensions` → Reload extension KVPV (bản này đổi
   `background.js` nên phải reload; các lần sau extension tự reload khi
   file trên đĩa đổi).
3. Mở tab game, bấm extension → đồng bộ/gắn tab như thường. Từ lúc gắn,
   console tự chảy về `.kvpv-live\console.jsonl` — kiểm tra nhanh bằng
   cách mở file đó, phải thấy dòng mới mỗi vài giây.
   - Nếu popup báo native host chưa kết nối: chạy
     `edge-addon\native\install.ps1` một lần (đăng ký native host cho
     Chrome/Edge của user hiện tại), rồi Reload extension.
4. Để Muse ở xa đọc được, **không cần Tailscale** (Abigail từ chối cài
   2026-12-20): chạy relay console-only + SSH tunnel có sẵn trên Windows:
   `powershell -ExecutionPolicy Bypass -File bridge\console-relay.ps1`
   Script mở bridge relay ở `127.0.0.1:3941` (chỉ phục vụ
   `GET /api/console`, token relay riêng ở `.kvpv-live\relay-token.txt`,
   không phải token điều khiển) và tunnel `localhost.run` cho URL
   `https://....lhr.life`. Gửi Muse URL đó + token relay in ở cửa sổ
   relay. Muse gọi `GET https://....lhr.life/api/console` với
   `Authorization: Bearer <token relay>` — mở URL trần trong trình duyệt
   sẽ ra `bad_token` là đúng, vì thiếu header Authorization.
   - Lộ URL/token relay cũng chỉ đọc được console đã scrub, không điều
     khiển được game; đóng cửa sổ tunnel/relay là cắt. Muốn đổi token:
     xoá `.kvpv-live\relay-token.txt` rồi chạy lại relay.
   - Token bridge điều khiển đã từng gửi qua chat thì rotate:
     `node bridge/server.cjs rotate-token`.
   - Không chạy relay thì log vẫn nằm ở `.kvpv-live\console.jsonl` trên
     máy Abigail; Muse chỉ đọc từ xa được khi relay đang chạy.

## Giới hạn

- Chỉ tab đã gắn extension mới có log; đóng tab/ngắt đồng bộ là dừng.
- Dòng trùng lặp trong 1 giây gộp thành một dòng `repeat: n`; buffer
  1000 dòng khi native host ngắt, quá thì bỏ dòng cũ nhất (popup hiện
  `consoleBridge.dropped`).
- Text cắt ở 600 ký tự; token/session trong URL bị scrub trước khi ghi.
- Đây là đường đọc một chiều: không có route nào chạy code trong trang.
