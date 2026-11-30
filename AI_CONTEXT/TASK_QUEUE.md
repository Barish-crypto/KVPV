# TASK_QUEUE — KVPV

> Cập nhật lần đầu 2026-11-30 08:25 GMT+7; bổ sung migration 08:31 (xem mục 8). Mọi task sửa source đang **CHỜ PHÊ DUYỆT**. Không task nào được thực hiện ở các phiên docs-only.
>
> Thứ tự ưu tiên theo yêu cầu: lifecycle / orphan loop / stale callback / shared state / cleanup **trước** dispatcher.

---

## 1. Đang thực hiện

| Task | Trạng thái | Evidence |
|---|---|---|
| Khởi tạo `AI_CONTEXT` (10 docs) | HOÀN TẤT — commit `72acec8`, docs-only | [CURRENT_STATE.md](./CURRENT_STATE.md) mục 8 |
| Migration & consolidation (thêm 4 docs + cập nhật protocol) | HOÀN TẤT ở phiên 08:31; docs-only commit trong cùng turn | [FILE_INDEX.md](./FILE_INDEX.md), [HANDOFF.md](./HANDOFF.md) mục 12 |

---

## 2. P0 — chờ phê duyệt

| ID | File / line | Việc cần làm | Điều kiện hoàn thành | Blocked by |
|---|---|---|---|---|
| P0-1 | `esm/modules/04-engine.mjs:32992-33012` | Chuyển `try{` từ `:33012` lên sau `ST.busy=true :32992`; giữ thứ tự/catch/finally | `RC-08-STATIC` trước PASS → sau FAIL; `T-01` control PASS; build + commit | Phê duyệt người dùng |
| P0-2 | `esm/modules/08-range-evidence.mjs:3703/3705` | Đổi chỗ validate `CFG.goal>600` và `KVPV_TH300_RUNNING=true` | `T-08` control PASS + assertion thứ tự; build + commit | Phê duyệt |
| P0-3 | `esm/modules/43-context-brain.mjs:20-24` | Trước IIFE: `const old=globalThis.KVPV_CONTEXT_BRAIN; old?.stopAutoPve?.();` | `LIFE-STATIC-1` trước PASS → sau FAIL; `T-06` control; build + commit; xác nhận tắt PvE một nhịp | Phê duyệt + xác nhận hành vi PvE |

---

## 3. P1 — chờ phê duyệt / chờ bằng chứng

| ID | File / line | Việc cần làm | Điều kiện hoàn thành | Blocked by |
|---|---|---|---|---|
| P1-4 | `esm/modules/31-map-task-radar.mjs:314-318` | Chỉ latch `R.key` khi `result?.action!=='none'` | `RC-04-STATIC` trước PASS → sau FAIL; `T-05` control; build + commit | Phê duyệt |
| P1-5 | `esm/modules/11-auto-tianquan.mjs:18-30`, `17-linh-lung-th.mjs:36-44` | Capture API global + `old.stop()` trước IIFE | source assertion `old.stop` mới; `LIFE-STATIC-4/5`, `T-06`; build + commit; profile `Chỉ TQ` unchanged | Phê duyệt |
| P1-6 | `esm/modules/08-range-evidence.mjs:3785/3811`, `:3909/3915`, `:3925/3935` | Movement lane bị nhả trước move kết thúc. **Chưa chọn patch** — cần trace arrival/move-complete | Có trace runtime; kỳ vọng `D-07` đổi theo contract mới; build + commit | **BLOCKED**: thiếu runtime trace |
| P1-7 | `build.cjs:179-187` | KHÔNG thêm 4 module selectable vào stop-list | Giữ nguyên; chỉ review khi có yêu cầu đổi hành vi patch | Không làm mặc định |

---

## 4. P2 — dispatcher/cleanup, chờ phê duyệt riêng

