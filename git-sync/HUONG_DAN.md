# KVPV: ChatGPT → GitHub → Windows → Extension

Mục đích: sau khi người dùng **thiết lập một lần**, mỗi bản sửa mã nguồn được **commit/push lên `main`** sẽ được phát hiện sau khoảng 60 giây và **chờ phê duyệt**; chỉ sau khi bạn phê duyệt commit đó, máy mới merge, build, xác thực FULL/manifest rồi nạp vào game. Không cần tải ZIP hoặc copy FULL mỗi lần.

## Giới hạn quan trọng

ChatGPT trong cuộc trò chuyện thông thường **không có quyền sửa ổ C hay push GitHub** nếu người dùng chưa kết nối/cho phép. Với GitHub connector (hoặc ChatGPT Work có quyền repo), yêu cầu sửa nguồn và push commit vào nhánh đã chọn. Không thể tự động chuyển các file chỉ xuất hiện dưới dạng link `sandbox:` vào Windows.

## Thiết lập MỘT LẦN

1. Giải nén bộ KVPV vào một thư mục riêng trên Windows, chạy `CAI_DONG_BO_EDGE.bat` / `CAI_DONG_BO_CHROME.bat` như trước. Gắn tab game bằng popup extension.
2. Tạo một **GitHub repository PRIVATE** và đẩy bộ nguồn lên đó. Kiểm tra không chứa cookie, token, `.kvpv-live`, profile trình duyệt hoặc tài khoản. `.gitignore` trong gói đã loại các dữ liệu phổ biến, nhưng cần tự kiểm tra trước khi push.
3. Mở PowerShell tại thư mục dự án (thay `YOUR_PRIVATE_REPO_URL` bằng URL thật):

   ```powershell
   git init -b main
   git remote add origin YOUR_PRIVATE_REPO_URL
   git add .
   git commit -m "Initial KVPV source and extension"
   git push -u origin main
   ```

   Nếu thư mục đã có `.git` thì bỏ `git init`; nếu có `origin` rồi thì bỏ `remote add`. Không dùng `--force` với repo đã có dữ liệu. Phải xác nhận bạn đang đẩy lên đúng repo riêng và đã xem danh sách file bằng `git status`.
4. Chạy `CAI_GITHUB_AUTO_SYNC.bat` một lần. Nó kiểm tra remote đúng `Barish-crypto/KVPV` + nhánh `main` track `origin/main`, tạo lối khởi động cùng Windows (Startup folder) và chạy bộ đồng bộ nền ngay lập tức.
5. Trong ChatGPT Work/GitHub connector, cho phép cập nhật đúng repo/nhánh này. Sau này chỉ cần yêu cầu sửa `src/...` và **push commit**; máy tự pull, Native Host tự build và xác thực artifact trước khi cập nhật bản FULL trong game.

## Xem trạng thái

- `.kvpv-live/git-auto-sync-status.json`: lỗi/commit mới nhất.
- `.kvpv-live/pending-update.json`: commit đang chờ phê duyệt (nếu có).
- `.kvpv-live/git-auto-sync.log`: lịch sử đồng bộ.
- `MANIFEST.json`: build hiện tại.
- Popup extension: thông báo Native Host.

## Phê duyệt cập nhật

Mặc định **không tự chạy code mới**: cả hai đường cập nhật (git-sync poll 60 giây và Native Host check 5 phút, dùng chung một lock) chỉ fetch rồi ghi commit chờ vào `.kvpv-live/pending-update.json`, trạng thái `pending_approval`. Cách phê duyệt một commit cụ thể:

Chạy **`DUYET_CAP_NHAT.bat`** ở thư mục gốc KVPV (hoặc `npm run approve-update`): nó hiện commit đang chờ (mã, nội dung, thời gian), hỏi xác nhận, bấm `y` là duyệt. Máy tự merge + build + nạp bản mới ở lượt kiểm tra kế tiếp (tối đa ~60 giây với git-sync).

Phê duyệt chỉ áp dụng cho đúng commit đó; commit tiếp theo lại chờ phê duyệt mới. Muốn quay lại tự động hoàn toàn như cũ — code mới tự build/chạy không hỏi, tài khoản GitHub bị chiếm là máy chạy code của kẻ tấn công — đặt biến môi trường người dùng `KVPV_UPDATE_AUTO=1` (`setx KVPV_UPDATE_AUTO 1`) rồi đăng nhập lại Windows.

## Bảo vệ an toàn

- Chỉ nhận đúng remote `Barish-crypto/KVPV` trên github.com và nhánh `main` track `origin/main`; remote/nhánh khác bị từ chối.
- Chỉ `git fetch` rồi, sau phê duyệt, `merge --ff-only`; không push, không ghi đè file local đang sửa. Ngoại lệ duy nhất: verify sau merge thất bại thì rollback (`reset --hard`) về commit trước, và chỉ khi HEAD vẫn đúng commit vừa merge và không có sửa tay nào chen vào.
- Nếu Git chưa được cấu hình hoặc không có mạng, ghi lỗi rồi thử lại sau.
- Nếu `maintenance.lock` tồn tại, tạm hoãn. Nếu phát hiện source local đã sửa, không tự kéo bản mới.
- Nếu build, cú pháp hoặc hash artifact không hợp lệ, Native Host giữ bản đã nạp trong game; đường git-sync rollback về commit trước; mã lỗi ghi vào trạng thái. Pipeline không chạy suite kiểm thử. Không đảm bảo code mới được áp dụng nóng nếu game yêu cầu reload hoặc engine không hỗ trợ hot reload.
- Nhánh GitHub cần được giới hạn quyền ghi; tuyệt đối không để repo public chứa mã/dữ liệu tài khoản.
- Để tắt tự đồng bộ chạy `TAT_GITHUB_AUTO_SYNC.bat`; extension hiện có vẫn nguyên vẹn.

## Nếu muốn không dùng GitHub

ChatGPT Work trên desktop có thể sửa trực tiếp mã nguồn `src` nếu Work có quyền truy cập thư mục Windows đó; lúc này Native Host/extension hiện có tự cập nhật, không cần cài bộ Git auto-sync. Khả năng này tùy môi trường Work và quyền truy cập file thực tế.
