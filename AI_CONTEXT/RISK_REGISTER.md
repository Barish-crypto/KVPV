# RISK_REGISTER — KVPV

> Đăng ký rủi ro tổng hợp, liên kết tới tài liệu chủ sở hữu. Không sao chép toàn bộ BUG_REGISTRY hay TASK_QUEUE.
>
> Nguồn: [BUG_REGISTRY.md](./BUG_REGISTRY.md), [CURRENT_STATE.md](./CURRENT_STATE.md), [TASK_QUEUE.md](./TASK_QUEUE.md), [HANDOFF.md](./HANDOFF.md). Source hiện tại là xác minh cuối cùng.

---

## 1. Rủi ro kỹ thuật

| ID | Rủi ro | Evidence class | Impact | Likelihood | Mitigation / link |
|---|---|---|---|---|---|
| RISK-01 | Nhiều module sai cùng lúc do live-patch asymmetry (bootstrap re-init + selectable stale instance) | CONFIRMED source / UNKNOWN runtime | HIGH | LIKELY | P0-3, P1-5; [PROJECT_ARCHITECTURE.md](./PROJECT_ARCHITECTURE.md) mục 2 |
| RISK-02 | Timer/callback trùng của `43-context-brain` ghi đè profile/stage | CONFIRMED source / UNKNOWN runtime | HIGH | LIKELY | BUG-03 / P0-3 |
| RISK-03 | `ST.busy` kẹt vĩnh viễn do throw trước `try` | CONFIRMED structural / UNKNOWN runtime | HIGH | POSSIBLE | BUG-01 / P0-1 |
| RISK-04 | Stale `KVPV_TH300_RUNNING` làm `71`/`84` tự yield | CONFIRMED source | HIGH | LIKELY | BUG-02 / P0-2 |
| RISK-05 | Dispatcher candidate/stale `firstSeen` gây starvation và `combat_dispatch_wait` | CONFIRMED mechanism / LIKELY runtime | MEDIUM-HIGH | LIKELY | BUG-05/06; stale `firstSeen`, failed-claim candidate, `81` lease đã fix bởi P2-8/P2-9/P2-11 (`b6dcf04a47a7`); các sender khác vẫn còn |
| RISK-06 | Movement lane nhả trước khi move native kết thúc | Lane reclaim CONFIRMED / moveTo conflict REJECTED | MEDIUM-HIGH | LOW | BUG-07 / P1-6: `mover.running()` + standstill guard; `MOVE-RUNNING-GUARD-STATIC` |
| RISK-07 | Radar `R.key` latch sai → `already_entered` đến đổi map | CONFIRMED source | MEDIUM | LIKELY | BUG-04 / P1-4 |
| RISK-08 | Focus hook array trùng sau init lặp | CONFIRMED source / UNKNOWN runtime | MEDIUM | POSSIBLE | BUG-09 FIXED bởi P3-13 (`e5ee67a17322`) — identity guard; closure mới vẫn identity mới |
| RISK-09 | `scheduleTick()` mất re-arm | CONFIRMED source / UNKNOWN runtime | MEDIUM | POSSIBLE | BUG-10 FIXED bởi P2-12 (`d2c7d98b934e`) |
| RISK-10 | ACK không correlate / scheduler không await callback | BUG-11 POSSIBLE / BUG-12 INERT (source) | MEDIUM | LOW | `ACK-SCOPE-STATIC` + `SCHEDULER-SYNC-STATIC`; không sửa khi chưa có trace |
| RISK-11 | Focus/PLAYER_ASK multi-writer bị hiểu nhầm là lỗi → sửa nhầm pacer có chủ đích | CONFIRMED multi-writer, intentional | MEDIUM | POSSIBLE | [SYSTEM_INVENTORY.md](./SYSTEM_INVENTORY.md) mục 3; D-11 |

---

## 2. Rủi ro quy trình / tài liệu

| ID | Rủi ro | Evidence | Impact | Mitigation |
|---|---|---|---|---|
| RISK-12 | Báo cáo forensic cũ có line/claim lỗi thời; agent mới tin nguyên văn | 4 báo cáo gốc untracked + D-09/D-12 | HIGH | [DEVELOPMENT_RULES.md](./DEVELOPMENT_RULES.md): đối chiếu source trước khi tin |
| RISK-13 | Source thay đổi nhưng docs không cập nhật | Protocol ai vi phạm | HIGH | [DEVELOPMENT_RULES.md](./DEVELOPMENT_RULES.md) "Sau nhiệm vụ"; [HANDOFF.md](./HANDOFF.md) mục 12 |
| RISK-14 | Docs-only commit bị nhầm là rebuild | `72acec8` không đổi build ID | MEDIUM | [CHANGELOG.md](./CHANGELOG.md) tách bảng docs-only; `MANIFEST.json:buildId` vẫn `c83119a48f56` |
| RISK-15 | Commit nhiều fix cùng lúc làm rollback không thể | User rule 2026-11-24 | HIGH | Mỗi ID = 1 commit; [TASK_QUEUE.md](./TASK_QUEUE.md) mục 7 |
| RISK-16 | Chạy game/live/browser khi chưa được phê duyệt | User rule hiện tại | HIGH | [TEST_REGISTRY.md](./TEST_REGISTRY.md) mục 5 |
| RISK-17 | Nhiều báo cáo forensic gốc vẫn chưa được track | `git status --short` | LOW-MEDIUM | [CURRENT_STATE.md](./CURRENT_STATE.md) mục 5; không tự commit khi chưa yêu cầu |

---

## 3. Rủi ro đã bị loại (REJECTED)

| Rủi ro cũ | Lý do |
|---|---|
| Orphan loop `31-map-radar` / `00-skill-observer` do init | `31:50`, `00:44-45` có `old?.stop?.()` |
| `09-combat-engine` stale snapshot qua await | 0 token `await` trong file |
| `KVPV_MODE` multi-writer | Single writer, reset `syncMap:460` |
| Command native sau ownership loss | Mọi path claim→command synchronous |
| Duplicate `notify.on` | Guard version; hooks giữ đến unload là thiết kế |

---

## 4. Ngưỡng hành động

| Mức | Hành động |
|---|---|
| HIGH + CONFIRMED source | Đưa P0/P1, chờ phê duyệt cụ thể; không tự áp |
| MEDIUM + CONFIRMED mechanism | Đưa P2/P3; cần phê duyệt riêng nếu đổi arbitration |
| LIKELY/POSSIBLE | Ghi registry, không fix; cần trace/fixture bổ sung |
| UNKNOWN runtime | Không bao giờ viết "đã xảy ra"; ghi rõ thiếu trace |

---

## 5. Links

- Bug chi tiết / reproduction: [BUG_REGISTRY.md](./BUG_REGISTRY.md)
- Trạng thái hiện tại: [CURRENT_STATE.md](./CURRENT_STATE.md)
- Thứ tự sửa: [TASK_QUEUE.md](./TASK_QUEUE.md)
- Điểm tiếp quản: [HANDOFF.md](./HANDOFF.md)
- Kiểm chứng: [TEST_REGISTRY.md](./TEST_REGISTRY.md)
