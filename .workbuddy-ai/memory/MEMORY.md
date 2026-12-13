# KVPV Memory (index)

Log: `.workbuddy-ai/memory/YYYY-MM-DD.md`. Chi tiết: `PITFALLS.md` (bẫy đã trả giá) · `RUNTIME.md` (trạng thái đang bật, số mặc định) · `ARCHITECTURE-NOTES.md` · `COMBAT-NOTES.md`. File này chỉ giữ luật cứng + bẫy đắt nhất.

## Luật cứng
- Verify **chỉ** `npm run build` (+ `node build-android.cjs` khi đổi artifact). Không test/scenario/verify; không thêm script `test`.
- Sửa `esm/modules/*.mjs` rồi build; **không** sửa tay `KVPV_V1_FULL.js`/`KVPV_V1_ESM.js`/`MANIFEST.json`/patch/android.
- Không wrapper/style/test mới; chỉ 2 báo cáo `CODEBASE_AUDIT.md`, `OPTIMIZATION_REPORT.md`.
- Giữ: `allowKNB=false`, `ENTRY_POLICY.manual`, `EVENT_PRIORITY`, `GAP_SKILL_RETREAT`, `MAP_SKILL_SWEEP(_COMMIT)`, `PLAYER_ASK_AT`, `01.safeContext()`, `exit(reason)`, một cửa sổ = một sender (`01`→`03`→`04`), lane `player|companion|movement|manual`.
- Mỗi lỗi đơ phải **tự sửa** (watchdog trong module sở hữu controller, bounded + cooldown, giữ gate manual/event/UI/dead) và nói rõ tự sửa trong bao lâu.
- Commit ngay trong cùng lượt (kèm build hash), **không push**. `.git/hooks/post-commit` tự push khi có upstream ⇒ tạm `mv` hook ra, commit, trả lại, nói thật.
- Counter 0 / `castAttempts` đứng yên ⇒ đọc `lastReason`/`modeStatus` **trước** rồi mới đoán.

## Bẫy đắt nhất (full list: `PITFALLS.md`)
- **Cờ 1 writer + 0 clearer = latch chết**. Mọi nhánh `return` phải `rearm()`; "đang khoẻ" phải có cổng riêng + counter chứng minh watchdog chạy.
- **Bằng chứng hành vi = dấu thời gian hành động thật** (`lastMove`, `moveGoal`), không phải cờ mode (`animWait` true khi đang đánh là bình thường; bị pose chặn thì đọc `posePlaying`).
- **Tắt cooldown phải tắt CẢ sàn tự chế**: zero `row[2]` ⇒ `thCooldownLeft` rơi về `TH_MIN_DUR_MS=7000` ⇒ `readyCount 0`. Một switch phải return 0 ở cả hai chỗ.
- **Đừng suy cooldown từ row `_rtt`** (`row[1]` không phải due stamp). Đọc `KVPV_TH300.status(false).thGate`.
- **Entry ải phải luôn gọi `challenge(mapId)`**; `curWare` ở common scene là của ải TRƯỚC ⇒ dùng nó làm điều kiện là bỏ đúng cái call duy nhất.
- **`model.auto` là cổng một chiều** ⇒ deadlock hai đầu khi ải còn 1 quái; cần watchdog riêng theo stage identity.
- **Loop phải đếm 3 số** `stages|exits|enters`; thiếu `exits` không phân biệt "chưa vào" với "vào rồi ra".
- **Một policy có thể có nhiều cổng**: `grep -n <policy>` và **đếm cổng** trước khi tin "đã sửa xong".
- **Toggle/preset monitor phải đi qua HỒ SƠ** (`.kvpv-live/desktop-controls.json`), không `start()/stop()` trực tiếp.
- **Không hot-reload khi source đổi** (`AUTO_REBUILD_ON_FILE_CHANGE=false`): đọc `KVPV_V1.build` trước khi kết luận "code không chạy".

## Live
CDP `9222`, KVPV trong **iframe** `kvpv-tjqy-center.choingay.vn`, probe `.workbuddy-ai/output/cdp-frame-eval.cjs` (biểu thức inline `argv[2]`, escape `$`). "2 acc" = junction `C:\Users\admin\.kvpv-edge-link`; Default `...946`, Profile3 `...941`. Monitor = `npm run monitor` (3939, `/api/status`).
