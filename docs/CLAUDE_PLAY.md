# Claude Play — cho Muse điều khiển game KVPV qua bridge

Bridge (`bridge/server.cjs`) là một server nhỏ chạy trên máy của bạn. Nó nhận
lệnh từ Muse (qua mạng riêng Tailscale) và chuyển thành thao tác trong phiên
game bạn đã tự đăng nhập. Bạn luôn là người mở/tắt bridge: **đóng cửa sổ
`BAT_CLAUDE_PLAY.bat` là bridge tắt ngay**, Muse không tự bật lại được.

Nguyên tắc an toàn cố định của bridge:

- **Bạn tự đăng nhập game.** Muse không nhận mật khẩu/OTP và không đăng nhập thay bạn.
- **Không có lệnh tiêu KNB hay vé epic** trong bridge.
- **Một phiên gắn với một nhân vật (actor).** Muốn đổi nhân vật thì kết thúc phiên, đăng nhập nhân vật khác rồi bắt đầu phiên mới.
- **Click thô (raw input) tắt mặc định** — xem mục riêng bên dưới.
- Mất heartbeat quá 2 phút, bridge tự `all_off` và khoá phiên (watchdog).

## 1. Cài Tailscale trên 2 máy (làm một lần)

Tailscale tạo mạng riêng (tailnet) giữa máy của bạn và máy chạy Muse, để
bridge không phải mở ra internet.

1. Máy của bạn (Windows, máy chơi game): cài Tailscale từ
   <https://tailscale.com/download>, đăng nhập tài khoản Tailscale của bạn,
   bật kết nối. Ghi lại tên máy trong tailnet (ví dụ `user-pc`) và IP
   Tailscale dạng `100.x.x.x` (xem trong app Tailscale hoặc lệnh
   `tailscale ip -4`).
2. Máy chạy Muse: cài Tailscale, đăng nhập **cùng một tailnet**, ghi lại tên
   máy của node Muse (ví dụ `muse-pc`).
3. Kiểm tra hai máy thấy nhau: từ máy Muse chạy `tailscale ping user-pc`
   (thay bằng tên máy thật của bạn).

> Tên `user-pc` và `muse-pc` trong tài liệu này chỉ là ví dụ — **hãy thay
> bằng tên máy thật trong tailnet của bạn** ở mọi chỗ, đặc biệt là ACL dưới đây.

## 2. ACL mẫu: chỉ cho node Muse vào cổng 3940

Policy mặc định của Tailscale cho phép mọi thiết bị trong tailnet kết nối
nhau. Hãy thu hẹp lại để chỉ node Muse chạm được tới bridge. Vào
<https://login.tailscale.com/admin/acls> và dùng policy dạng:

```json
{
  "acls": [
    { "action": "accept", "src": ["muse-pc"], "dst": ["user-pc:3940"] }
  ]
}
```

- Thay `muse-pc` bằng tên node Muse, `user-pc` bằng tên máy chơi game của bạn.
- Nếu tailnet còn dùng cho việc khác, thêm các rule cần thiết vào cùng danh
  sách `acls`, nhưng **đừng để rule cho phép tất cả** (`"src": ["*"]`,
  `"dst": ["*:*"]`) — có rule đó thì việc giới hạn cổng 3940 vô nghĩa.
- ACL là lớp bảo vệ mạng; token (mục 4) là lớp bảo vệ thứ hai. Cần cả hai.

## 3. Bật bridge từng bước

1. Mở game, **tự đăng nhập và vào đúng nhân vật** sẽ chơi trong phiên này.
2. Double-click `BAT_CLAUDE_PLAY.bat` ở gốc repo KVPV.
3. Chọn chế độ kết nối:
   - `1` (mặc định, loopback): bridge chỉ nghe trên `127.0.0.1:3940` — dùng
     khi Muse chạy ngay trên máy này. Máy khác không vào được.
   - `2` (tailnet): bridge nghe trên IP Tailscale của máy (dạng `100.x`),
     cổng `3940` — dùng khi Muse ở máy khác qua Tailscale. BAT tự đặt
     `KVPV_BRIDGE_TAILNET=1` để server dò IP `100.64.0.0/10`.
4. Để cửa sổ BAT mở trong suốt phiên. Cửa sổ đó là nút dừng (mục 6).

Muốn chạy tay thay vì BAT (ví dụ để đặt biến môi trường riêng):

```bat
rem Loopback (mac dinh)
node bridge\server.cjs

rem Tailnet, tu do IP 100.x
set KVPV_BRIDGE_TAILNET=1
node bridge\server.cjs

rem Tailnet, chi dinh thang IP
set KVPV_BRIDGE_BIND=100.x.x.x
node bridge\server.cjs
```

`KVPV_BRIDGE_BIND` chỉ nhận IP tailnet `100.x` (hoặc loopback); đừng bind
`0.0.0.0` — bridge không được phép nghe trên mọi card mạng/LAN/internet.

## 4. Token: đưa cho Muse qua chat

- Lần chạy đầu tiên, server tạo bearer token ngẫu nhiên 32 byte, lưu ở
  `.kvpv-live/bridge-token.txt` và **in ra đúng một lần** trong cửa sổ BAT.
  Các lần chạy sau server dùng lại token đó và không in nữa.
