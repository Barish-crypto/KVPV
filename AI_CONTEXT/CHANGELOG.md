# CHANGELOG — KVPV source changes

> Ghi lại **thay đổi source/build** có thể kiểm chứng bằng `git log`. Docs-only commits được ghi chú cuối bảng nhưng không phải source change.
>
> Quy ước: "Test" trong bảng là build + source review / bounded checks theo rule dự án; **không** có unit test suite. Harness `tests/forensic/` chỉ dùng cho forensic, không chạy live game.

| Thời gian | Commit / build | File chính | Nội dung | Lý do | Validation | Rollback |
|---|---|---|---|---|---|---|
| 2026-11-30 | Linh Lung tower attempt / `eb7f9ae50cd1` | `esm/modules/08-range-evidence.mjs`, `tests/forensic/kvpv-forensic-tests.mjs`, 3 generated bundle phụ | Goal tháp 305 + waypoint lệch góc từ lần đầu; focus emulation CDP | Linh Lung `validRange=false`, d kẹt 315/351 dù có target | harness 44/44; watcher chưa bắt được cửa sổ target để verify | rollback về `75450bebe143` nếu monitor sau xác nhận regression |
| 2026-11-30 | TH300 unstick / `75450bebe143` | `esm/modules/08-range-evidence.mjs:785/3589/3785`, `tests/forensic/kvpv-forensic-tests.mjs`, 3 generated bundle phụ | Cast band 5→8; off-band positioning guard; bỏ radial in-flight guard | Kẹt THIEN_QUAN d=304/316 có target nhưng không cast | harness 44/44; CDP verify HP boss giảm 41.27B/208.7B trong 5s; fastCasts tăng | trả cast band về 5 và khôi phục 2 guard; build `d91538504d1a` |
| 2026-11-30 | CDP trace automation (2 acc) | `scripts/cdp-trace-collect.cjs`, `.kvpv-live/diagnostics/cdp-trace-*.json`, `HANDOFF.md:15.6/15.7` | Collector theo execution context, tự export 2 trace/60s | Beacon HTTPS→localhost thất bại; CDP là kênh tự động cuối | 2 actor OK, 0 conflict sau fix P1-6; acc `941` duplicate ACK; build không đổi `d91538504d1a` | tắt script, đóng CDP 9222 |
| 2026-11-30 | Auto trace bridge / `a21edf574ac4` | `esm/modules/02-scene.mjs` (temporary), `HANDOFF.md:15.6` | Instrument tạm + local collector server 8766; extension tự inject qua artifact watch | User yêu cầu automation toàn phần; bỏ thao tác Console | harness 44/44, build OK; cleanup bằng revert commit | khôi phục backup `02-scene.auto-trace.backup.mjs`, rebuild, tắt server |
| 2026-11-30 | P1-6 runtime / `d91538504d1a` | `esm/modules/08-range-evidence.mjs:3785/3907`, `tests/forensic/kvpv-forensic-tests.mjs`, 3 generated bundle phụ | Trace 12 conflict/56 moveTo → guard `mover.running()` trước claim/move; `P1-6-RUNTIME-GUARD-STATIC` | BUG-07: 4 moveTo `08-centre-tap` trong lúc native move chạy | harness 44/44 PASS, `node --check` OK, `npm run build` OK | bỏ 2 guard; build về `e5ee67a17322` |
| 2026-11-30 | BUG-11/12 evidence (harness-only, build `e5ee67a17322` không đổi) | `tests/forensic/kvpv-forensic-tests.mjs` | Thêm `ACK-SCOPE-STATIC` + `SCHEDULER-SYNC-STATIC`; không sửa production source | BUG-11 POSSIBLE (owner-scoped, done guard, 2 event code); BUG-12 INERT (mọi callback hiện sync) | harness 43/43 PASS; **không rebuild** | bỏ 2 assertion harness; build giữ nguyên |
| 2026-11-30 | P1-6 evidence (harness-only, build `e5ee67a17322` không đổi) | `tests/forensic/kvpv-forensic-tests.mjs` | `D-07` clarified + `MOVE-RUNNING-GUARD-STATIC`; không sửa production source | BUG-07: lane reclaim không chứng minh moveTo conflict; `mover.running()` + standstill đã chặn | harness 41/41 PASS; `node --check` harness OK; **không rebuild** (không đổi ESM) | bỏ 2 assertion harness; build giữ nguyên |
| 2026-11-30 | P3-13 / `e5ee67a17322` | `esm/modules/16-phu-van-th.mjs:50`, `17-linh-lung-th.mjs:60`, `25-rune-boss.mjs:133-135`, `tests/forensic/kvpv-forensic-tests.mjs`, 3 generated bundle phụ | Identity guard trước `hooks.push`; `HOOK-DEDUPE-STATIC` | BUG-09: focus hook trùng sau init lặp | harness 40/40 PASS, `node --check` 3 file OK, `npm run build` OK | bỏ guard; với `25` gộp arrow inline lại |
| 2026-11-30 | P2-12 / `d2c7d98b934e` | `esm/modules/84-basic310-universal.mjs:92`, `esm/modules/71-kiem-khieu-basic.mjs:210`, `tests/forensic/kvpv-forensic-tests.mjs`, 3 generated bundle phụ | Tách guard `S.timer===null` khỏi `S.pollMs===ms`; thêm `REARM-STATIC` | BUG-10: timer bị huỷ nhưng pollMs giữ nguyên → mất re-arm | harness 39/39 PASS, `node --check` 2 file OK, `npm run build` OK | khôi phục điều kiện gộp cũ; bỏ `REARM-STATIC` |
| 2026-11-30 | P2-11 / `b6dcf04a47a7` | `esm/modules/81-tranh-ba-tu-phuong-pvp.mjs:164/188/212`, `tests/forensic/kvpv-forensic-tests.mjs`, 3 generated bundle phụ | `releaseDispatch()` ở claim-fail + transform cast + normal cast; thêm `P2-11-STATIC` | BUG-06: sender 100 giữ lease dù không cast | harness 38/38 PASS, `node --check` OK, `npm run build` OK | xoá 3 lời gọi `releaseDispatch()` mới; bỏ `P2-11-STATIC` |
| 2026-11-30 | P2-9 / `c00bc6266d16` | `esm/modules/02-scene.mjs:112/127`, `tests/forensic/kvpv-forensic-tests.mjs`, 3 generated bundle phụ | Capture `won`; xoá candidate mới thua, giữ settle-wait; `D-05` inverted + `DISPATCH-CLAIM-CLEANUP-STATIC` | BUG-05: failed claim để candidate nghẽn lane tới TTL | harness 37/37 PASS, `node --check` OK, `npm run build` OK | revert 4 dòng về `return select(...)===sender`; khôi phục `D-05` cũ |
| 2026-11-30 | P2-8 / `c2d471eac11e` | `esm/modules/02-scene.mjs:110/125`, `tests/forensic/kvpv-forensic-tests.mjs`, 3 generated bundle phụ | `claim()/forceClaim()` gọi `select(lane,at)` trước khi đọc `previous`; `D-02` inverted + `DISPATCH-PRUNE-STATIC`; resync bundle phụ từ build | BUG-05: candidate hết hạn tái dùng `firstSeen` cũ, thắng sender đang sống | harness 36/36 PASS, `node --check` OK, `npm run build` OK | bỏ 2 lời gọi `select(lane,at)`; khôi phục `D-02` cũ |
| 2026-11-30 | P2-10 / `6f18ccb9b508` | `09-range-keeper310.mjs:93/152-216`, `tests/forensic/kvpv-forensic-tests.mjs` | Xoá `withdrawDispatch()` + 10 call sites không có claim tương ứng; thêm `DEAD-WITHDRAW-STATIC` | BUG-06: withdraw chết luôn trả false, chỉ ghi `S.error` | harness 35/35 PASS, `node --check` OK, `npm run build` OK | khôi phục helper + 10 call sites từ commit trước |
| 2026-11-30 | P1-5 / `51b9ebda73b0` | `11-auto-tianquan.mjs`, `17-linh-lung-th.mjs`, `tests/forensic/kvpv-forensic-tests.mjs` | Guard `old.stop()` trước IIFE; thêm `LIFE-STATIC-6`, `T-14` | Ngăn timer/hook trùng nếu `initialize()` lặp | harness 34/34 PASS, `node --check` OK, `npm run build` OK | xoá 1 dòng guard mỗi file; bỏ 2 test mới |
| 2026-11-30 | P1-4 / `bbc9190a85a0` | `31-map-task-radar.mjs:314-317`, `tests/forensic/kvpv-forensic-tests.mjs` | Gate `R.key` theo kết quả executor; inversion `RC-04-STATIC`; thêm `T-13` | BUG-04: `no_verified_executor` vẫn latch key gây `already_entered` | harness 32/32 PASS, `node --check` OK, `npm run build` OK | revert 2 dòng về gán vô điều kiện |
| 2026-11-30 | P0-3 / `df16f5a5e42d` | `43-context-brain.mjs:20-21`, `tests/forensic/kvpv-forensic-tests.mjs` | Guard `old.stopAutoPve()` trước IIFE; inversion `LIFE-STATIC-1`; thêm `T-12` | BUG-03: bootstrap re-init tạo timer thứ 2 | harness 31/31 PASS, `node --check` OK, `npm run build` OK | xoá 1 dòng guard; khôi phục assertion cũ |
| 2026-11-30 | P0-2 / `ec3d5de3f550` | `08-range-evidence.mjs:3700-3706`, `tests/forensic/kvpv-forensic-tests.mjs` | Đổi chỗ validate goal và gán `KVPV_TH300_RUNNING`; thêm `TH300-STATIC` | BUG-02: flag true sau start thất bại làm 71/84 tự yield | harness 30/30 PASS, `node --check` OK, `npm run build` OK | revert 2 dòng; bỏ `TH300-STATIC` |
| 2026-11-30 | P0-1 / `958aa79a1368` | `04-engine.mjs:32992-33012`, `tests/forensic/kvpv-forensic-tests.mjs` | Chuyển `try{` lên sau `ST.busy=true`; inversion assertion `RC-08-STATIC`; thêm `T-10` | BUG-01: getter native ném trước try làm kẹt busy vĩnh viễn | harness 29/29 PASS, `node --check` OK, `npm run build` OK | revert 2 dòng `try{`; harness `RC-08-STATIC` về dạng cũ |
| 2026-11-30 | `a023411` / `54416ae14aaa` | `01-identity.mjs`, `32-thac-an-cd0.mjs`, manifest/index/api | Xoá 2 module đã chứng minh dead; dọn reference | Strict minimal code policy; actor lock đã ở bootstrap, cooldown rollback không dùng | build, catalog/import review, không test | revert commit (khôi phục file + manifest + index + api) |
| 2026-11-30 | `6d96e4a` / `810f87dc6fe4` | `72-desktop-control.mjs`, `build.cjs`, `12-basic-outside.mjs`, `08-range-evidence.mjs`, `README.md` | Dedupe validator, xoá state chết, alias local, metadata cleanup | Giảm complexity không đổi contract | build + source review | revert commit |
| 2026-11-30 | `805f677` / `f62ff6ba1194` | 8 module ESM | Xoá residual dead bindings và double validation | Sửa lỗi do đợt cleanup trước | build + source review | revert commit |
| 2026-11-30 | `6278a02` / `157f6d2d47e9` | `09-combat-engine.mjs`, `08-range-evidence.mjs`, `20-daily-trial.mjs` | Snapshot scope một lần/tick, bound evidence maps, clear copy timer | Hot-path cost; giữ revalidation trước cast | build + source review; CPU/RAM **không đo được** | revert commit |
| 2026-11-30 | `094fed9` / `5a79c117daa3` | `72-desktop-control.mjs` | Khôi phục `!PROFILE_KEYS.includes(k)` | VM smoke found real regression: mọi profile bị từ chối | build + VM smoke (bounded), profileSource own | revert commit |
| 2026-11-30 | `8a6bce6` / `e0e097e86b8b` | `build.cjs`, `live/runtime-bundles.cjs`, 3 module | Giảm build-time catalog construction 2→1 / 3→1; xoá 3 state field | Complexity reduction; runtime diff chỉ 3 field | build, syntax/hash/catalog/0-cycles/VM smoke; không test | revert commit |
| 2026-11-30 | `8cc83fb` / `23775f2b454d` | `02-scene.mjs` | `actorValid()` dùng immutable `W.__KVPV_OWN_ACTOR_ID` | Relogin actor divergence làm claim false forever | fixture own=true / foreign=false / restored=true; build | revert commit; không đổi actor lock nếu chưa có thay thế |
| 2026-11-30 | `0a1f8a7` / `7a54b6e4fb8e` | `09-modes.mjs` | Watchdog bỏ qua clear/forceClaim khi owner player `priority>=80` còn live | Tránh strip priority-100 PVP sender | fixture priority100 no-calls / priority60 recover; build | revert commit |
| 2026-11-30 | `8e0046c` / `c83119a48f56` | `11-auto-tianquan.mjs`, `17-linh-lung-th.mjs` | Track timer/hook; API stop clear; start re-arm once | Timer/hook bị bỏ lại giữa các stop/start | repeated stop/start fixture; build | revert commit; **không** coi là fix orphan do live patch |

