# Đặc tả 8 trường monitor còn thiếu (làn 10 vòng 15)

> **Snapshot lịch sử:** `04-engine` đã bị xóa; monitor hiện hành xem `AGENTS.md` + `monitor-local.cjs`.

Snapshot chung (`prototype/lane10-ux/unified-snapshot.mjs`) cần 15
trường; xuất thật của monitor hiện phủ 7/15 (47%, vòng 14). Bảng
dưới đặc tả nguồn dữ liệu thật cho 8 trường còn thiếu để monitor bổ
sung mà không bịa số. Nguồn kiểm chứng bằng đọc source 2026-12-20.

| Trường | Nguồn thật | Làn chủ | Chi phí đọc | Ghi chú |
|---|---|---|---|---|
| `daily.remaining` | `remainingWork()` trong `03-daily-core`/`43-context-brain` (quest-first gate đang dùng) | 3 daily / 5 scene | cache 1s đã có | Đếm mục actionable + unknown riêng; unknown không tính xong |
| `daily.running` | job hiện tại của `03-daily-core`/`04-engine` + lease `00-bot-manager` | 3 / 11 | statusLite | Holder đã có một phần qua `dailyJob` |
| `quiz.answerCount` | `KVPV_QUIZ_AUTO.answerCount()` = `verified.size` trong `60-quiz-auto` | 7 event | O(1) | Chỉ câu server-confirmed |
| `quiz.fileConnected` | `fileState` trong `60-quiz-auto` (`not_connected` mặc định) | 7 event | O(1) | `fileState !== 'not_connected'` và không `fileError` |
| `events` | lịch `05-event-manager`/`62-event-priority` + `nextEvent` (làn 7 vòng 46) | 7 event | cache lịch 1s | Kèm `manualOnly`/`autoEnterAllowed` theo ranh giới AGENTS.md |
| `session.samples` | monitor tự tích luỹ mẫu mỗi lần refresh (at, tasksDone, errors, touches) | 10/17 | bộ nhớ vòng, trần cứng | Không hồi sinh report pipeline; chỉ mẫu trong phiên monitor |
| `governor.level` | `93-freeze-heal` governor (level/drift) | 9 infra | statusLite | Chỉ đo, không chặn (luật Abigail) |
| `profileSynced` | host/profile sync trong `live/core.cjs` + desktop-control | 13 ops | cờ sẵn có | Không rõ thì để trống, không đoán true |

Khi monitor xuất đủ 8 trường này, `monitor-adapter.mjs` ánh xạ
thẳng và độ phủ snapshot chung đạt 15/15 (100%) trên dữ liệu thật;
trước đó các module tương ứng báo unknown.