| ID | File / line | Việc cần làm | Điều kiện hoàn thành | Blocked by |
|---|---|---|---|---|
| P2-8 | `esm/modules/02-scene.mjs:110/125` | Prune expired candidate trước khi đọc `previous` | `D-02` stale branch trước PASS → sau FAIL; control; build + commit | Phê duyệt đổi arbitration |
| P2-9 | `esm/modules/02-scene.mjs:112/127` | Xoá candidate khi verdict `false` **và** candidate vừa tạo | `D-05` trước PASS → sau FAIL; `D-01/D-03` control; build + commit | Phê duyệt + tách khỏi P2-8 |
| P2-10 | `esm/modules/09-range-keeper310.mjs:93` | Grep chứng minh rồi xoá withdraw chết | `D-06` control; grep sender = 0; build + commit | Phê duyệt |
| P2-11 | `esm/modules/81-tranh-ba-tu-phuong-pvp.mjs:147/163-165/188` | Gọi `releaseDispatch()` ở claim-fail + cast-success | `D-01/D-05` control; review `PLAYER_ASK_AT`; build + commit | Phê duyệt |
| P2-12 | `esm/modules/84-basic310-universal.mjs:92`, `71-kiem-khieu-basic.mjs:210` | Tách điều kiện `S.timer===null` khỏi `S.pollMs===ms` | assertion re-arm mới; review; build + commit | Phê duyệt |

---

## 5. P3 — ổn định, chờ phê duyệt

| ID | File / line | Việc cần làm | Điều kiện hoàn thành |
|---|---|---|---|
| P3-13 | `16-phu-van-th.mjs:49-50`, `25-rune-boss.mjs:133-134`, `17-linh-lung-th.mjs:51-59` | Dedupe hook array theo identity trước `push` | `T-06` control + assertion dedupe; build + commit |

---

## 6. Không làm (REJECTED / cần bằng chứng đặc biệt)

| Hành động | Lý do |
|---|---|
| Clear `lane.busy` trong `31-four-async-scans.stop()` | `finally:193` của callback cũ sẽ clear busy của instance mới → race lớn hơn |
| Clear `lane.pending` trong catch execute | Có thể replay action khi RPC thật đã gửi; comment `31:185` cấm |
| Thêm `11/17/31/00` vào `build.cjs` stop-list | Live patch hiện tại cố tình giữ chúng chạy; sẽ tắt automation đang chạy |
| Token/revoke dispatcher, đổi priority/TTL/settle/backdate | Thay đổi semantics đã được user xác nhận |
| Route movement `23/85/86` qua movement lane | Risk cao; chưa có trace |
| Đổi `PLAYER_ASK_*`, target logic, `KVPV_MODE` | Không phải root cause; pacer/single-writer có chủ đích |
| Chạy game/live/browser automation | Bị cấm ở phase này |

---

## 7. Điều kiện hoàn thành chung cho mỗi task sửa

1. Có phê duyệt cụ thể ID.
2. Đọc lại 4 file protocol + source thực tế, xác nhận line/gate/owner.
3. Chỉ sửa đúng file/line của task; không cleanup/refactor đi kèm.
4. Chạy harness `node tests/forensic/kvpv-forensic-tests.mjs` + test đặc thù; `npm run build`; source/bundle diff review.
5. Cập nhật 6 docs bắt buộc theo `DEVELOPMENT_RULES.md` mục "Sau nhiệm vụ".
6. Commit source/build trong cùng turn; kèm build hash; không push.

---

## 8. Ghi nhận migration 2026-11-30 08:31 GMT+7

- Inventory: 10 file cũ COMPLETE/đã đối chiếu; 4 file bổ sung (`FILE_INDEX.md`, `TEST_REGISTRY.md`, `MODULE_MAP.md`, `RISK_REGISTER.md`) trước đó MISSING → đã tạo.
- Không file nào CONFLICTING; không quyết định kỹ thuật nào bị đảo ngược.
- Protocol 5 bước trước nhiệm vụ đã được ghi vào `MASTER_CONTEXT.md` và `DEVELOPMENT_RULES.md`.
- Hàng đợi P0-P3 giữ nguyên thứ tự; không task source nào được thêm/xoá.
- Việc còn lại duy nhất: phê duyệt và thực hiện P0-1; xem [HANDOFF.md](./HANDOFF.md) mục 12.