---

## Docs-only commits (không rebuild)

| Commit | Nội dung |
|---|---|
| `d7e6fd0` | Archive audit reports and P0 implementation status |
| `1d4e12b` | 5 forensic reports + `tests/forensic/kvpv-forensic-tests.mjs` (28/28 PASS) |
| `1d737ac` | `KVPV_REPAIR_MASTER_PLAN.md` |
| `72acec8` | 10 tài liệu `AI_CONTEXT/*.md` khởi tạo (1.139 dòng); docs-only, không rebuild |
| commit trong turn này | Bật chế độ runtime trace Console-only: snippet bounded 256 + `stop()` trong `HANDOFF.md:15`; cập nhật `CURRENT_STATE`, `TEST_REGISTRY`, `DEVELOPMENT_RULES`. Không source/build change |

> Các commit docs này không đổi build ID; `MANIFEST.json:buildId` vẫn `c83119a48f56`.

---

## Quy tắc ghi entry mới

Sau mỗi source change, thêm một dòng với đủ 7 cột: thời gian, commit/build hash, file, nội dung, lý do, validation (nêu rõ không có test nếu vậy), rollback. Không ghi "PASS" khi chỉ chạy source review; ghi đúng tên artifact đã kiểm tra.

Không ghi entry cho đến khi commit tồn tại. Nếu cần ghi trước commit, đánh dấu `PENDING COMMIT` và cập nhật trong cùng turn sau commit.
