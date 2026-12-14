# TEST_REGISTRY — KVPV

> Registry các cơ chế kiểm chứng hiện có. Không tạo test suite mới; không chạy live/game/browser.
>
> Rule nguồn: [DEVELOPMENT_RULES.md](./DEVELOPMENT_RULES.md) mục 2/5; bug và kỳ vọng test: [BUG_REGISTRY.md](./BUG_REGISTRY.md); queue: [TASK_QUEUE.md](./TASK_QUEUE.md).

---

## 1. Trạng thái test tổng quát

| Item | Giá trị | Class |
|---|---|---|
| `package.json` script `test` | KHÔNG CÓ (`package.json:5-11`) | CONFIRMED |
| Unit/integration suite | KHÔNG CÓ | CONFIRMED |
| Validation chuẩn | `npm run build` + source/bundle review | CONFIRMED |
| Live/game automation | CẤM; **ngoại lệ đã được user bật**: runtime trace Console-only, bounded, có `stop()` (`HANDOFF.md` mục 15). Không auto phát lệnh gameplay. | CONFIRMED user rule 2026-11-30 |
| Harness forensic | `tests/forensic/kvpv-forensic-tests.mjs` | CONFIRMED |
| Baseline harness | `TOTAL=28 PASS=28 FAIL=0` (lịch sử); hiện `TOTAL=45 PASS=45 FAIL=0`, exit 0 sau `TOWER-GOAL-STATIC` | CONFIRMED (chạy lại 2026-11-30) |

---

## 2. Harness forensic

**Lệnh:**

```bash
cd C:/Users/<USER>/Downloads/KVPV_TU_DONG_GITHUB_EXTENSION_FULL/KVPV_TU_DONG_GITHUB_EXTENSION
node tests/forensic/kvpv-forensic-tests.mjs
```

**Nguyên tắc:** không game data, không RPC, không native command. Có 2 loại:

| Loại | Ý nghĩa | Ví dụ |
|---|---|---|
| `REAL-SOURCE` | Import dispatcher thật từ `esm/modules/02-scene.mjs` với `now/context` mock, hoặc assert trên source text/catalog | D-01..D-08, RC-*-STATIC, LIFE-STATIC-*, SCAN-STATIC |
| `MODEL` | Miniature có nhãn, mô phỏng đường source có số dòng | T-01..T-09 |

**Nhóm case:**
- Dispatcher: D-01 starvation, D-02 stale `firstSeen`, D-03 multi forceClaim, D-04 context wipe, D-05 failed claim, D-06 dead withdraw, D-07 movement lane reclaim (với `MOVE-RUNNING-GUARD-STATIC`), D-08 frozen surface.
- Race/latch: `RC-08-STATIC`, `RC-01-STATIC`, `RC-02-STATIC`, `RC-04-STATIC`, T-01..T-05.
- Lifecycle: `LIFE-STATIC-1..5`, `SCAN-STATIC`, T-06..T-09.
- Engine latent: `ACK-SCOPE-STATIC` (owner/done guard/hai event code), `SCHEDULER-SYNC-STATIC` (mọi callback `every()` hiện đồng bộ).

Chi tiết từng case: `KVPV_REPRODUCTION_TEST_RESULTS.md` ở root.

---

## 3. Ma trận test theo task sửa

