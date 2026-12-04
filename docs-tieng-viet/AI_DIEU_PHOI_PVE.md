# AI điều phối PvE

`KVPV_CONTEXT_BRAIN` điều phối tự động ở phạm vi **Tự Vượt PvE**: khi game rảnh, nó gọi duy nhất controller native hiện có `KVPV_DAILY.tuVuotIdle()`. Controller đó vẫn giữ quyền quyết định điều kiện vào ải và gửi hành động. Brain không tạo RPC/combat sender, không tự chọn nhiệm vụ khác, không chạy các hoạt động Daily tốn lượt, không PvP, không mua/tiêu KNB hoặc tài nguyên hiếm, và không bỏ qua cooldown hay điều kiện native.

Tác vụ chỉ bắt đầu khi actor/session hợp lệ, nhân vật sống, không có thao tác UI/manual, không bị stage guard khóa, không có lịch sự kiện giữ quyền, red-dot không sở hữu progression, và scene arbiter cho phép stage. Brain gọi observer ACK hiện có trong khi ải do nó bắt đầu đang chạy.

- `KVPV_CONTEXT_BRAIN.autoPveStatus()` xem trạng thái, lý do chờ, và liệu brain có sở hữu stage đang chạy hay không.
- `autoPveStatus().progress` ghi nhận cấp/map đã quan sát, số mẫu, số ải tăng cấp và số lần đổi map. Chỉ báo `possibleStall` xuất hiện sau ít nhất 4 mẫu cùng cấp/map và 60 giây không thay đổi; độ tin cậy thấp, không đồng nghĩa chắc chắn bị kẹt.
- `KVPV_CONTEXT_BRAIN.stopAutoPve()` dừng timer; nếu brain đã bắt đầu stage, nó cũng dừng controller stage đó.
- `KVPV_CONTEXT_BRAIN.startAutoPve()` bật lại controller stage đã có và tiếp tục điều phối.
- Chế độ Tự Vượt được khởi động tự động khi module nạp và actor đã xác thực; nếu controller native bị tắt, brain chờ và không tự bật lại.
- Ngưỡng bật auto: chỉ cần tích đủ **3 quái/wave** (`curWare >= 3`, hoặc thấp hơn nếu ải yêu cầu ít hơn 3). Không đợi giết đủ số quái `cfg[2]` của ải. Gate này được áp đồng thời trong `03-daily-core.mjs` (controller canonical) và `04-engine.mjs` (scheduler legacy). `KVPV_DAILY.tuVuotStatus()` trả thêm `wave`, `needed`, `waveGate`, `waveReady` để kiểm tra. Dashboard có panel **Tự Vượt** trong phần chẩn đoán, hiển thị số wave đã tích / ngưỡng bật / yêu cầu ải / cấp / việc đang chạy / auto game. Các điều kiện an toàn khác (scene, event hold, ACK, UI/manual) vẫn giữ nguyên.
- Khi đã ở trong Thiên Quan mà **không thấy Boss hợp lệ** (native target không vượt `eligible`, hoặc stage không còn quái nhưng target không khớp `KVPV_TQ_SCOPE.stageBossMatches`), `09-modes` bật đồng hồ riêng `blindMs` và sau `blindExitMs=30000` gửi `KVPV_SCENE_ENTRY_GUARD.exit('tq_no_boss')` rồi để `11-auto-tianquan` vào lại từ sảnh. Stage đã đủ wave mà vẫn rỗng, hoặc có target nhưng main actor **không cast** sau ≥2 lượt sửa (`entryRecoveries>=2`), cũng dùng chung cửa sổ **30s** thay vì 60s của far ring; lý do lần lượt là `far_stage_frozen` / `tq_no_cast_stuck`. Cả ba dùng chung đường verify/cap/recovery của `stageExit`: exit chỉ gửi khi `model.auto===false`, `isInMission===true`, `requested===true`, actor hợp lệ, không UI/hidden/manual/event hold; nếu map không đổi sau 3 lần thì chuyển sang `recover()`. Xem `KVPV_MODE.status(false).farWatchdog.{exitAfterMs,blindMs,blindExitMs,blindKey,stuckReason,lastExitReason,stageExit}`; `exitAfterMs` tự thành 30000 khi scope là Thiên Quan, 60000 ở Linh Lung/Phù Văn. Chỉnh ngưỡng read-only qua `window.KVPV_TQ_NO_BOSS_EXIT_MS` (>=12000). Không forge `finishLevel`, không bỏ qua Boss còn sống, không đổi target/range/cooldown/RPC.

## Profile cục bộ

Khi gọi `KVPV_CONTEXT_BRAIN.plan()`, hệ thống ghi nhận tối đa 1.000 ngữ cảnh gần nhất theo actor/map/activity và ID mục tiêu PvE chỉ khi native xác nhận mục tiêu loại 1. Mục tiêu PvP loại 4 không được học. Mỗi ngữ cảnh giữ tối đa 30 bộ đếm panel/loại hành động; dữ liệu profile được giới hạn tối đa 2 MB ký tự. Không ghi nhãn UI, tên nhân vật hay nội dung tài khoản. Profile nằm trong `localStorage` của trình duyệt với khóa `KVPV_CONTEXT_BRAIN_PROFILE_V1:<actor>`.

- `KVPV_CONTEXT_BRAIN.profile()` xem profile và trạng thái lưu.
- `KVPV_CONTEXT_BRAIN.clearProfile()` xóa profile của actor hiện tại.
- `KVPV_CONTEXT_BRAIN.plan()` trả hoạt động, trạng thái Tự Vượt, đề xuất và lịch sử quan sát; lịch sử chỉ dùng làm tiêu chí phụ khi xếp hạng.
- `KVPV_CONTEXT_BRAIN.status()` trả kế hoạch hiện tại mà không ghi thêm quan sát.

Chỉ báo tiến độ là quan sát trong phiên, không phát lệnh khôi phục, reset hay đổi map. Map/cấp thay đổi sẽ bắt đầu cửa sổ đo mới.

Dữ liệu lỗi/corrupt không bị tự ghi đè. Lỗi đọc/ghi được hiển thị trong `profile().status`/`error` và console; việc xóa profile vẫn là thao tác chủ động.
