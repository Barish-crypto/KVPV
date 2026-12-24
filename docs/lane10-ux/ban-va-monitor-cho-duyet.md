# Bản vá monitor chờ tích hợp duyệt (làn 10, vòng 44)

`monitor-local.cjs` thuộc làn khác nên làn 10 không tự sửa; đây là
đặc tả vá tối thiểu cho làn tích hợp, mọi điểm nối đã kiểm chứng
trên source 2026-12-21.

1. **Che ID khi xuất** (điểm nối vòng 42): trong `exportLogs()`
   (~dòng 899) và `exportAllSnapshots()` (~dòng 904), chạy
   `redactLog` (`prototype/lane10-ux/redact-log.mjs`) trên chuỗi
   JSON trước `downloadJson`, và bỏ/thay `actor` bằng tên hiển thị.
   Kiểm chứng: log thật 2453 chỗ che, 0 long-id/UUID sót.
2. **8 trường snapshot** (đặc tả vòng 15,
   `dac-ta-8-truong-monitor.md`): thêm vào row của
   `exportAllSnapshots` các trường `dailyRemaining`,
   `dailyRunning`, `quizAnswerCount`, `quizFileState`,
   `quizFileError`, `events`, `sessionSamples`, `governorLevel`,
   `profileSynced` từ nguồn thật đã ghi trong đặc tả. Adapter làn
   10 đã nhận sẵn: độ phủ trường 7/15 → 15/15 khi đủ.
3. **Một dòng tóm tắt**: hiển thị `actorDigest(payload)` ở đầu
   monitor, cập nhật theo nhịp refresh sẵn có, không thêm timer.

Ranh giới: không thêm poll mới, governor chỉ đo, unknown không
hiển thị là ổn, không lộ actor/account id ra file xuất.

## Bổ sung vòng 59: trường planner

Monitor xuất thêm `planner` trong row từ `status().shadowSummary`/
shadowPlan của làn 21: `{verdict, evDelta, maeMinutes,
effectiveSamples, maeSamples, readyStreak}`. Snapshot chung làn 10
đã nhận trường này và hiện verdict trong summaryLine; thiếu trường
thì không hiện, không đoán trạng thái planner.