- Copy token đó và **gửi cho Muse trong chat**, kèm tên máy/IP tailnet của
  máy chơi game (ví dụ: "bridge bật ở `user-pc:3940`, token là …"). Muse
  dùng token làm `Authorization: Bearer <token>` cho mọi lệnh.
- Chỉ gửi token trong chat riêng với Muse. Không dán token vào file trong
  repo, issue, PR, hay bất kỳ nơi công khai nào.
- Quên mất token đã in? Mở `.kvpv-live/bridge-token.txt` trên máy của bạn để
  xem lại, hoặc rotate token mới (mục 7).

## 5. Bắt đầu phiên chơi

1. Bạn: đăng nhập game, vào nhân vật, bật bridge ở chế độ tailnet (mục 3),
   gửi token + địa chỉ bridge cho Muse (mục 4).
2. Nói rõ mục tiêu và giới hạn của phiên (ví dụ: "làm nhiệm vụ ngày, đánh
   boss yếu nhất, không tiêu KNB/vé epic, chơi khoảng 30 phút").
3. Muse kết nối, kiểm tra trạng thái phiên và nhân vật hiện tại trước khi
   ra lệnh. Phiên gắn với nhân vật đó cho tới khi kết thúc.
4. Trong phiên, bạn có thể chen vào bất cứ lúc nào: ra lệnh dừng trong chat,
   hoặc dùng một trong ba lớp nút dừng ở mục 6.

## 6. Nút dừng 3 lớp

Từ mạnh nhất tới tự động nhất:

1. **Đóng cửa sổ `BAT_CLAUDE_PLAY.bat`** (hoặc `Ctrl+C` trong cửa sổ đó):
   bridge tắt hẳn, Muse mất kết nối ngay. Đây là nút dừng chính của bạn —
   không cần hỏi ai.
2. **Emergency stop:** `POST /api/stop-all` (kèm token) ra lệnh dừng mọi
   thao tác đang chạy mà không tắt bridge. Muse gọi khi bạn bảo "dừng", bạn
   cũng tự gọi được nếu cần.
3. **Watchdog tự động:** nếu Muse mất heartbeat quá 2 phút (mất mạng, treo,
   đóng chat…), bridge tự `all_off` và khoá phiên. Nhân vật không bị bỏ mặc
   trong trạng thái đang tự đánh.

## 7. Rotate token

Rotate khi nghi token lộ, khi đổi máy Muse, hoặc định kỳ cho chắc:

1. Đóng cửa sổ BAT để tắt bridge.
2. Trong thư mục gốc repo, chạy:

   ```bat
   node bridge\server.cjs rotate-token
   ```

3. Token cũ vô hiệu ngay; token mới được in ra một lần. Gửi token mới cho
   Muse qua chat như mục 4 rồi bật lại bridge.

## 8. Click thô (raw input): tắt mặc định

Mặc định bridge chỉ nhận các lệnh có cấu trúc (đi, đánh boss, làm nhiệm vụ…),
không nhận click chuột/phím thô vào game. Đây là chủ đích: click thô dễ
click nhầm vào nút tiêu tài nguyên và khó kiểm soát.

Chỉ khi thật cần và Muse yêu cầu rõ ràng, mới bật bằng biến môi trường
trước khi chạy server (BAT không bật sẵn):

```bat
set KVPV_BRIDGE_RAW_INPUT=1
node bridge\server.cjs
```

Bật click thô thì nên ngồi cạnh máy trong suốt phiên và tắt bridge ngay khi xong.

## 9. Rủi ro cần biết

- **Điều khoản game (ToS) / ban tài khoản:** cho AI điều khiển nhân vật là
  automation. Nhà phát hành có thể coi đây là vi phạm điều khoản và khoá tài
  khoản, kể cả khi bridge không tiêu KNB/vé epic. Bridge giảm rủi ro thao
  tác nhầm, không giảm rủi ro bị phát hiện. Bạn tự chịu rủi ro này khi bật bridge.
- **Token lộ = mất quyền điều khiển khi bridge đang bật:** ai có token và
  vào được tailnet (hoặc ngồi ngay máy bạn ở chế độ loopback) đều ra lệnh
  được cho nhân vật đang đăng nhập, với đúng quyền của bridge. Nếu nghi lộ:
  đóng cửa sổ BAT ngay, rotate token (mục 7), kiểm tra danh sách thiết bị
  trong tailnet và ACL (mục 2) xem có thiết bị lạ không.
- **Không commit dữ liệu phiên:** token nằm trong `.kvpv-live/` (đã có trong
  `.gitignore`), nhưng trace log và screenshot của phiên thì không tự được
  bảo vệ. Không commit token, trace hay screenshot lên GitHub; kiểm tra
  `git status` trước khi commit/push, nhất là sau một phiên chơi.

## 10. Việc còn nợ: `kvpv-accounts.local.bat`

Ngoài bridge, launcher Edge vẫn cần file cấu hình tài khoản local mà bạn chưa
tạo. Làm một lần:

1. Copy `kvpv-accounts.example.bat` thành `kvpv-accounts.local.bat` (cùng
   thư mục gốc repo).
2. Điền `gg_id` của 2 tài khoản vào file local (lấy từ URL game khi đã đăng
   nhập, phần `gg_id=...`).
3. File `kvpv-accounts.local.bat` đã nằm trong `.gitignore` nên không bị đẩy
   lên GitHub. Tuyệt đối không điền `gg_id` thật vào file example.
