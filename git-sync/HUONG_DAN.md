# KVPV: ChatGPT → GitHub → Windows → Extension

Mục đích: sau khi người dùng **thiết lập một lần**, mỗi bản sửa mã nguồn được **commit/push lên `main`** sẽ được phát hiện sau khoảng 10 giây (nhịp poll mặc định của git-sync) và **tự áp dụng**: máy tự build trong scratch và kiểm tra artifact (bộ test logic/security đầy đủ chỉ chạy khi đặt `KVPV_UPDATE_FULL_TEST=1`), merge, build, xác thực FULL/manifest, extension tự reload và nạp bản mới vào tab game — **không cần duyệt, không git pull tay, không reload extension tay** (lệnh Abigail 2026-12-20 19:45: fix qua đêm tự áp dụng live). Không cần tải ZIP hoặc copy FULL mỗi lần.

## Giới hạn quan trọng

ChatGPT trong cuộc trò chuyện thông thường **không có quyền sửa ổ C hay push GitHub** nếu người dùng chưa kết nối/cho phép. Với GitHub connector (hoặc ChatGPT Work có quyền repo), yêu cầu sửa nguồn và push commit vào nhánh đã chọn. Không thể tự động chuyển các file chỉ xuất hiện dưới dạng link `sandbox:` vào Windows.

## Thiết lập MỘT LẦN

1. Giải nén bộ KVPV vào một thư mục riêng trên Windows, chạy `CAI_DONG_BO_EDGE.bat` / `CAI_DONG_BO_CHROME.bat` như trước. Gắn tab game bằng popup extension.
2. Clone đúng repo nguồn (updater chỉ nhận remote này, repo tự tạo sẽ bị từ chối):

   ```powershell
   git clone https://github.com/Barish-crypto/KVPV.git
   cd KVPV
   ```

   Kiểm tra không chứa cookie, token, `.kvpv-live`, profile trình duyệt hoặc tài khoản trong thư mục làm việc.
4. Chạy `CAI_GITHUB_AUTO_SYNC.bat` một lần. Nó kiểm tra remote đúng `Barish-crypto/KVPV` + nhánh `main` track `origin/main`, tạo lối khởi động cùng Windows (Startup folder) và chạy bộ đồng bộ nền ngay lập tức.
5. Trong ChatGPT Work/GitHub connector, cho phép cập nhật đúng repo/nhánh này. Sau này chỉ cần yêu cầu sửa `esm/modules/...` và **push commit**; máy tự pull, Native Host tự build và xác thực artifact trước khi cập nhật bản FULL trong game.

## Kiểm tra cài đặt

Chạy `npm run doctor`: kiểm tra Node/git/cargo, bundle trên đĩa, extension core, native host registry và lock mồ côi, kèm cách sửa từng mục FAIL.

## Xem trạng thái

- `.kvpv-live/git-auto-sync-status.json`: lỗi/commit mới nhất.
- `.kvpv-live/pending-update.json`: commit đang chờ (chỉ khi kill switch đang tắt tự cập nhật, hoặc commit bị quarantine).
- `.kvpv-live/git-auto-sync.log`: lịch sử đồng bộ.
- `MANIFEST.json`: build hiện tại.
- Popup extension: thông báo Native Host.

## Tự cập nhật mặc định BẬT (không cần duyệt)

Mặc định **tự chạy bản mới**: cả hai đường cập nhật (git-sync poll 10 giây và Native Host check 5 phút, dùng chung một lock) fetch commit mới từ `main`, build trong scratch worktree và kiểm tra artifact (bộ test logic/security đầy đủ chỉ chạy khi đặt `KVPV_UPDATE_FULL_TEST=1`), xanh mới `merge --ff-only`, verify lại, rồi Native Host build FULL và nạp vào tab; file extension thay đổi thì extension tự `chrome.runtime.reload()` theo stamp và gắn lại tab game. Toàn bộ không cần thao tác tay sau lần thiết lập đầu tiên ở trên.

