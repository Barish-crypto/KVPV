# Red-dot-driven architecture (Abigail, 2026-12-25)

"Không nhất thiết phải bật tất cả module lên đâu, game có cơ chế báo red
dot, khi nào có thay đổi mới cần cập nhật thì sẽ báo red dot, chỉ cần
theo dõi phần red dot đó là đủ."

## Cơ chế

- `01-red-dot-module` quét red dot mỗi 10s như cũ, diff added/removed,
  phát trên `KVPV_RED_DOT_BUS` (`subscribe(fn)`, `active()`, `status()`).
- Dispatch handler: chỉ chạy khi dot mới sáng, resync 60s, hoặc rewake
  15s khi dot còn sáng (chuỗi compose/smelt vẫn tiến). Handler ngủ bị
  đếm ở `status().skippedSleeping` của bus.
- Module ngoài subscribe bus để thức khi có thay đổi; timer còn lại chỉ
  là resync fallback chậm cho trạng thái đổi mà không có dot.

## Đã chuyển sang red-dot-driven

| Module | Poll cũ | Nay |
|---|---|---|
| 01 handler dispatch (~159 handler) | probe mọi handler sáng mỗi 10s | wake khi dot mới sáng / rewake 15s / resync 60s |
| 57-free-daily-bag | 1s | wake + resync 30s |
| 61-peak-chest | 0.5s | wake + resync 30s |
| 64-eight-chest | 0.5s | wake + resync 30s |
| 67-login-streak | 2s | wake + resync 30s |
| 68-festival-free | 2s | wake + resync 30s |
| 89-free-daily-sign | 5s | wake + resync 30s |

## Giữ chạy liên tục (red dot không báo được)

- Event/boss/Thiên Quan theo lịch (05-event-manager, 62-event-priority,
  11-auto-tianquan, boss modules): cửa giờ cố định, dot không báo trước.
- Safety/freeze/heal (93-freeze-heal, HP retreat): phản ứng tức thời.
- Cast/range khi đang chiến (07/08/09/84): trạng thái chiến đấu liên tục.
- Scene/lease/context (02/43/00-bot-manager): hạ tầng điều phối.
- Daily/quest/trial (03/20/29): tiến độ nhiệm vụ đổi không qua dot;
  chuyển dần khi có bằng chứng dot tương ứng.
- Smelt theo áp lực túi (≤5 ô): túi đầy không có dot riêng; probe 10s giữ.

## Bước tiếp

Chuyển dần module thưởng/nhận quà còn poll nhanh sang subscribe bus khi
xác minh được dot hoặc resync chậm không hại; đo `skippedSleeping` và
tick duration live để chứng minh giảm lag.
