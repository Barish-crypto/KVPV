# Automation: stability/bug-fix pass (KVPV)

Mỗi lượt: đúng 1 pass, tối đa 3 file, chỉ bug độ tin cậy cao, validate bằng `npm run build`, commit (không push), ghi memory.

## Run log

### 2026-12-03 08:29 GMT+7 — pass #1 (FOUND + FIXED)
- Bug: `esm/modules/91-free-tq-rewards.mjs` `initialize()` không dừng instance cũ → mỗi rebuild để lại timer 1s và chuỗi patch prototype `_meh` chồng nhau; `release()` chỉ khôi phục bản hold cũ nên nút "Nhận" tay hỏng tới khi F5.
- Fix: `previous?.stop?.('reload')` trước khi gán `globalThis.KVPV_FREE_TQ_REWARDS` (dùng API `stop` có sẵn, không thêm module/API).
- Build `eadca2e55656`; commits `868bee9` (fix) + `26696ab` (memory). Không push. Không có maintenance.lock.
- Đã loại trừ (ghi trong daily log): `90-self-invincibility` cùng lớp lỗi nhưng phải thêm public API; `02-scene.yieldStageForCombat` dead code; `51.stop()` không null timer (vô hại); `72-bag-open-session` actor khác.