Điều kiện duy nhất để vòng lặp chạy: máy đang bật, Chrome/extension + Native Host đang chạy (tab game đã gắn), và thư mục KVPV là checkout `main` sạch (không sửa tay file nguồn — sửa tay sẽ chặn cập nhật để không ghi đè). Nếu chưa từng chạy `CAI_GITHUB_AUTO_SYNC.bat`, Native Host vẫn tự check GitHub mỗi 5 phút khi extension kết nối; chạy thêm bộ git-sync thì rút xuống ~10 giây và chạy cả khi Chrome đóng.

Tắt/bật lại:

- **`TAT_TU_CAP_NHAT.bat`** = kill switch cục bộ: ghi `0` vào `.git/kvpv-auto-update.txt`. Từ đó commit mới chỉ ghi chờ vào `.kvpv-live/pending-update.json` (`pending_approval`), duyệt riêng từng commit bằng **`DUYET_CAP_NHAT.bat`** hoặc `git pull` tay. (Xóa file kill switch = bật lại, vì mặc định là BẬT.)
- **`BAT_BAT_TU_CAP_NHAT.bat`** = bật lại sau khi đã tắt (ghi `1`).
- Biến môi trường: `KVPV_UPDATE_AUTO=0` tắt đường tự động, `=1` ép bật kể cả khi kill switch đang tắt.

Commit fail build/test/verify bị **quarantine**: không tự retry, bản đang chạy trong game giữ nguyên (rollback về commit trước). Commit fix tiếp theo (SHA khác) vẫn tự áp dụng bình thường; muốn ép áp dụng lại đúng SHA đã quarantine thì chạy `DUYET_CAP_NHAT.bat`.

Rủi ro đã chấp nhận: ai push được lên `main` của `Barish-crypto/KVPV` là code đó tự chạy trên máy này sau khi test xanh. Bảo vệ tài khoản GitHub tương ứng.

## Bảo vệ an toàn

- Chỉ nhận đúng remote `Barish-crypto/KVPV` trên github.com và nhánh `main` track `origin/main`; remote/nhánh khác bị từ chối.
- Chỉ `git fetch` rồi `merge --ff-only` sau khi scratch build+test xanh; không push, không ghi đè file local đang sửa. Ngoại lệ duy nhất: verify sau merge thất bại thì rollback (`reset --hard`) về commit trước, và chỉ khi HEAD vẫn đúng commit vừa merge và không có sửa tay nào chen vào.
- Nếu Git chưa được cấu hình hoặc không có mạng, ghi lỗi rồi thử lại sau.
- Nếu `maintenance.lock` tồn tại, tạm hoãn. Nếu phát hiện source local đã sửa, không tự kéo bản mới.
- Nếu build, cú pháp hoặc hash artifact không hợp lệ, Native Host giữ bản đã nạp trong game; đường git-sync rollback về commit trước; mã lỗi ghi vào trạng thái. Pipeline chạy logic/security test sau verify; fail thì rollback + quarantine. Không đảm bảo code mới được áp dụng nóng nếu game yêu cầu reload hoặc engine không hỗ trợ hot reload.
- Nhánh GitHub cần được giới hạn quyền ghi; tuyệt đối không để repo public chứa mã/dữ liệu tài khoản.
- Để tắt tự đồng bộ chạy `TAT_GITHUB_AUTO_SYNC.bat`; extension hiện có vẫn nguyên vẹn.

## Nếu muốn không dùng GitHub

ChatGPT Work trên desktop có thể sửa trực tiếp mã nguồn `esm/modules` nếu Work có quyền truy cập thư mục Windows đó; lúc này Native Host/extension hiện có tự cập nhật, không cần cài bộ Git auto-sync. Khả năng này tùy môi trường Work và quyền truy cập file thực tế.