| Task | Test trước | Kỳ vọng sau | Ghi chú |
|---|---|---|---|
| P0-1 `04-engine.mjs` | `RC-08-STATIC` PASS (old order), `T-01` PASS | DONE: assertion inverted, `T-10` PASS, harness 29/29 | `try{` chuyển lên trước `bag()`; `T-01` giữ làm legacy control |
| P0-2 `08-range-evidence.mjs` | `T-08` PASS (legacy) | DONE: `T-08` control + `TH300-STATIC` PASS, harness 30/30 | `throw` trước flag; `T-08` giữ làm legacy control |
| P0-3 `43-context-brain.mjs` | `LIFE-STATIC-1` PASS (legacy), `T-06` PASS | DONE: assertion inverted, `T-12` PASS, harness 31/31 | `T-06` legacy control; brief PvE stop được ghi nhận trong BUG-03 |
| P1-4 `31-map-radar.mjs` | `RC-04-STATIC` PASS (legacy), `T-05` PASS | DONE: assertion inverted, `T-13` PASS, harness 32/32 | `T-05` legacy control; key chỉ latch khi có executor |
| P1-5 `11/17` init guard | `LIFE-STATIC-4/5`, `T-06` PASS | DONE: `LIFE-STATIC-6` + `T-14` PASS, harness 34/34 | `T-06` legacy control; không đổi stop-list |
| P1-6 movement | `D-07` PASS (lane reclaim model) | DONE: runtime trace 12 conflicts, `P1-6-RUNTIME-GUARD-STATIC`; harness 44/44 | Guard `08:3785/3907`; 8 conflicts native path |
| P2-8 dispatcher prune | `D-02` PASS (stale model) | DONE: `D-02` inverted (fresh `firstSeen` + re-settle), `DISPATCH-PRUNE-STATIC` PASS, `D-01/D-03/D-05` control, harness 36/36 | Không đổi freeze surface/priority/settle/TTL |
| P2-9 failed-claim cleanup | `D-05` PASS (candidate tồn tại) | DONE: `D-05` inverted, `DISPATCH-CLAIM-CLEANUP-STATIC` + `D-02/D-03/D-01` control, harness 37/37 | Settle-wait candidate vẫn được giữ |
| P2-10 dead withdraw | `D-06` PASS | DONE: `DEAD-WITHDRAW-STATIC` PASS, harness 35/35, grep sender = 0 | `D-06` vẫn giữ làm legacy dispatcher control |
| P2-11 `81` cleanup | `D-01/D-05` control | DONE: `P2-11-STATIC` PASS, control PASS, harness 38/38 | Native cast path giữ nguyên; `PLAYER_ASK_AT` không nằm trong file này |
| P2-12 re-arm | source review | DONE: `REARM-STATIC` PASS cho 84/71, harness 39/39 | `pollMs===ms` vẫn no-op khi timer sống |
| P3-13 hook dedupe | `T-06` control | DONE: `HOOK-DEDUPE-STATIC` PASS, control PASS, harness 40/40 | Identity-only; closure mới sau re-init vẫn identity mới |
| BUG-11 ACK | source review | DONE: `ACK-SCOPE-STATIC` PASS, harness 43/43 | Payload correlation vẫn thiếu; giữ POSSIBLE |
| BUG-12 scheduler | source review | DONE: `SCHEDULER-SYNC-STATIC` PASS, harness 43/43 | Callback hiện sync; giữ INERT |

---

## 4. Validation bắt buộc sau source change

1. Chạy harness; chỉ accept FAIL nếu đúng kỳ vọng trong bảng mục 3.
2. `npm run build`.
3. Review diff source/bundle: chỉ file/line được phê duyệt.
4. `git diff HEAD --stat -- esm build.cjs live runtime-v1.js package.json src` phải khớp phạm vi task.
5. Cập nhật `CURRENT_STATE.md`, `TASK_QUEUE.md`, `BUG_REGISTRY.md`, `DECISION_LOG.md`, `CHANGELOG.md`, `HANDOFF.md`.
6. Commit trong cùng turn, kèm build hash; không push.

---

## 5. Kiểm tra bị cấm

| Hành động | Lý do |
|---|---|
| `npm test` | Không có script; project rule cấm thêm |
| `node live/verify.cjs`, regression pin, export check | Bị loại bỏ theo user order |
| Mở game/browser, chạy live mode | Cần phê duyệt riêng |
| Dùng dữ liệu actor thật / phát lệnh gameplay trong harness | Harness chỉ mock |
| Ghi "PASS" khi chỉ review source | Phải nêu đúng artifact đã chạy |

---

## 6. Giới hạn bằng chứng

Harness chứng minh **cơ chế có thể thực thi** và cấu trúc source, **không** chứng minh lỗi đã xảy ra trong game. Mọi runtime occurrence còn thiếu trace có sequence number — xem [RISK_REGISTER.md](./RISK_REGISTER.md) và [CURRENT_STATE.md](./CURRENT_STATE.md) mục 4.
