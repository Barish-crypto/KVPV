# CODEBASE_AUDIT.md — KVPV V1

Audit read-only, thực hiện trước khi sửa code. Phạm vi: toàn bộ repo, trọng tâm là nguồn ESM canonical `esm/modules/*.mjs`. Không chạy test: theo chỉ thị trước đó của người dùng, suite test đã bị loại bỏ (`package.json` không còn script `test`); xác thực sẽ dùng `npm run build`, `node build-android.cjs` và rà soát nguồn. Cần đảo ngược chỉ thị này nếu người dùng yêu cầu chạy test lại.

## 1. Baseline (trước tối ưu)

| Chỉ số | Giá trị |
|---|---|
| File tracked | 404 |
| File `.mjs` | 131 |
| File `.js` | 147 |
| File `.cjs` | 33 |
| Module ESM trong manifest | 127 |
| Module nằm trong `initializedModules` | 125 |
| LOC nguồn ESM (`api.mjs` + `index.mjs` + `modules/*.mjs`) | 113.869 |
| LOC riêng `modules/*.mjs` | 98.280 → **99.065** (2026-12-03) |
| Module lớn nhất | `04-engine.mjs` — 46.498 → **46.526** LOC |
| Bundle `KVPV_V1_FULL.js` | 3.754.435 → **3.785.621** bytes |
| Bundle `KVPV_V1_ESM.js` | 3.754.450 → **3.785.282** bytes |
| Android userscript | 3.760.714 bytes (chưa build lại trong đợt 2026-12-03) |
| Build ID hiện tại | `54416ae14aaa` → **`cc950e9afd46`** |
| Dependency ngoài | `esbuild@^0.28.2` (dev) |
| `tsconfig.json` / `jsconfig.json` | không có |

Entry points:
- Runtime thật: `build.cjs` → `live/runtime-bundles.cjs::compileModuleRuntime(root, null)` → nhúng vào `KVPV_V1_FULL.js`, `KVPV_V1_ESM.js`, patch, Android.
- Catalog/ESM public surface: `esm/index.mjs` + `esm/manifest.json`. `build.cjs:105-115` chỉ dùng `index.mjs` để validate thứ tự import/init và hash, không nhúng vào bundle.
- Dashboard/native: `dashboard/server.cjs`, `edge-addon/native/host.cjs`, `live/desktop-controls.cjs`.

## 2. Kiến trúc hiện tại

- 127 module được khai báo trong `esm/manifest.json`; 125 module chạy bootstrap qua `__kvpvSafeInit`; 2 module (`04-engine.js`, `09-boss-unified.js`) nằm ngoài init order nhưng vẫn nằm trong control schema nên được cài khi dashboard bật.
- Module runtime được sinh ở `live/runtime-bundles.cjs:72-106`: import `initialize`, tạo `moduleInitializers`, `installOrder`, rồi `__kvpvSafeInit` cho bootstrap. Không có circular dependency giữa các module (các auditor độc lập đều tìm thấy 0 chu trình).
- `esm/api.mjs` có 261 getter `getKVPV_*`; 230 getter được module import và tồn tại trong bundle; 9 getter không được import.
- Các bản FULL (`KVPV_V1_FULL.js`, `KVPV_FULL_THIEN_QUAN.js`, `KVPV_PB_BOSS_DAILY.js`) là 3 bản sao byte-identical do `build.cjs:236-238` — chủ ý, không phải lỗi.

## 3. Phát hiện theo mức ưu tiên

### P0 — Bug / lỗi logic / bảo mật
Không phát hiện lỗi P0 trong phạm vi audit. Không đề xuất thay đổi scheduling, ownership combat hoặc native RPC.

### P1 — Trùng lặp/module dư/dependency nguy hiểm
Không có dependency cycles, không có module orphan sau đợt dọn `01-identity` / `32-thac-an-cd0` (đã commit `a023411`). Các module nhỏ dạng stub vẫn cần giữ vì mỗi module sở hữu một global + dashboard toggle + export name; gộp sẽ đổi public schema.

### P2 — Abstraction/thừa, trùng logic có tác động rõ

| Vấn đề | File | Bằng chứng | Phương án | Rủi ro |
|---|---|---|---|---|
| Entry ESM dư ở runtime | `esm/index.mjs` | 15.325 dòng, ~7.334 import hàm, ~7.330 re-export, 4 export map; `build.cjs:177` dùng runtime sinh riêng | Giữ làm catalog/public ESM surface; **không xóa vội** | Phá `export *`, public API và validation của build |
| Probe scope lặp trong hot path | `esm/modules/09-combat-engine.mjs` (số dòng cũ đã lệch) | **Đo lại 2026-12-03: `09-combat-engine.mjs` chỉ còn 1 ref `KVPV_FAR_SCOPE` (dòng import) — mục này đã sạch.** Vấn đề cùng loại còn nằm ở `08-range-evidence.mjs` (26 chỗ) | ✅ Đã xử lý ở `08-range-evidence` bằng cách truyền `kind`/`scope?.kind` vào `atPosition`/`tqStandStill`/`askGap` — xem §7 | — |
| Validator dashboard nhân đôi | `esm/modules/72-desktop-control.mjs:120-127` vs `:136-158` | `valid()` và `invalidReason()` cùng 18 field, cùng range | ✅ Đã gộp: `function valid(p){return invalidReason(p)==='unknown';}` | — |
| Guard red-dot lặp **20 chỗ** (đếm lại 2026-12-03; con số "~50" cũ là **sai**) | `esm/modules/01-red-dot-module.mjs` | Cùng tổ hợp `!owned() || !svipContext() || userUI || beforeTask()`: 6 chỗ có thêm `!S.enabled`, 14 chỗ không. Ngoài ra 1 chỗ `svipContext(redId===78)` và 2 chỗ **thiếu** `!svipContext()` (guard yếu hơn) — không gộp | ✅ Đã gộp thành `safeContext()` — xem §7 | Giữ nguyên reason `waiting_safe_context` và thứ tự short-circuit |
| Logic unreachable nhưng export vẫn live | `esm/modules/01-parallel-actions.mjs:127,198,215,365,426` | `S.enabled=false`, `start()` no-op → ~300 dòng dispatch/observe không chạy; watchGlobal `:430` vẫn live | **Không xóa**: index fan-out import mọi export | Xóa đổi public API |
| Churn array/Set ở 1ms tick | `09-combat-engine.mjs`, `50-companion-combat.mjs`, `08-range-evidence.mjs` (số dòng cũ đã lệch) | Cấp phát mới mỗi tick: `[..._rtt,..._wet]`, `.filter().map()` dựng Set, preview 4 selector, `role()` gọi 2-3 lần | ✅ Đã xử lý phần lớn — xem §7 (`#18`, `#19`) | Nhạy boundary cooldown; giữ revalidate khi đổi target/scope |

### P3 — Code chết/độ phức tạp thấp hơn

- ✅ `esm/modules/72-desktop-control.mjs`: `stageStopRevision` / `stageStopApi` đã xóa (kiểm lại 2026-12-03: không còn trong file).
- `esm/api.mjs`: 9 getter không được import (`:31 BUFF_INSPECT`, `:81 FREE_TQ_REWARDS`, `:108 MAP_TASK_ROUTER`, `:148 COMBAT_VISUAL`, `:150 ASK_GAP_MS`, `:152 MOVE_ATTACK`, `:158 SELF_INVINCIBILITY`, `:183 TOWER_SKILLS`, `:192 TQ_FOCUS`). `:148/:150` là API console có tài liệu; cân nhắc giữ toàn bộ vì `export *` là public surface.
- ⚠️ **`local_*` export chết: đếm lại 2026-12-03 là 102, không phải 11.** Tiêu chí chặt hơn: `let __esmLocalN` được `export {... as local_*}` nhưng **chưa bao giờ được gán** → giá trị export luôn là `undefined`. Phân bố: `04-engine` 37, `08-range-evidence` 10, `12-basic-outside` 10, `37-reborn-goals` 6, `86-tien-duyen-dai-chien` 6, `46-team-coordinator` 5, còn lại rải rác. **101/102 được `esm/index.mjs` import + re-export + đưa vào catalog object**, nên xóa phải sửa cả file catalog 15k dòng. **Quyết định: KHÔNG xóa** — lợi ích runtime bằng 0 (chúng vốn đã `undefined`), rủi ro đổi public surface + diff cơ học lớn. Ghi lại để biết đây là bẫy tiềm ẩn: ai import rồi gọi một trong số này sẽ `TypeError: not a function`.
- `live/runtime-bundles.cjs:162-171`: `profileRuntime`, `createProfileResolver`, `modulesForProfile`, `normalizeModuleSet`, `replaceRuntime` không có consumer trong repo; `moduleCatalog()` đọc manifest/schema tới 4 lần mỗi lần compile profile.
- ✅ `build.cjs`: `consolidatedSources=[]` đã bỏ khỏi build/metadata/MANIFEST (kiểm lại 2026-12-03).
- ❌ `esm/modules/12-basic-outside.mjs:206,212`: `pveBasic` và `basic` cùng giá trị nhưng **không alias được** — mỗi hàm gán một `__esmLocal` riêng (`__esmLocal1` / `__esmLocal2`), alias sẽ làm `export {__esmLocal2 as local_basic_2}` thành `undefined`. Giữ nguyên.
- ✅ `esm/modules/08-range-evidence.mjs`: `eligible(t, scope = status?.())` đã bỏ param `scope` chết (2026-12-03).
- ✅ `README.md:54` đã sửa: hiện ghi đúng `esm/index.mjs` là catalog/validate/public ESM surface, **không** được nhúng trực tiếp vào FULL.

### P4 — Chuẩn hóa, rủi ro thấp nhưng lợi ích nhỏ

- 119 bản sao byte-identical của `__captureESMFunction`, 26 bản `__captureESMMethod`, ~840 wrapper safe-call, ~80 timer-set/88 timer-clear, ~96 actor/halt check, 5.945 `local_*` export. Đây là output của pipeline sinh source; gom dùng chung đụng ~120 module và generator → **defer**.
- Ba bản FULL trùng nhau là intentional; không gộp.

## 4. Kế hoạch tối ưu (chọn nhóm nhỏ, an toàn trước)

Nhóm 1 — rủi ro rất thấp — **ĐÃ XONG** (kiểm lại 2026-12-03):
1. ✅ Xóa `stageStopRevision`/`stageStopApi` khỏi `72-desktop-control.mjs`.
2. ✅ Gộp `valid()` vào `invalidReason()` trong `72-desktop-control.mjs`, giữ nguyên reason tokens.
3. ✅ Xóa `consolidatedSources` khỏi `build.cjs` / metadata / MANIFEST.
4. ⚠️ Alias `pveBasic`/`basic`: **không làm** (phá `__esmLocal2` export). Bỏ `scope` default trong `08-range-evidence.mjs`: ✅ đã làm.
5. ❌ Xóa 11 `local_*` export chết ở P3 — **đã kiểm lại và quyết định KHÔNG làm**: thực tế có **102** export như vậy (không phải 11), và **101/102 nằm trong `esm/index.mjs`** nên xóa phải sửa cả catalog 15k dòng trong khi lợi ích runtime bằng 0. Xem chi tiết ở §3 P3.
6. ✅ Sửa `README.md:54`.

Nhóm 2 — rủi ro trung bình — **ĐÃ XONG** ở đợt 2026-12-03 (xem §7):
- ✅ `09-combat-engine.mjs`: mục "snapshot FAR_SCOPE" không còn áp dụng — file chỉ còn 1 ref (import). Phần cấp phát `.filter().map()` đã bỏ.
- ✅ Tái dùng buffer ở `50-companion-combat.mjs`; `role()` dedupe trong `08-range-evidence.mjs`.
- ✅ Rút guard red-dot thành `safeContext()` (20 chỗ).

Nhóm 3 — không tự ý làm:
- Xóa 9 getter `api.mjs`, gộp module stub, đụng `esm/index.mjs`, đụng `01-parallel-actions.mjs`, gom helper sinh source. Cần phê duyệt riêng vì đổi public API/schema.

## 5. Xác thực

- **Không chạy test** theo chỉ thị hiện hành; `package.json` không còn script `test`.
- Sau mỗi nhóm: `npm run build`, `node build-android.cjs`, kiểm tra `manifest.modules` = số file `.mjs` = số import initialize trong `index.mjs`, kiểm tra import/export bằng grep/source review.
- Không có benchmark CPU/RAM thực tế trong môi trường này; sẽ chỉ báo số liệu đo được (LOC, số module, kích thước bundle, build hash). Các cải thiện CPU/RAM ở mức hot-path được mô tả là **dự kiến**, không phải đo lường.

## 6. Kết luận ngắn

Codebase ổn định về cấu trúc, không có cycle, không còn module orphan sau đợt dọn trước. Độ phức tạp lớn nhất nằm ở `04-engine.mjs` (46k LOC) và lớp catalog `esm/index.mjs` (15k LOC) — cả hai đều là public/runtime-critical, không nên đụng trong đợt tối ưu nhỏ này. Các thay đổi an toàn nhất nằm ở state chết, validator nhân đôi, alias local và metadata build.

---

## 7. Re-audit 2026-12-03 — kết quả thực thi

Đợt này đóng Nhóm 1 và Nhóm 2 của §4, đồng thời rà riêng `04-engine.mjs` (chỉ đọc).
Build cuối: **`cc950e9afd46`**. Không chạy test theo chỉ thị hiện hành.

### 7.1 Bốn thay đổi đã áp dụng

| # | Commit | File | Nội dung | Build |
|---|---|---|---|---|
| 17 | `a4ef359` | `08-range-evidence.mjs` | `atPosition(r,kind)` nhận kind từ ngoài; `castReady` truyền `scope?.kind`; dedupe `role()` ở `settle`/`basicPendingBlocks`/`tqTuyetHocOwned`/`tqActiveRowReady`; bỏ param `scope` chết của `eligible(t)` | `9998fa628f6b` |
| 18 | `477840c` | `01-red-dot-module.mjs`, `50-companion-combat.mjs`, `09-combat-engine.mjs` | `safeContext()` thay 20 chỗ guard lặp; `playerSkill` bỏ spread mảng; `SCAN_CONTEXT_KEYS` hoist; `knownBefore`/`known` dựng Set trực tiếp; `enabledIds` short-circuit khi không có transform | `fe6175a11c2b` |
| 19 | `c70f536` | `08-range-evidence.mjs` | `tqStandStill(kind)` nhận kind; `atPosition` truyền vào → mỗi lần `atPosition` còn **1** probe thay vì 2; `stopHook` và nhánh dispatch truyền snapshot có sẵn | `29e57ae16036` |
| 20 | `581200b` | `08-range-evidence.mjs` | `tick()` dùng chung 1 snapshot `scope` cho `effectiveScanMs`/`restartScanTimer`/`askGap` → **2 probe/tick còn 1** | `cc950e9afd46` |
| 21 | `80e8f15` | `04-engine.mjs` | F1: ghi `tuVuot.yieldExitError` thay vì `catch(_){}`, expose trong status | `68d70d0247d1` |
| 22 | `cb86542` | `04-engine.mjs` | `exitDungeon` trả `false` khi native vắng mặt thay vì `undefined` im lặng | `dcebf1a00b20` |
| 23 | `4a0b1d9` | `50-companion-combat.mjs` | Xóa nhánh non-blocking **không thể chạm tới** trong `approach()`: far-ring đã return sớm ở trên nên `blocked()` luôn `true`; bỏ closure → hết 6 probe `status()` mỗi lần kiểm approach | `c0547d07464c` |
| 24 | `9079276` | `20-daily-trial.mjs` | Exit một lần (`p.exitSent`) + nhánh FIGHT/`WAIT_RETURN` không timeout → native `rqEtScene(0)` bị nuốt là giữ lease `combat` vĩnh viễn. Thêm retry 15s×6 (`EXIT-ACK-TIMEOUT`), `returnTimeoutMs` 60s (`RETURN-ACK-TIMEOUT`), reset `p.returnAt` khi quay lại map | `0e484e0eabd7` |
| 25 | `029ca9f` | `48-guild-boss.mjs` | Cùng lớp lỗi #24: `p.endExitSent` một lần + `p.entered && !common()` không timeout + `hold()` renew lease mỗi tick. Gom về `exitRetry(p,rpc,now)` dùng chung cho 2 nhánh exit, thêm `RETURN_TIMEOUT_MS`, reason mới `team_boss_exit_ack_timeout` / `team_boss_return_ack_timeout` / `current_activity_exit_ack_timeout` | `4880c7acb625` |
| 26 | `ccfcac5` | `14-eight-floor.mjs` | Nhánh `phase==='EXITING'` return trước khi kịp gửi lại, trong khi `renew('combat')` chạy mỗi tick → lease bị giữ vĩnh viễn. Thêm `exitRetryMs` 15s × 6, `exitGaveUp` chặn renew, reason `exit_ack_timeout` | `a84b1729d573` |
| 27 | `3b27ef7` | `16-strongest-team.mjs` | Cùng lỗi #26 ở module Thất Thế Chiến. `EXIT_RETRY_MS`/`EXIT_MAX_TRIES`, gate `renew` bằng `exitGaveUp`, reset trong `release()` | `b10597e76f60` |
| 28 | `7c0ae62` | `63-peak-completion.mjs` | Exit chỉ gửi **một lần mỗi ngày** (`S.exitKey!==today`); native từ chối là kẹt map Peak tới nửa đêm với `completed_waiting_exit`. Thêm retry 15s × 6, reason `peak_exit_ack_timeout`, reset khi sang ngày | `14f4e3e95b6e` |
| 29 | `b05f5e4` | `23-beast-island.mjs` | Đường daily (không phải infinite) cũng one-shot: `d.inside && phase==='EXITING'` không nhánh nào reset/retry. Dùng lại `INFINITE_EXIT_RETRY_MS`/`MAX_TRIES` có sẵn, `exit()` reset bộ đếm khi vào EXITING mới | `ab0bb3bae044` |
| 30 | `66c1afa` | `60-quiz-auto.mjs` | `S.joinKey===joinKey` chặn gửi lại `rqEtScene(6901)` cả ngày. Thêm `JOIN_RETRY_MS` 20s | `d024fb1ad964` |
| 31 | `f3235d7` | `71-kiem-khieu.mjs` | `once(key+'/enter')` lưu `localStorage` nên entry bị từ chối là mất cả cửa sổ event. Retry 20s **chỉ cho entry**; các bước khác vẫn once-per-window vì gửi lại sẽ double-spend | `431811c9b0b5` |
| 32 | `70d14c2` | `01-red-dot-module.mjs` | `exit_timeout_waiting` giữ `F.pending` + `F.exitSent` nên không bao giờ gửi lại; actor nằm lại map chiến tuyến. Gửi lại theo nhịp 30s, `F.pending.tries` hiện trong status | `9f30fe51c5a7` |
| 33 | `69acc9d` | `25-rune-boss.mjs` | Cùng lớp F1: `try{exitDungeon()}catch(_){}` ở nhánh `yield_event` khi kẹt map 2201. Dấu 15s đã đóng trước khi gọi và reason sau đó đọc như "nhường event bình thường". Ghi `S.eventExitError` (native vắng mặt **hoặc** throw), expose trong status | `eec56d10ffe5` |
| 34 | `4b5b5b2` | `01-red-dot-module.mjs` | Tự soát #32: giữ `F.blocking=true` trên nhánh retry để không đổi ngữ nghĩa `blockingRedIds` (đường <30s vẫn set, đường retry thì không) | `e45d91e59243` |
| 35 | `cf4e703` | `61-peak-chest.mjs`, `70-four-worship.mjs` | `pending` không có timeout: ACK 5038 bị mất → rương tầng 9 khoá cả ngày; `70` còn **persist `pending` qua `_handoff`** nên sống qua cả reload. Thêm timeout 20s/30s, clear row, reason `ack_timeout_will_retry` / `count_ack_timeout_no_retry`. An toàn double-spend vì `claimed` chỉ set trong `ack()`, `sent` đã giữ key | `51e5d27ecad7` |
| 36 | `e96a204` | `64-eight-chest.mjs`, `69-marry-rewards.mjs` | Cùng lỗi #35: `64` y hệt `61`; `69` thì một ACK mất làm **chặn toàn bộ** các row thưởng còn lại vì check `pending` return trước vòng lặp row. `sent.add` đã chạy lúc gửi nên clear row không gửi lại | `e235d04fa09d` |
| 37 | `0f8f6db` | `01-red-dot-module.mjs` | `new Date(Number(W._Sa?.svrTime ?? Date.now())).getDay()` không có kiểm tra hợp lệ: `svrTime=0` (không nullish nên `??` không cứu) → `new Date(0)` = **Thứ Năm**, chọn sai row thưởng tuần 956. Áp cùng cửa sổ kiểm tra như `serverMs()`: `>1e12` và lệch ≤12h | `671e8ba12e71` |
| 38 | `8702491` | `01-red-dot-module.mjs` | Xóa nhánh `if(T.pending){T.reason='waiting_other_compose_ack';return;}` trong `runCompose` — **không thể chạm tới** vì khối `if(T.pending)` đầu hàm return ở mọi nhánh, và `T.pending` chỉ được gán ở cuối hàm. Chỉ còn 1 comment giữ dấu vết | `fa5b0b7b97a3` |
| 39 | `582d80f` | `04-engine.mjs`, `17-linh-lung-th.mjs` | **Vào Linh Lung liên tục.** `followFloor` nhánh replay xoá `pending`, đặt `nextAt=+2s`, rồi `sendFloor` gửi `rqEtScene` mới — vòng lặp không có bộ đếm; `C.maxFloorsPerRun` khai báo nhưng **chưa từng được đọc**. Siết `maxFloorsPerRun` (mặc định 1) bằng `S.entries`/`S.maxEntries` + phase `entry-cap`; `start()` reset bộ đếm và nhận `options.maxEntries`; status thêm `entriesThisRun`/`maxEntries`. Facade: `enabled` mặc định `false`, `stop()` ghi latch bền theo actor, `start()` từ chối khi latch bật trừ `options.force===true` → `autoArm`, quest goals, progress planner, map radar đều không tự vào lại được | `1b1e486e5c6b` |
| 40 | `f765af1` | `29-quest-goals.mjs`, `33-progress-planner.mjs` | Hệ quả của #39: cả hai đặt `startedKey`/`towerOwned`/`lastTowerKey` **trước** khi gọi `start()`. Khi start bị từ chối, tick sau rơi vào `tower_goal_already_started_no_replay` vĩnh viễn. Chỉ nhận goal khi status trả về `enabled===true`, reason mới `tower_disabled_until_requested` | `67135d0fa49a` |
| 41 | `75d017a` | `17-linh-lung-th.mjs` | Latch #39 chỉ bật sau một lần `stop()`, nên profile mới (không có key) vẫn để `autoArm` bật tháp. Đảo mặc định: **thiếu key = đang tắt**, chỉ `start({force:true})` ghi `'0'`; status thêm `disabled`/`offKey` | `2a8381ee1354` |
| 42 | `5dc36d6` | `23-beast-island.mjs` | **Hạ boss xong không thoát map.** Mốc "vừa hạ boss" bị khoá cứng `S.lastBossTargetLevel===900`, nên acc đánh level khác (clone chuyển sang 800) không bao giờ arm `markBossRespawnWait` và không xin thoát: đứng nguyên scene 49 với `waiting_respawn` cho một boss đã chết. Đổi sang `bossLayer()===2` (phủ 700/750/800/850/900, vẫn bỏ qua layer-1 lv500). Cửa thoát thêm `!bossRespawnWindow(now).ready` để vào lại tay sau 2h không bị đá ra ở tick đầu. Đổi tên reason `boss_900_*` → `boss_wait_respawn_exit`/`boss_waiting_respawn` (không consumer nào khác) và in đúng level; `bossOrder` phản ánh override per-account | `655b102b8ade` |
| 43 | `606dbd9` | `08-range-evidence.mjs`, `84-basic310-universal.mjs`, `23-beast-island.mjs` | **Combo chưa mượt, 3 nguyên nhân riêng.** (a) `orderedBasic` đã lọc row ready + sắp theo damage đo được, nhưng chuỗi ask lại bắt đầu từ `basicCursor` xoay vòng → skill tốt nhất chỉ được thử đầu tiên 1/N lần, thực tế cast skill yếu hơn. Bỏ xoay vòng, đi từ head; chuỗi fallback 5 ứng viên vẫn giữ. `comboStatus().selection` → `damage_first`. (b) `84`/`23` return **trước** khối cast mỗi khi `|d-310|>5`, nên suốt lúc đi bộ về vòng 310 không cast được gì → nhân vật xen kẽ đi/đánh. Giờ vẫn cast khi còn xa hơn vòng (`d>315`), chỉ nhường slot khi đã gần hơn vòng hoặc `standStill` (TQ/LL/PV) giữ vị trí; cổng range native vẫn là trọng tài. (c) `resetVarietyMemo` cấp phát `new Map()` mỗi lần ask → đổi sang `clear()` cùng instance, không rác trong game frame | `9e3adc75212c` |
| 44 | `5fc1126` | `03-timeline.mjs`, `62-event-priority.mjs` | **Cột `priority` của `EVENT_SCHEDULE` gần như vô dụng**: cả `activeAuto()` và `reservation()` xếp theo "kết thúc sớm nhất" trước, `priority` chỉ còn là tie-break → event priority 1 có thể thua event priority 8 chỉ vì chạy dài hơn. Đảo lại: event **đang mở** vẫn thắng event chưa mở, nhưng giữa hai event cùng mở thì `priority` (số nhỏ = quan trọng hơn) quyết định, `end` xuống tie-break; hai event chưa mở vẫn xếp theo giờ bắt đầu gần nhất (trễ cửa là mất lượt). Áp cùng luật cho `manualReservation()` (tien_ma / chien_doi / tranh_ba_tu_phuong / tien_duyen / diet_tho_hao). `reservation()` + `hold()` mang thêm `priority`, `status().active` sắp cùng thứ tự và in `priority` | `ff7e3d6c9989` |
| 45 | `857ce59` | `00-far-scope.mjs` | **`tower()` quét tới 500 floor mỗi lần gọi**: nhánh fallback (khi actor không ở tháp — TQ, ngoài map) chạy `for(n=1..upper)` gọi `getCfgByLv(n)` để tìm scene hiện tại, và `tower()` bị gọi từ mọi đường `status()`/`basicRotation`/`maSkip`. CPU profile: `tower` **15,3%** self-time của cả tab. Thay bằng index `scene→floor` dựng **một lần** cho mỗi `ins` config (`Map`, "first wins" theo thứ tự tăng dần = đúng hành vi first-match cũ), key theo `ins`+`upper` nên đổi config/maxLv là rebuild. Kết quả: **1,8%** | `e92315583fd5` |
| 46 | `ae1ad97` | `01-red-dot-module.mjs` | **`hierarchyFor()` gọi trong comparator của `sort`**: `compareRedDotPriority` gọi `hierarchyFor(a)`+`hierarchyFor(b)` mỗi lần so sánh, mà `hierarchyFor` quét toàn bộ panel red-dot (`getRpsByPanelId` + `.some`) → O(n log n) lần quét panel mỗi lượt dispatch. Thêm memo `priorityOrderMemo` chỉ sống trong **một** lượt sort (`withPriorityOrderMemo`), `var` để không vướng TDZ vì `blockingRedIds()` định nghĩa sớm hơn. Kết quả: **2,96% → 0,23%** | `94f80ef9ff0f` |
| 47 | `d1df6ed` | `03-daily-core.mjs`, `46-team-coordinator.mjs` | **Chiến Tuyến chiếm tới :30 nên không kịp lập tổ đội trước Lãnh Địa.** Cửa sổ `lanhdia` mở **12:30**, nhưng `frontline` giữ tới `m<750` → hai acc còn trong map boss đúng lúc cần ở cảnh thường. Hạ `frontline` xuống `m<745` (và `m<1315` cho khung 21:30, áp **cả hai** khung), `EVENT_SCHEDULE.tientuyen` → `12:00-12:25`/`21:30-21:55`, thêm cờ `ldTeam` 745..750 và export `KVPV_DAILY.vnTime` để `46` đọc được giờ. `46` thêm `lanhdiaTick`/`lanhdiaTeamStep`: trong cửa sổ `ldTeam` dựng team **type 1 / map 2164** (main `creSerAreRoom` → `inviUserSARoom` → clone `agrInviUSARoom`), **không** vào map (job `lanhdia` 12:30 vẫn `rqEtScene` từng acc); có team khác → `other_team_preserved`, không phá. Cặp main/clone lưu `localStorage['kvpv.lanhdia.pair']` qua `setLanhDiaPair()` vì `KVPV_DAILY.config` là default in-memory (mất sau reload) và peer discovery không cross-profile | `9e505967f339` |
| 48 | `c23e096`, `90d9f09`, `529efb4`, `4945baf7`, `c5590dc`, `a887dde` | `04-engine.mjs`, `01-red-dot-module.mjs`, `46-team-coordinator.mjs`, `tools/module-scenarios.cjs` | **#47 chưa có tác dụng vì `vnTime()` có 3 bản.** Bản sửa `:25` chỉ vào `03`; `04:6921` và `01:4510` vẫn `750`/`1320`. `04.tick` là scheduler thật và `04.dispatch` **không** có cổng `ownsProgression` như `03` → vẫn `enter('tientuyen')` + `rqEtScene(2151/2152)` trong 12:25–12:30. `01` thì không bao giờ chạy nhánh `!clock.slot → exitDungeon` trong khoảng đệm → actor nằm lại map 21/68. Sửa bằng **uỷ quyền** (`04` → `window.KVPV_DAILY?.vnTime`, `01` → `__getKVPV3()?.vnTime`), giữ fallback nhưng sửa hằng số + bổ sung `ldTeam`. Kèm 4 lỗi `46`: thiếu cổng `idleReason()` trước khi đốt `actionAttempts` (chỉ `requestExpGroup()` reset → mất team cả ngày), `lanhdiaTick` đặt sau cổng `transport`, `attach()` bỏ hook mà không hoàn nguyên descriptor (A→B→A kẹt vĩnh viễn), `receive()` không try/catch. Thêm 12 case `clock:*` + 3 bất biến tĩnh so khớp **giá trị** với `03` (không dùng blacklist) | `7fc4ccf8d539` |
| 49 | `1a4b2c4` | `03-daily-core.mjs`, `01-red-dot-module.mjs`, `04-engine.mjs`, `tools/module-scenarios.cjs` | **Khung tối bị cắt oan 5 phút.** `:25` ở khung trưa chỉ tồn tại vì Lãnh Địa mở `12:30` cần 5 phút đệm dựng tổ đội; khung tối không có event nào tiếp sau nên `21:30-21:55` chỉ mất 5 phút boss. Trả khung tối về `21:30-22:00` (`frontline` `m<1320` + `EVENT_SCHEDULE.tientuyen`), giữ nguyên `:25` ở khung trưa — bất đối xứng **có chủ ý**, ghi trong comment `03.vnTime()`. Bảng lịch fallback của `04` còn ghi `12:00-12:30` (đúng giá trị đã gây lỗi #48) → đồng bộ + thêm bất biến so **slot string** giữa `04` và `03`. 13 case `clock:*` (`21:59` mở, `22:00` đóng) | `642586479458` |
| 50 | `1a4b2c4` | `04-engine.mjs` | **Hai scheduler cùng gửi `rqEtScene` cho một cửa sổ.** `03.redDotTick` (do `01.tick` gọi mỗi tick) chạy `dispatchFixedWindowV102` với 7 case, và `04.dispatchFixedWindowV102` có **đúng 7 case đó** — hai bộ đếm thử độc lập (`03.timedEntryState` vs `04.attempts`) đều bắt đầu từ 0 nên cả hai đều gửi. Gating cả `04.dispatch()` là quá rộng (mất dungeon không hẹn giờ), gating chỉ hàm switch là chưa đủ (còn khối `c.territory`/`c.frontline` thứ hai ở cuối `04.dispatch`, đối ứng `03:4306`) → thêm `if(__getKVPV58()?.ownsProgression?.())return false;` ở đầu hàm + cờ `redDotOwnsEvents` cho hai nhánh cuối. `follow()` không đụng | `642586479458` |
| 51 | `45bf777`, `4801720` | `09-modes.mjs` | **Kẹt Thiên Quan vĩnh viễn vì ngân sách thoát theo level không bao giờ hồi.** Live 2 acc: `lastExitReason=level_cap`, `stageExit{exits:2,cap:2,unverified:0,emptyMs 149s/174s}`, `curWare=3/3`, 0 quái, không cast 148s/176s. Ngân sách `FAR_STAGE_EXIT_MAX_PER_LEVEL=2` là **vĩnh viễn**, mà level chỉ đổi khi ải tiến — ải lại không tiến được vì chính nó đang đóng băng → deadlock. Thêm `FAR_STAGE_EXIT_SLOW_MS` (= `FAR_STAGE_EXIT_COOLDOWN_MS` 180 s): hết ngân sách thì nhả một slot sau cửa sổ đó, `unverified_cap` cũng vậy; `farStageCapAt`/`farStageUnverifiedCapAt` đo từ lần thoát làm đầy ngân sách; `status().stageExit` thêm `slowMs`/`capReleaseInMs`. Override `KVPV_FAR_STAGE_EXIT_SLOW_MS` **chỉ đọc**, không `??=` lên `window` (bản đầu ghi đè làm default 300000 bị kẹt ở 600000 sau rebuild) | `396fa85ba8f5` |

Nguyên tắc đã giữ ở cả 4 đợt: không memoize `status()` xuyên tick (rủi ro stale ở biên inside/outside), không đổi ownership/cooldown/gate/RPC, giữ nguyên thứ tự short-circuit của mọi guard.

### 7.2 Rà `04-engine.mjs` (46.526 LOC) — chỉ đọc, không sửa

| Mã | Mức | Phát hiện |
|---|---|---|
| F1 | 🟡 | **`exitDungeon()` bị nuốt lỗi im lặng** — dòng 7084: `try{exitDungeon();}catch(_){}` trong nhánh nhường map khi `EVENT_PRIORITY.hold()` phase `opening`. Nếu exit thất bại, không ghi `lastError`/reason/unverified, mà `tuVuot.yieldExitAt` đã đóng dấu **trước** nên lần retry kế bị hoãn 15s. Đây là đường exit duy nhất trong repo không có verify — các đường khác đều verify sau 3s và có trạng thái `exit_unverified`. |
| F2 | 🟢 | **Timer discipline sạch.** 18/20 điểm tạo timer dùng registry chung `__getKVPV94()?.timers`. 2 chỗ dùng `setInterval` trần (`:30562` Linh Lung 9.2.3, `:30781`) nhưng **đều có `clearInterval` tương ứng trong `stop()` của chính controller** (đã đối chiếu từng cặp). Không có rò rỉ. |
| F3 | 🟢 | **Không có lỗi gọi nhầm `stop`/`tick`.** 4 `function stop()` và 3 `function tick()` cùng tên ở cấp module trông như shadowing, nhưng chúng nằm trong các IIFE riêng; bundle có `stop2/stop3/stop4/stop5`, `tick2` là do esbuild flatten IIFE khi đóng gói, **không phải lỗi source**. Đã bác bỏ giả thuyết. |
| F4 | 🟢 | **Không có rò rỉ timer kiểu #90/#91.** Toàn bộ 32 điểm gán `S.timer=` đều có đường clear trong `stop()` cùng controller. 463 `catch`, chỉ 2 cái rỗng (`:7084` = F1, `:30158` = fallback `kind=null` vô hại). |

Kết luận F: `04-engine.mjs` có kỷ luật vòng đời tài nguyên tốt hơn phần còn lại của codebase. Vấn đề không phải rò rỉ mà là **khả năng quan sát** — một số nhánh thất bại im lặng (F1 là ca rõ nhất).

### 7.3 Đề xuất chưa thực hiện

- **F1** — ✅ **ĐÃ SỬA** (commit `80e8f15`, build `68d70d0247d1`): `catch(_){}` → `catch(e){tuVuot.yieldExitError=String(e?.message??e);}`, xóa lỗi khi thành công, và thêm `yieldExitError` vào block status của `tuVuot`. Không đổi luồng retry 15s. — ✅ **Bịt nốt lỗ hổng** (commit `cb86542`, build `dcebf1a00b20`): `exitDungeon` giờ trả `false` khi native vắng mặt (`typeof fn!=='function'`) và `true` khi đã gọi, thay vì trả `undefined` im lặng; nhánh yield ghi `'exitDungeon_unavailable'`. 12 call site còn lại đều bỏ qua giá trị trả về nên tương thích ngược; `03-daily-core.mjs` có bản `exitDungeon` riêng, không bị ảnh hưởng.
- **P3** — 11 `local_*` export chết: chưa xóa, chờ duyệt (đổi public surface `export *`).
- **`askGap()`** vẫn probe `status()` ở 5 call site ngoài `tick()` (dispatch/combo/status). Chưa tối ưu vì các chỗ đó không có snapshot sẵn trong cùng luồng.

### 7.4 Rà lớp "thất bại im lặng" ở đường vào/ra phó bản

Quét **143 điểm** gọi `rqEtScene`/`checkEnterScene` ngoài `02-scene.mjs`:

| Lớp | Số điểm | Kết luận |
|---|---|---|
| (a) có `typeof !== 'function'` + reason | ~23 | an toàn |
| (b) fire-and-forget `api()?.rqEtScene?.(…)` | ~120 | **an toàn có giới hạn** |
| (c) state machine verify cảnh sau đó | ~40 | an toàn |

Lớp (b) phần lớn nằm trong `enter(type,target,call)` của `03-daily-core`/`04-engine`; `follow()` bọc `C.enterTimeoutMs` 45s → `finish(false,…,120000)` nên chỉ mất 1 chu kỳ. `checkEnterScene` (gate client-side thật) chỉ được dùng ở **5** điểm: `60-quiz-auto:407`, `74-tien-ton-native-auto:135`, `04-engine:43460`, `02-scene.exit`.

**Hai chỗ duy nhất không có timeout nào** — đều giữ lease trong lúc chờ ACK:

| File | Trạng thái trước | Sau |
|---|---|---|
| `20-daily-trial.mjs` | `tick()` short-circuit `if(S.pending){processPending();return;}` nên nhánh `!common()→release()` **không bao giờ chạy**; `renew()` mỗi tick → lease sống mãi, `status()` vẫn báo `phase:'FIGHT'`, `reason:'native_dungeon_combat'` | ✅ #24 |
| `48-guild-boss.mjs` | `hold()` renew `combat` mỗi tick; `p.endExitSent` một lần; `p.entered && !common()` → `waiting_team_boss_return_ack` vô hạn | ✅ #25 |

Đây chính là lỗi mà `23-beast-island.mjs` đã ghi comment và đã sửa từ trước (`INFINITE_EXIT_RETRY_MS`/`MAX_TRIES`, *"the whole daily queue sat behind it for the rest of the day"*) nhưng chưa được port sang hai module kia.

**Quy tắc rút ra**: mọi nhánh state machine đang giữ lease cảnh phải có mốc thời gian dẫn tới `finish()/release()`. Một cờ `xSent=true` **không bao giờ** được là lần gửi cuối cùng nếu chưa verify ACK.

### 7.5 Quét hệ thống sau khi tìm ra lớp lỗi

Sau #24/#25, rà **toàn bộ** module giữ lease `combat` (9 file) và toàn bộ module có thể làm actor kẹt trong cảnh không-common:

| Module | Giữ lease | Trạng thái |
|---|---|---|
| `04-engine.mjs` | có | F1/F2 đã đóng (#21/#22); các nhánh exit còn lại đều qua `follow()` 45s |
| `14-eight-floor.mjs` | có | ✅ #26 |
| `16-strongest-team.mjs` | có | ✅ #27 |
| `20-daily-trial.mjs` | có | ✅ #24 |
| `23-beast-island.mjs` | có | infinite đã có từ trước; đường daily ✅ #29 |
| `24-summon-boss.mjs` | có | an toàn — `pending.at` timeout 30s + `release()` |
| `38-reborn-executors.mjs` | có | an toàn — `Date.now()-p.at>120000` → `waiting_arena_ack_no_retry` |
| `47-boss-team.mjs` | có | an toàn — `PENDING_TTL_MS` 120s xoá pending + `release()` |
| `48-guild-boss.mjs` | có | ✅ #25 |

Ngoài lease, lớp "kẹt actor trong cảnh lạ" (mọi job khác skip vì `!common()`):

| Module | Trước | Sau |
|---|---|---|
| `63-peak-completion.mjs` | exit 1 lần/ngày | ✅ #28 |
| `60-quiz-auto.mjs` | entry 1 lần/ngày | ✅ #30 |
| `71-kiem-khieu.mjs` | entry 1 lần/cửa sổ event (lưu `localStorage`) | ✅ #31 |
| `01-red-dot-module.mjs` (chiến tuyến 110) | `exit_timeout_waiting` không gửi lại | ✅ #32 |

Mẫu chung của cả 9 ca: **một cờ `*Sent`/`*Key` được đặt trước khi biết native có nhận hay không, và không có mốc thời gian nào phía sau**. Cách sửa luôn giống nhau: giữ cờ để khỏi gửi trùng, nhưng thêm `(now - lastSendAt >= gap)` để mở lại đường gửi, và một `gaveUp`/`timeout` reason để trạng thái kẹt không còn trông giống trạng thái chờ bình thường.

### 7.6 Ba lớp đã rà và **không** tìm thấy lỗi (để khỏi rà lại)

| Lớp | Cách rà | Kết luận |
|---|---|---|
| Rò rỉ timer | đếm `setInterval`/`setTimeout` vs `clearInterval`/`clearTimeout` trên 127 module, soi 6 module có `ci < si` | **Sạch.** Chênh lệch đều do `typeof W.setInterval`/`owner.setInterval` bị đếm trùng, không phải timer thật. 100% module có global API + timer đều gọi `stop` bản cũ trong `initialize()` (`old?.stop?.('reload')`, `__getKVPVn()?.stop?.()`, hoặc `prev.stop?.()`); `43-context-brain` dùng `stopAutoPve()` — cũng đúng |
| `catch` rỗng bọc hành động | 129 `catch(_){}`/`catch{}` toàn repo, lọc theo keyword hành động (`exitDungeon`, `rqEtScene`, `claim`, `Buy`, `setTarget`, `challenge`) | **Chỉ 1 ca thật** = #33. Còn lại là probe optional, `localStorage`/`sessionStorage`, `JSON.parse`, hoặc `notify.off` cleanup — im lặng là đúng |
| Trộn đơn vị thời gian | tìm dòng có cả `svrTime` và `Date.now()` | **Không có lỗi.** `_Sa.svrTime` là **epoch milliseconds** (xác nhận bằng `serverMs()` ở `03-daily-core:2081`, có kiểm tra `>1e12` và lệch ≤12h). 4 chỗ `svrTime ?? Date.now()` là fallback cùng đơn vị. `01-red-dot:3482` `new Date(svrTime).getDay()` đúng, chỉ thiếu sanity check như `serverMs()` |

Bài học từ #34: sau khi sửa một nhánh có `return`, phải đọc lại **toàn bộ** các cờ mà nhánh cũ set trước khi `return` — ở đây là `F.blocking`, thứ mà `blockingRedIds()` dùng để báo trạng thái ra dashboard.

### 7.7 Lớp "pending không timeout" (#35–#36)

Cùng họ với §7.5 nhưng đối tượng là **row `pending` chờ ACK**, không phải cảnh. Cách tìm: grep `if(<x>.pending)` rồi lọc những nhánh `return` mà **không có** so sánh thời gian.

| Module | Trước | Hậu quả | Sau |
|---|---|---|---|
| `61-peak-chest` | `pending` → `waiting_server_ack_no_retry`, không timeout | mất 1 ACK 5038 = mất rương tầng 9 cả ngày | ✅ 20s |
| `64-eight-chest` | y hệt | y hệt | ✅ 20s |
| `70-four-worship` | `pending` **persist qua `_handoff`**, không timeout | kẹt `waiting_count_ack_no_retry` qua cả reload | ✅ 30s |
| `69-marry-rewards` | `pending` chặn trước vòng lặp row | 1 ACK mất = chặn **mọi** row thưởng còn lại | ✅ 30s |

Điều kiện để sửa an toàn (đã kiểm từng module): phải chứng minh **clear row không gửi lại request**. `61`/`64` — `claimed` chỉ được `add` trong `ack()`, nên clear xong tick sau panel guard tự quyết lại; `70`/`69` — `sent.add(key)` đã chạy **lúc gửi**, nên clear row chỉ mở đường cho row khác, không double-spend.

**Dead code phát hiện, đã xử lý**: `01-red-dot-module:5031` `if(T.pending){T.reason='waiting_other_compose_ack';return;}` **không thể chạm tới** — khối `if(T.pending)` đầu `runCompose()` đã return ở mọi nhánh (ack / timeout 18s / waiting). Đã xóa ở #38 (`8702491`), chỉ giữ 1 comment giữ dấu vết.

**Verify**: `npm run scenarios:check` → `failures: []` sau toàn bộ #24–#47.

### 7.8 Các hợp đồng liên module đã kiểm (đừng kiểm lại)

| Hợp đồng | Cách kiểm | Kết quả |
|---|---|---|
| `62`/`63` đọc `_handoff().work` của `01-quest-priority` | so field với producer | `{actor,work:S.work}` — có thật, và là **tham chiếu sống** nên `work.dailyEnabled=true` có tác dụng. Không phải bug |
| `63` đọc `_handoff().claimed` của `61-peak-chest` | so kiểu | `claimed:[...S.claimed]` → array, `.includes()` an toàn |
| Khôi phục `Set` từ `_handoff` | grep `sent:same?c.sent` / `claimed:same?c.claimed` (thiếu `new Set`) | **0 hit** — mọi module đều `new Set(carry.x)`; không có nguy cơ `.has()` trên array |
| `65-marry-arena` | đọc nhánh pending | `PENDING_ACK_TIMEOUT_MS` kiểm **trước** mọi `renew` → lease luôn được nhả. Đúng |
| `24-summon-boss` | đọc nhánh pending | 30s + `release()`. Đúng |
| `38-reborn-executors` | đọc nhánh pending | `Date.now()-p.at>120000`. Đúng |
| `72-desktop-control` áp profile | đọc vòng lặp `schemaFiles` | Đã hardened: module không publish global thì `continue` + `pendingModules`, không còn `return` làm chết các module sau (bug cũ đã fix, có comment) |
| `frozenStageExit` (09-modes) | đọc toàn hàm | Logic verify-trước-cap, `stageExitMap`, `farExitSentKey` khớp nhau. Tem verify được xóa trong cửa sổ latch 8s của `KVPV_TQ_SCOPE.inside` → không có ca "thoát thành công bị tính unverified" |
| Day-key fallback | so `+2h` vs `+7h` | `63`/`20` fallback `+2h` (UTC+2) lệch với `70` (`+7h`). **Chỉ là fallback** khi `__getKVPVn()?.key?.()` vắng mặt, thực tế `KVPV_DAILY_CLOCK` luôn có → không sửa |

Ba lớp đã đóng hoàn toàn: **one-shot exit/entry** (§7.5), **pending ACK không timeout** (§7.7), và **`catch` rỗng bọc hành động** (§7.6). Từ đây muốn tìm thêm lỗi cùng họ phải đổi sang lớp khác (ví dụ: contract dữ liệu native, hay logic chọn target trong combat).

### 7.9 Công tắc Linh Lung (đang TẮT mặc định)

`17-linh-lung-th.mjs` giữ latch `kvpv.linhlung.off.<actorId>` trong `localStorage`:
**thiếu key hoặc `'1'` = đang tắt**, chỉ `'0'` = đang bật.

| Việc | Lệnh | Ghi chú |
|---|---|---|
| Xem trạng thái | `KVPV_LINHLUNG_TH.status()` | `disabled`/`manualStopped`/`offKey`; `tower.phase` phải là `off` khi đã tắt |
| **Bật lại (khi được yêu cầu)** | `KVPV_LINHLUNG_TH.start({force:true})` | Ghi `'0'`, gọi `armTianQuan()` + `tower.start()`, bền qua reload |
| Tắt lại | `KVPV_LINHLUNG_TH.stop()` | Ghi `'1'`, dừng timer, `syncMap()` |

Đường vào duy nhất là facade này: `autoArm()` (timer 1s), `29-quest-goals`, `33-progress-planner`, `31-map-task-radar` đều gọi `start()` và đều bị từ chối khi latch bật (`disabled_until_requested` / `manual_stopped`). Không module nào gọi thẳng `KVPV_LINHLUNG922.start()`.

Khi bật, mỗi lần `start()` chỉ cho **1 lượt vào** (`C.maxFloorsPerRun=1`); hết lượt thì phase `entry-cap` và phải `start()` lại. Đây là chốt chặn thứ hai cho vòng replay vô hạn ở #39.

**Lưu ý khi kiểm live**: `04-engine` cài `KVPV_LINHLUNG922` sau guard `if(__getKVPV50()?.installed)return;`, nên bản engine mới **chỉ có hiệu lực sau khi F5 tab game**. Reload extension không đủ — facade thì đổi ngay, còn `entriesThisRun`/`maxEntries` vẫn `undefined` cho tới lần F5 kế tiếp.

### 7.10 Thần Thú — boss level theo từng acc

`23-beast-island` **không** phân biệt được acc chính / acc phụ trong code: `tinhThanMainId` mặc định bằng `__KVPV_OWN_ACTOR_ID` của chính tab, còn `tinhThanCloneId` đang rỗng ở cả 2 acc → `mainActor===true` trên **cả hai** tab. Vì vậy level boss là **thiết lập per-account**, không phải nhánh code:

| Acc | Actor | Level | Cách đặt |
|---|---|---|---|
| Chính (`Default`) | `10228867268946` | 900 | mặc định `bossOrder=[900,900,900]` |
| Phụ (`Profile 3`) | `10228867268941` | 800 | `KVPV_BEAST_ISLAND.setBossLevel(800)` → ghi `KVPV_BEAST_BOSS_OVERRIDE_<actor>` |

`setBossLevel` ghi `localStorage` (bền qua reload) **và** `manualBossLevel` đi theo `_handoff`. `status()` phải cho `bossSelection:'manual_override'`, `bossLevel:800`, `bossOrder:[800,800,800]`. Đổi lại: gọi `setBossLevel(900)`.

Native quota `getMACurPsNum()` là **3 lượt dùng chung**, mỗi level chỉ có 1 row sống, nên mỗi lần hạ phải thoát map và chờ `BOSS_RESPAWN_MS` 2 tiếng mới vào lại. Đó là lý do cửa thoát sau khi hạ boss là bắt buộc, không phải tuỳ chọn — và là lỗi ở #42.

### 7.11 Event ngày — cột `priority` là quyết định (#44)

`EVENT_SCHEDULE` (`03-daily-core:2010-2046`) có cột `priority` (1 = honghoang … 20 = notice-only) nhưng **không** được đọc ở chỗ xếp hạng: cả `03-timeline.activeAuto()` lẫn `reservation()` đều so `a.end-b.end` trước, nên `priority` chỉ còn là tie-break. Một event priority 1 chạy dài thua event priority 8 kết thúc sớm hơn, dù cả hai đang cùng mở. `62-event-priority.manualReservation()` lặp lại y hệt cho nhóm thủ công.

Luật sau khi sửa (`ff7e3d6c9989`):

| Tình huống | Ai thắng |
|---|---|
| Một event đang mở, một event chưa mở | Event **đang mở** — luôn |
| Hai event cùng mở | `priority` nhỏ hơn → rồi `end` → rồi `start`/`key` |
| Hai event chưa mở | `start` gần nhất (trễ cửa là mất lượt) |

`reservation()`/`hold()` mang thêm `priority`; `status().active` sắp cùng thứ tự và in `priority`.

**Cố ý không đụng**: `deferInBossScope()` vẫn cho LINH_LUNG / PHU_VAN / TRU_TIEN / EXPEDITION thắng event (THIEN_QUAN không có trong danh sách nên TQ vẫn yield), và `23-beast-island.priority_over_event` vẫn cho Thần Thú thắng event. Đổi hai chỗ này là đổi lịch đánh boss, ngoài phạm vi yêu cầu.

Hiện **không** có hai event `auto` nào chồng giờ, nên hành vi hằng ngày không đổi — thay đổi là làm luật rõ ràng cho lúc có chồng lấn.

### 7.12 Tối ưu CPU `04-engine` — đo bằng CPU profile, không đoán (#45–#46)

Cách đo (tái lập được, script tạm ở `%TEMP%`): CDP `127.0.0.1:9222` → `Profiler.enable` + `setSamplingInterval:200` → `Profiler.start` → 6–8s → `Profiler.stop`, rồi cộng `hitCount` theo `callFrame.url` và theo `functionName`. Caller lấy từ `parentOf` (dựng từ `nodes[].children`). Song song: `Performance.getMetrics` lấy `ScriptDuration`/`TaskDuration` trên 10s để ra `%CPU`.

Trước khi sửa (đang ở Thiên Quan, scheduler `rảnh`):

| Chỉ số | Acc `…941` | Acc `…946` |
|---|---|---|
| Script CPU / 10s | **83,6%** | **97,3%** |
| Tỉ trọng `KVPV_LIVE_FULL.js` trong samples | **47,3%** | — |
| `tower` self | **15,3%** | |
| `status4` self | 4,97% | |
| `hierarchyFor` self | 2,64% | |
| GC | 6,5% | |

Sau #45+#46 (`94f80ef9ff0f`):

| Chỉ số | Trước | Sau |
|---|---|---|
| `tower` self | 15,3% | **2,15%** |
| `hierarchyFor` self | 2,64% | **0,23%** |
| `status4` self | 4,97% | **1,64%** |
| Tỉ trọng bundle KVPV | 47,3% | **26,4%** |
| `(idle)` trong samples | 3,2% | **43%** |

**Lưu ý khi đọc số**: hai lần profile rơi vào hai trạng thái game khác nhau (trước: trong TQ; sau: ngoài map, `job=rảnh`), nên `%CPU` thô **không** phải A/B sạch — nó trộn cả thay đổi tải. Bằng chứng đáng tin là **self-time theo hàm** (cùng cách lấy mẫu, cùng cỡ samples ~13k): `tower` và `hierarchyFor` vẫn bị gọi từ đúng những caller cũ (`statusImpl`, `packageScopeCheck`, `basicRotation`, `compareRegisteredDispatchPriority`) nhưng giá mỗi lần gọi đã giảm một bậc.

**Quy tắc rút ra**:
- Hàm `status()`/`skip()`/`rotation` chạy theo nhịp tick **không** được chứa vòng quét cấu hình (hàng trăm phần tử) — dựng index một lần, key theo instance config để tự invalidate.
- **Không** gọi hàm quét UI (`hierarchyFor`, `findPanel`, `blockingRedIds`) từ trong comparator của `sort`: chi phí nhân lên O(n log n). Tính khoá một lần trước khi sort.
- Đo bằng profiler trước và sau; `status()` một mình rẻ (1,4ms) **không** chứng minh cả engine rẻ — `tower()` rẻ 0,02ms vẫn ăn 15% CPU vì bị gọi hàng chục nghìn lần/giây.

### 7.13 Chiến Tuyến thoát `:25` + dựng tổ đội trước Lãnh Địa (#47)

Yêu cầu: đánh boss Chiến Tuyến tới **12:25** thì thoát, để actor chính lập tổ đội trước Lãnh Địa BOSS rồi mời actor phụ, actor phụ phải nhận lời. Chốt: mốc `:25` áp cho **cả hai** khung (12:00 và 21:30); tổ đội kiểu "phòng boss như Ma Thần" = team **type 1** thường, map **2164**.

**Vì sao `:25` là bắt buộc.** Cửa sổ `lanhdia` mở **12:30**. Nếu Chiến Tuyến giữ tới 12:30 thì hai acc vẫn ở trong map boss đúng lúc cần đứng ở cảnh thường để lập team — cửa sổ Lãnh Địa mở ra mà không có team. Năm phút 12:25–12:30 là khoảng đệm.

**`03-daily-core.mjs`**

| Chỗ sửa | Trước | Sau |
|---|---|---|
| `vnTime().frontline` | `m>=720&&m<750` / `m>=1290&&m<1320` | `m>=720&&m<745` / `m>=1290&&m<1315` |
| `vnTime()` | — | thêm `ldTeam: m>=745&&m<750` |
| `EVENT_SCHEDULE.tientuyen` | `12:00-12:30`,`21:30-22:00` | `12:00-12:25`,`21:30-21:55` |
| `window.KVPV_DAILY` | — | export `vnTime` |

`vnTime` được export vì `46` không có nguồn giờ nào khác — trước đây nó chỉ nhận cửa sổ qua event của `03`.

**`46-team-coordinator.mjs`**

Thứ tự nguồn cặp main/clone: `localStorage['kvpv.lanhdia.pair']` → `config.tinhThanMainId/CloneId` → peer. Hai nguồn đầu là **bắt buộc** vì:

- `KVPV_DAILY.config` được dựng lại từ default trong `03-daily-core.mjs:758` → set qua CDP là mất sau reload.
- Peer discovery **không** cross-profile: `BroadcastChannel` không qua được profile khác, relay native có thể tắt → `live.length` đứng ở 1 và cặp không bao giờ resolve (`waiting_both_accounts`).

Vì vậy có `setLanhDiaPair(main,clone)` (validate `/^[1-9]\d{4,24}$/`, chặn `main===clone`) + `readLanhDiaPair()`; `setLanhDiaPair` lộ ra API công khai và **phải chạy một lần cho mỗi profile**.

Luồng `lanhdiaTeamStep()`:

| Trạng thái | Hành động | Reason |
|---|---|---|
| có team khác type 1 | không làm gì | `other_team_preserved` |
| chưa có team, là main | `creSerAreRoom(1,'LANH DIA MAIN CLONE',2164,…)` retry 1500ms×6 | `waiting_team_create_ack` / `waiting_team_create_retry` |
| chưa có team, là clone | đọc `getAskLs(TeamTypeToFuncId[1])`, row `[1]===1 && [5]===main && [4]===1` → `agrInviUSARoom(1,row[2],row[4])` retry 800ms×8 | `waiting_main_invitation` / `waiting_clone_join_ack` |
| có team, thiếu clone | main `inviUserSARoom(1,1,[clone])` retry 1000ms×10 | `waiting_clone_invitation_ack` |
| đủ 2 người | dừng | `team_ready` |

**Không vào map 2164.** Job `lanhdia` 12:30 vẫn `rqEtScene` từng acc; team type-1 sống qua bước vào map. `lanhdiaTick` trả `false` ngoài cửa sổ `ldTeam` nên chuỗi `tick()` đi tiếp y như trước — ngoài 12:25–12:30 và 21:55–22:00 nó hoàn toàn không tồn tại.

**Không dùng `47-boss-team`**: `CreateStarsSecretTeam`/`InviteOutMapUserJoinTeam` gắn cứng map 2711/2371, không dùng được cho 2164. Đường type-1 dùng lại đúng RPC mà nhánh EXP và Đua Thuyền Rồng đã dùng.

**Verify**: build `9e505967f339` (127 module, syntax OK), `scenarios:check` → `failures: []`; live 2 tab `vnTime()` = `{hour:"14",minute:"25",frontline:null,territory:false,ldTeam:false}`; mô phỏng cửa sổ (stub `vnTime`+`rpc.creSerAreRoom`, không gửi gì lên server) cho ra `…946` → `creSerAreRoom`, `…941` → `waiting_main_invitation`.

**Bẫy ghi lại**: bản sửa `46` lần đầu bị ghi bằng **CRLF** (Python text mode trên Windows) → diff 662/572 dòng và hash build `7976cc5adab5`; chuẩn hoá về LF thì diff thật chỉ **92/2** dòng, bundle vẫn đúng 3.800.267 byte, hash `9e505967f339`. Sửa `.mjs` bằng Node `fs` + `.replace(/\r\n/g,'\n')`, **không** dùng Python text mode.


### 7.14 Một nguồn sự thật cho cửa sổ thời gian (#48)

Vòng rà soát này bắt đầu từ một câu hỏi hẹp — "#47 đã thật sự có tác dụng chưa?" — và câu trả lời là **chưa**.

**Ba bản sao, một bản được sửa.** `vnTime()` tồn tại ba lần:

| Bản | Vị trí | Sau #47 |
|---|---|---|
| Chủ sở hữu | `03-daily-core.mjs:932` | `720..745` / `1290..1315` + `ldTeam` ✅ |
| Scheduler | `04-engine.mjs:6921` | `720..750` / `1290..1320` ❌ |
| Red-dot | `01-red-dot-module.mjs:4510` | `720..750` / `1290..1320` ❌ |

**Hai scheduler cùng sống.** `03.dispatchFixedWindowV102` không chết — nó được gọi từ `01:5658` (`03.redDotTick`). Nhưng `04.tick` cũng chạy, và `04.dispatch` **không** có cổng `ownsProgression` như `03.dispatch`. Hệ quả: `04` vẫn `enter('tientuyen')` → `rqEtScene(2151/2152)` trong đúng 12:25–12:30.

**Hệ quả thứ hai, nặng hơn.** `01.runFrontline` có nhánh `if (!clock.slot && !F.exitSent) → exitDungeon`. Với `slot` còn hạn tới `750`, nhánh đó **không bao giờ chạy** trong khoảng đệm, nên actor nằm lại map 21/68 đúng lúc cần ở cảnh thường để lập tổ đội Lãnh Địa. Nói cách khác #47 mới đúng ở tầng "bảng cửa sổ", chưa tới tầng "hành động".

**Cách sửa.** Không xoá bản sao (fallback là thứ duy nhất cứu profile nạp `04` mà không nạp `03`), mà **uỷ quyền**:

- `04.vnTime()` gọi `window.KVPV_DAILY?.vnTime?.()` trước, thân cũ chỉ là fallback — và fallback được sửa cả hằng số **lẫn** `ldTeam` (thiếu `ldTeam` thì `46` nhận `undefined` → `clock?.ldTeam!==true` → không dựng team).
- `01.frontlineClock()` lấy `slot` từ `__getKVPV3()?.vnTime?.().frontline`, literal tại chỗ chỉ còn là fallback.
- `04` không ghi đè `vnTime` lên `window.KVPV_DAILY` (`14169` dùng `Object.assign` chỉ thêm `quickState`) nên uỷ quyền không đệ quy.

**Bốn lỗi khác cùng module, sửa trong cùng vòng:**

| Lỗi | Vì sao nguy hiểm |
|---|---|
| `46.lanhdiaTeamStep` thiếu cổng idle | `sendRetry` cộng vào `S.actionAttempts`, mà biến này **chỉ** `requestExpGroup()` reset → 6 lượt thử bị đốt lúc actor còn đang thoát map là mất tổ đội **cả ngày** |
| `46.tick()` đặt `lanhdiaTick` sau cổng `transport` | Cặp main/clone ở `localStorage`, không cần kênh; 2 profile khác nhau thì `BroadcastChannel` không qua được |
| `46.attach()` bỏ hook cũ mà không hoàn nguyên descriptor | A→B→A thì `startTeamBossCopy !== native` → kẹt `waiting_verified_start_handler` vĩnh viễn, `stop()` không còn descriptor để undo |
| `46.receive()` không `try/catch` | Là `receive()` duy nhất trong repo không bọc (so `72-desktop-control.mjs:181`), trái quy ước |

**Kiểm chứng.** 13 case `clock:*` trong `tools/module-scenarios.cjs`, dùng harness với `startMs` (harness stub `Date`, VN = UTC+7): 11:59 / 12:00 / 12:24 / 12:25 / 12:29 / 12:30 / 12:44 / 12:45 / 21:29 / 21:30 / 21:54 / 21:59 / 22:00. Cộng bốn bất biến tĩnh trên `esm/modules/*.mjs` (ba bảng cửa sổ + slot string của bảng lịch).

**Ba bẫy phương pháp, ghi lại vì cả ba đều từng cho kết quả sai:**

1. **`execSync` trên Windows chạy qua `cmd.exe`, và `^` là ký tự escape của cmd.** `git show c23e096^:...` bị ăn thành `c23e096:...` — tức là đọc **sau** khi sửa, nên phép kiểm âm đầu tiên báo "không bắt được" trong khi check hoàn toàn đúng. Luôn dùng **hash tuyệt đối** (`c080642`) khi làm phép kiểm âm.
2. **Blacklist giá trị cũ là check giả.** Bản đầu từ chối `m < 750` / `m < 1320`; một bản sao lệch thành `m < 740` sẽ **pass** dù sai y hệt. Thay bằng **so khớp giá trị với `03`**: đọc cặp `(start,end)` của `frontline`/`territory`/`ldTeam` từ `03` rồi buộc mọi bản sao khớp. Với `01` phải tìm dòng bằng literal `'1200'` vì file không có khoá `frontline:` (nó dùng `frontline:` cho object trạng thái handler).
3. **Test lỏng `/\.vnTime/` không phân biệt được uỷ quyền với "có nhắc tới".** `04` dài 46k dòng và nhắc `vnTime` khắp nơi, nên check đó pass trên cả bản **chưa** uỷ quyền. Phải khớp chính xác `window.KVPV_DAILY?.vnTime` / `__getKVPV3()?.vnTime`.

Cả ba bất biến đều được chứng minh **fail trên đúng lỗi nó sinh ra để bắt**, bằng cách tiêm lỗi vào source rồi `git checkout` khôi phục:

| Tiêm lỗi | Kết quả |
|---|---|
| `04` fallback `745` → `740` | `04-engine.mjs: front-line window 720-740,1290-1315 differs from 03` |
| `01` `745` → `740` | `01-red-dot-module.mjs: front-line window 720-740,1290-1315 differs from 03` |
| `04` `territory` `765` → `770` | `04-engine.mjs: territory window 750-770 differs from 03` |
| Khôi phục | `failures: []` |

**Quy tắc rút ra**: bảng cửa sổ thời gian là **dữ liệu**, không phải hằng số rải rác. Chủ sở hữu duy nhất là `03-daily-core`; mọi bản sao phải uỷ quyền và mọi fallback phải khớp giá trị với chủ. Bất biến phải kiểm bằng **so khớp giá trị**, không phải bằng danh sách đen — vì danh sách đen chỉ bắt được đúng cái sai đã biết.

**Đã đóng (#49)**: khung tối trả về `21:30-22:00`. Cắt `:25` ở khung trưa chỉ tồn tại vì Lãnh Địa mở `12:30` cần 5 phút đệm để dựng tổ đội; khung tối không có event nào tiếp sau (`ldTeam` chỉ `12:25-12:30`, `EVENT_SCHEDULE.lanhdia` chỉ `12:30-12:45`) nên cắt `:55` chỉ mất 5 phút boss mà không đổi lại được gì. Bất đối xứng này là **cố ý** và đã ghi trong comment của `03.vnTime()`.

**Ràng buộc nguyên tử — đừng gỡ một nửa.** Cổng `idle()` trong `lanhdiaTeamStep` và việc `04.vnTime()` uỷ quyền cho `03` phải đi **cùng nhau**. `idleReason()` đọc `quickState().job`, mà `quickState` bị `04:14169` ghi đè bằng bản của `04`; `04` chỉ đóng job `tientuyen` khi `!c.frontline`. Nếu ai đó hoàn nguyên riêng phần uỷ quyền (đưa `04` về mốc `750`) mà giữ cổng `idle`, thì suốt 12:25–12:30 `job` vẫn là `tientuyen` → `idle()` false → **không dựng tổ đội**, và lỗi sẽ hiện ra dưới dạng "team không bao giờ được tạo" chứ không phải "sai cửa sổ". Ngược lại, gỡ cổng `idle` mà giữ uỷ quyền thì `sendRetry` đốt 6 lượt trong lúc actor đang thoát map → mất team cả ngày. `tools/module-scenarios.cjs` chỉ ghim phần cửa sổ, **không** ghim cặp ràng buộc này.

### #50 — hai scheduler cùng gửi `rqEtScene` cho một cửa sổ (build `642586479458`, commit `1a4b2c4`)

`04.dispatch` không có cổng `ownsProgression`, trong khi `03.tick` có. Nhưng cổng đó **không** phải chỗ sửa đúng, và đây là phần cần đọc kỹ trước khi tin báo cáo trước:

- `03.redDotTick` (được `01.tick` gọi mỗi tick) **chỉ** chạy `dispatchFixedWindowV102` — 7 case: `dao_nguyen`, `vinh_du`, `tu_la`, `tranh_ba_dinh_cao`, `honghoang`, `tientuyen`, `lanhdia`. Nó **không** chạy `dispatch()` đầy đủ.
- `04.dispatchFixedWindowV102` có **đúng 7 case đó**, so khớp từng dòng. Nên khi `01` sở hữu progression, mỗi cửa sổ có **hai** người gửi, với hai bộ đếm thử độc lập (`03.timedEntryState` vs `04.attempts`) đều bắt đầu từ 0.
- Vì vậy gating cả `04.dispatch()` là **quá rộng** (mất toàn bộ dungeon không hẹn giờ mà `01` không chắc phủ), còn gating chỉ `dispatchFixedWindowV102` là **chưa đủ**: `04.dispatch` còn một khối `c.territory`/`c.frontline` thứ hai ở cuối (đối ứng `03:4306`) sẽ gửi tiếp sau khi hàm switch trả `false`.

Sửa: `if(__getKVPV58()?.ownsProgression?.())return false;` ở đầu `dispatchFixedWindowV102`, cộng cờ `redDotOwnsEvents` cho hai nhánh cuối của `04.dispatch`. `follow()` không bị đụng — job `04` tự mở vẫn do `04` theo.

**Kiểm chứng.** `scenarios:check` không chạm được nhánh này (hàm không export qua harness), nên đây là sửa bằng đọc source + build. Bất biến **dữ liệu** thì đã ghim: bảng lịch fallback của `04` từng ghi `tientuyen: ['12:00-12:30', ...]` — đúng giá trị đã gây ra lỗi nuốt khoảng đệm. Thêm check so **slot string** giữa `04` và `03`; tiêm lại `12:00-12:30` thì báo `04-engine.mjs: tientuyen slots 12:00-12:30,21:30-22:00 differs from 03`.

**Bài học**: "thiếu cổng `ownsProgression`" là mô tả **triệu chứng**, không phải vị trí sửa. Cùng một file có hai đường vào cùng một cửa sổ (switch + khối cuối), nên sửa một đường thì đường kia vẫn gửi.

### #51 — Kẹt Thiên Quan "hoài": deadlock của ngân sách thoát ải

**Triệu chứng người dùng**: "kẹt thiên quan hoài". Không có log, không có mốc giờ — nên bước đầu là **đọc trạng thái live** chứ không đoán.

**Cách đọc**: Edge đang mở cổng `9222`, nhưng `_Ba`/`KVPV_*` **không** nằm ở context của tab `play.choingay.vn` — game chạy trong iframe `kvpv-tjqy-center.choingay.vn`. `Runtime.evaluate` ở context tab chỉ trả `{}`. Phải `Runtime.enable`, bắt `Runtime.executionContextCreated`, rồi chọn context có `origin` chứa `choingay`. Đây là lý do một lần probe "không thấy engine" rất dễ bị hiểu sai thành "extension không nạp".

**Bằng chứng (cả 2 acc, cùng lúc)**:

| Trường | acc `...941` | acc `...946` |
|---|---|---|
| `curLv` / `curWare` / cần | 5004 / 3 / 3 | 9024 / 3 / 3 |
| quái còn sống | 0 | 0 |
| `TQ_AUTO_CONTROL.reason` | `waiting_stage_spawn` | `waiting_stage_spawn` |
| `farWatchdog.lastExitReason` | **`level_cap`** | **`level_cap`** |
| `stageExit` | `exits:2, cap:2, unverified:0, emptyMs 149 s` | `exits:2, cap:2, unverified:0, emptyMs 174 s` |
| `sinceCastMs` | 148 s | 176 s |

Đọc ra ngay: ải đã sạch quái ở sóng 3/3, không có boss, không cast được, và module **từ chối thoát** vì đã dùng hết 2 lượt thoát của level này.

**Vì sao thành deadlock vĩnh viễn**: `farStageExitLvExits` chỉ reset khi `curLv` đổi; `curLv` chỉ đổi khi ải tiến; ải không tiến được vì `challenge()` bị native từ chối khi `isInMission===true` (đúng lý do `waiting_stage_spawn` chặn press). Vậy đường tiến duy nhất là `exit()` — mà `exit()` đã bị ngân sách khoá. Ba cổng khoá lẫn nhau, không cổng nào tự mở.

**Sửa**: ngân sách thành **throttle có hồi**, không phải án chung thân. `FAR_STAGE_EXIT_SLOW_MS` = `FAR_STAGE_EXIT_COOLDOWN_MS` (180 s): hết ngân sách thì đợi hết cửa sổ rồi nhả lại một slot. `unverified_cap` áp cùng luật (nó cũng là ngân sách theo level, cũng kẹt vĩnh viễn nếu ải không đổi). Tốc độ thoát thật vẫn do `FAR_STAGE_EXIT_COOLDOWN_MS` quyết định, nên không thêm thrash.

**Một bẫy tự gây ra, ghi lại**: bản đầu viết `W.KVPV_FAR_STAGE_EXIT_SLOW_MS ??= 600000` theo đúng pattern của `KVPV_FAR_FROZEN_EXIT_MS`. Nhưng extension **reinject vào cùng document** (không reload), nên `window` giữ giá trị cũ; đổi default trong source sang 300000 mà live vẫn đọc 600000 (`status().stageExit.slowMs` tố cáo). Sửa: chỉ **đọc** override, không ghi default lên `window`.

**Live verify**: cả 2 tab nạp `396fa85ba8f5`, `slowMs:180000`. acc `941`: 5004 → **5005** (`ware` 1 → 2 → …). acc `946`: `lastExitReason` chuyển từ `level_cap` sang `far_stage_frozen`, `exits:2`, rồi về cảnh thường (map 7401, `mission:false`) và vào lại ải 2990 với `emptyMs` 640 ms — tức đã có quái. Cả hai hết `level_cap`.

**Bài học**: một "cap" theo khoá mà khoá đó chỉ đổi khi hệ tiến = deadlock nếu chính việc tiến cần cap đó mở. Mọi ngân sách chống thrash phải có **đường hồi theo thời gian**, không chỉ theo sự kiện.

### #52 — Kẹt Thiên Quan "hoài" (tiếp #51): `exit()` báo `ok:true` cho một lệnh server nuốt, và vòng retry vô hạn

**Triệu chứng (user)**: "actor chính bị thôi, actor phụ vẫn bình thường" — chọn cả hai: *đứng im, 0 quái, không đánh* và *đứng ngoài, không vào ải*.

**Bất đối xứng đo được** (cùng build `6ada34646f2e`, cùng code):

| | acc chính `...946` | acc phụ `...941` |
|---|---|---|
| map / type / scene | `2999` Thủy Nguyệt Động Thiên / 35 / 35 | `1001` Lạc Phượng Sơn / 0 / 0 |
| `curLv` / `curWare` / `needed` | 9027 / **3** / 3 | 5012 / 3 / 3 |
| `monsters.length` | **0** | **1** |
| `stageBossMatches` | **false** | **true** |
| `sinceCastMs` | **178 450** | 107 |
| `farWatchdog.exits` | 7 | 0 |
| `lastExitReason` | `unverified_cap` | `null` |

`TQ_SCOPE` báo `inside:true` cho **cả hai**, nên đây không phải lỗi scope (#51 đã xong). Acc chính đứng đúng trong ải, ở sóng cuối, nhưng **không có boss và không có quái**.

**Bốn lối thoát native, đo trực tiếp trên acc chính — cả bốn đều bị từ chối:**

| lệnh | kết quả |
|---|---|
| `controller.rqEtScene(0,1)` (đường `exit()` đang dùng) | trả `true`, gửi `TzzV [0,1]`, server trả `TyPB`, **map vẫn 2999** sau 6 s |
| `controller.rqEnterNextLvl()` → `ToCh` | gửi, **server không trả gì**, map không đổi |
| `controller.getSceneState()` → `TdKN` | gửi, map không đổi |
| `model.auto = true` (native tự vượt) | **bị reset về `false` ngay lập tức**, không có request nào |
| `challenge(2011)` | `checkEnterScene` từ chối vì `isInMission===true` |

Đọc `rqEtScene` đã de-minify xác nhận: `_Wot` là khoá gửi 20 s, và **giá trị trả về là `true` khi lệnh ĐÃ gửi** (`!0`/`!1` của nhánh cuối), không phải "scene đã đổi". Vì vậy `requestSceneExit()` trả `ok:true` một cách trung thực — nhưng **người gọi đọc `ok:true` như "đang thoát"**, và đó là chỗ sai.

**Vì sao thành vòng vô hạn**: `frozenStageExit` verify sau 3 s; map không đổi → `exit_unverified` → `farStageUnverifiedExits++`. #51 đã cho ngân sách này **hồi sau 180 s** (đúng, để không deadlock), nhưng hệ quả là: exit → bị nuốt → verify fail → cap → chờ 180 s → nhả → exit → … **mãi mãi**. Trước #51 là deadlock im lặng; sau #51 là livelock ồn ào. Cả hai đều không phải "biết mình kẹt".

**Sửa** — hai nửa của một contract:

1. `09-modes.frozenStageExit()`: một exit **đã gửi, server đã trả lời, map không đổi** không còn là ứng viên retry. Đếm `farStageIgnored` theo `stageKey = map/level/wave`; đủ `FAR_STAGE_EXIT_MAX_IGNORED` (3) thì đặt `farStageStalledKey`, **ngừng gửi** cho tới khi key đổi, và gọi `KVPV_SCENE_ENTRY_GUARD.recover()`. `status().farWatchdog.stageExit` có thêm `ignored/ignoredCap/stalled/stalledKey/stalledMs`.
2. `02-scene`: `KVPV_SCENE_ENTRY_GUARD.recover(reason)` — cổng user-UI / manual / event-hold / hidden / dead, throttle 10 phút qua `sessionStorage` (per tab), rồi gọi **`Main.instance.reloginHandler()`**.

**Bẫy đã vấp và ghi lại**: bản đầu của `recover()` gọi `W.location.reload()`. `02-scene` chạy **trong iframe game** (`kvpv-tjqy-center`), nên reload đó nạp lại đúng frame game → **cả hai acc rơi về `auth.choingay.vn`** và phải reload cả tab mới vào lại. `top.location` là khác origin nên không gọi được từ trong frame. `reloginHandler()` là đường game **tự dùng** khi `ReqEnterSceneReply` thất bại (`_U4t` → `_N_t` → `_S_t`): nó reconnect socket và resync scene mà không phá document.

**Live verify**: build `d1e7c7f825df`. `recover('diag_relogin')` → `{ok:true}` trên cả 2 tab, `_Ba` còn sống, map đổi (2021 → 1005 / 1009), **không rơi auth**; gọi lần 2 → `{ok:false, reason:'throttled'}`. Acc chính sau đó: map `1005`, `bossMatch:true`, `sinceCastMs:97`, `exits:0`, `stalled:false` — trở lại đánh boss bình thường.

**Bài học**: `ok:true` của một hàm gửi chỉ có nghĩa "đã gửi". Khi tầng dưới có thể **nuốt lệnh mà vẫn trả lời**, người gọi phải có (a) verify, (b) **đếm số lần verify thất bại trên cùng một danh tính**, và (c) một đường thoát cuối có throttle. Thiếu (b)+(c) thì "retry có hồi" biến deadlock thành livelock. Và: reload frame ≠ reload tab — trong iframe game, nó là đăng xuất.

### #53 — `scenarios:check` xanh mà không thể đỏ: hai vòng lặp rỗng

**Vấn đề**: `npm run scenarios:check` là cổng verify duy nhất ngoài `npm run build`, nhưng hai khối trong `tools/module-scenarios.cjs` **không thể fail**:

1. Vòng `config.scenarios`: chỉ assert `decision.allow === true` và `status.locked/holds` rỗng. Nhưng `02-scene.sceneEntryStatus()` trả **một literal cố định** và `entryDecision()` trả `{allow:true,reason:'not_locked'}` vô điều kiện — từ `a280627` guard là stub cố ý. Cả hai assert là hằng số ⇒ xanh vĩnh viễn. Biến `sandbox[scenario.global]` được gán nhưng **không ai đọc**.
2. Vòng `config.modules.filter(m => m.autoHold === true)`: config hiện có **0** module khai `autoHold` ⇒ lặp 0 lần, và tính năng "scene hold" đã bị xoá.

Đây đúng cùng một lớp lỗi với #52: một tín hiệu xanh **không mang thông tin**. `failures: []` không chứng minh điều gì nếu mọi assert là hằng.

**Sửa** (chỉ trong `tools/module-scenarios.cjs`):

- Vòng scenario giờ ghim **hợp đồng stub** (`installed === false`) và **cổng thật duy nhất còn lại là `exit()`**:
  - ngoài ải (`scene:'common'`) → `{ok:false, reason:'not_in_mission'}` và **0** lệnh gửi;
  - trong ải (`scene:'dungeon'`) → `{ok:true, reason:<name>}` và **đúng một** `rqEtScene(0,1)`.
- Vòng `autoHold` (0 vòng) thay bằng một khối duy nhất khẳng định `sync()` trơ với mọi owner/cooldown — đúng hành vi thay thế của tính năng đã xoá.

**Chứng minh không vacuous**: đổi `reason:'not_in_mission'` → `'not_in_mission_PROBE'` trong `02-scene`, build lại → `failures` xuất hiện đúng **2** dòng, chỉ ở hai case common-scene (`beast_cooldown_allows_yeu_vuong_from_common`, `yeu_vuong_recovery_common_scene_never_holds`); revert → `failures: []`, buildId trở lại `d1e7c7f825df`.

**Còn mở (đã defer có lý do)**: scenario `ack-give-up` (spec 3 vế: mỗi tick +1 lần gửi / đạt `max` thì dừng / tick sau không tăng) vẫn chưa làm — cần stub `rpc()`/`party()` mới trong `runtime-console.cjs`, mà harness đó dùng chung cho **mọi** check nên phải làm thành một lượt riêng. Ghi ở `deliverables/engineering-assurance/code-review-schedule-window-2026-12-03.md` mục 11.

### #55 — Gói skill: `cc.configure()` bị gọi vì drift không thuộc companion, reset bộ giới hạn nhịp

**Bối cảnh**: `KVPV_SKILL_PACKAGE` (`50-companion-combat`) là gói skill duy nhất; `packageAutoCheck` quét drift mỗi 2 s và gọi `applySkillPackage()` khi có drift.

**Ba chỗ sửa** (không đổi preset, không đổi public API):

1. **`cc.configure()` reset bộ giới hạn nhịp cast.** `configure({rate:...})` chạy `Object.assign(rate,r); rate.windowStart=Date.now(); rate.windowCount=0;` và **zero toàn bộ `laneCounts`** (dòng 985-986). Trước đây hàm gọi nó cho **mọi** drift, kể cả `tuyetHoc`/`maThan`/`transform` — những field đã được các setter phía trên sửa xong. Hệ quả: một drift Tuyệt Học lặp lại sẽ tặng companion một **ngân sách burst mới mỗi 2 giây**, vô hiệu hoá chính cái van giữ acc clone khỏi bị disconnect. Giờ chỉ gọi `cc.configure` khi một trong 9 field thuộc companion drift: `companions, tempo, rate, approach, focus, cooldown, thanThuNoCooldown, rideNoCooldown, farSupport`.
2. **Khối TRU_TIEN chạy hai lần.** Đoạn `if(P.tuyetHoc.truTienBasicOnly&&isTruTien()){...}` xuất hiện ở dòng ~1114 và lặp lại y nguyên trong `if/else` ở ~1129; bản thứ hai chạy **sau** nên bản đầu là code chết. Đã xoá bản đầu.
3. **`packageDrift()` tính lại `effectivePackage()`.** `applySkillPackage` gọi `const P=effectivePackage(),drift=packageDrift()` → `packageDrift` lại gọi `effectivePackage()` lần nữa (đọc `KVPV_DESKTOP_CONTROL.status()`). Truyền `P` vào như `skillPackageStatus` đã làm.

**Verify** (build `245bdca42d1e`, cả 2 tab, gọi **đồng bộ** để cửa sổ trượt 1 s ở dòng 465 không chen vào):

| case | thao tác | kết quả |
|---|---|---|
| A — chỉ TH drift | `setTuyetHocPriority(false)` → `apply()` | `drift.tuyetHoc` true → **false**; `rate.windowStart` **không đổi** (`a0===a1===a2`) ⇒ `cc.configure` bị bỏ qua đúng |
| B — companion drift | `configure({tempo:{scanMs:5}})` → `apply()` | `drift.tempo` true → **false**, `tempo.scanMs` 5 → **1** ⇒ configure vẫn sửa khi cần |

`healthy: true`, `driftTrue: []` sau khi test; nhịp cast acc chính vẫn 8,3 chiêu/giây.

**Bài học**: một hàm `configure` có tác dụng phụ **reset bộ đếm** thì không được gọi "cho chắc" khi chỉ có drift ở field khác. `Object.values(drift).every(v=>!v)` là điều kiện đúng cho "không cần làm gì", nhưng điều kiện cho "cần gọi configure" phải hẹp hơn: chỉ những field mà configure thực sự sở hữu.

### #56 — Độ chính xác + DPS của companion: bỏ thuế nhịp giả, và không vứt bỏ lượt cast khi native đổi lựa chọn (build `b84f6ad4e606`)

**Bối cảnh**: sau #55, gói skill đã không còn reset van nhịp. Lượt này xử lý hai chỗ làm **mất** cast hoặc **mất** thông tin trong `50-companion-combat`, đúng yêu cầu "PDS và độ chính xác hơn".

**Hai chỗ sửa**:

1. **`rateAllow()` — `jitter` không phải jitter.** Dòng cũ: `const jitter=!burst&&baseGap>0?(S.attempts*7)%9:0;` rồi `gap=(...)+rate.backoffMs+jitter`. `S.attempts` là bộ đếm **toàn cục**, nên giá trị `(n*7)%9` chỉ là một chuỗi tất định 0..8 ms cộng vào **mọi** cast có `baseGap>0` — không phải ngẫu nhiên, nên không chống được lockstep nào. Mà lockstep cũng không tồn tại: mỗi lane đã có mốc riêng `rate.lanes[lane]`. Kết quả: một khoản thuế 0..8 ms (trung bình 4 ms) trên mỗi cast ở lane pet/ride/than_thu. Đã bỏ; `rate.backoffMs` (tăng 30 ms mỗi lần native trả `false`, cap 300) mới là van thật.

2. **`follow()` — native trả về skill khác preview thì vứt cả lượt.** Cũ: `if(selected!==preview.id){S.reason='native_selection_changed';return;}` ở **cả ba** nhánh. Nhưng `previewNativeSkill()` và `selectSkill()` chạy ở hai thời điểm khác nhau trên một danh sách ready **đang sống**, nên lệch là chuyện bình thường, không phải "yêu cầu không hợp lệ" — mà lúc đó `setTarget`/`isValidTarget`/range đã kiểm xong rồi. Giờ: đọc lại `getCfgById(10000*selected+1)` cho `selected`, lấy `cfg[15]` làm `castKind`, `setTarget` lại + `isValidTarget` + `isValidRange`, rồi cast. `targetKind` là **per-skill**, đó là lý do duy nhất phải re-target. Guard `onlyCommonRestore` (chỉ nhận PHUCOA/RIDE) giữ nguyên. Ràng buộc: selector là trọng tài duy nhất về việc context này được cast gì, nên nhánh này **không thể** cast một skill ngoài phạm vi selector vừa trả.

**Đo được**: thêm `selectionRetargets` vào `S` (carry qua reinjection như `attempts`/`castRejected`) và vào `status()`. `castRejected`/`castAccepted` đã có từ lượt trước. Nhờ vậy "độ chính xác" không còn là cảm nhận: `castAccepted/(castAccepted+castRejected)` + `selectionRetargets` là số lượt được cứu thay vì bị vứt.

**Cố ý KHÔNG sửa `readyWindowMs:24`**: đã cân nhắc "siết cửa sổ để thắng cast", nhưng đọc lại đường đi thì cửa sổ này **không** làm mất cast nào. Khi không có row nào ready, `boundary:true` → `sync()` trả về, rồi `nextScanInterval()` lên lịch quét lại; mà `tempo.scanMs` đã là **1 ms**, nên `Math.max(1,Math.min(1,ceil(wait*0.35)))` luôn = 1. Siết cửa sổ chỉ đổi `S.reason` từ `native_selection_boundary` sang `no_ready_native_skill`, nhịp quét y nguyên. Đó là thay đổi bằng 0 — không đáng chạm vào theo luật "strict minimal code".

**Verify**: `npm run build` → `Built V1 b84f6ad4e606: 127 ESM source modules; syntax OK.` / bundle `4607738b0c43` (3.807.237 bytes, +686 so với `496484080651`). `npm run scenarios:check` → `"failures": []`. Cả hai tab đọc `KVPV_TH300.report().controllerBuild.id` = **`b84f6ad4e606`** (extension tự hot-reload bundle sau build), nên code mới đã sống ở cả 2 acc.

**Chưa đo được**: cả hai tab đang `KVPV_FAR_SCOPE.status().kind==='OUTSIDE'` (`inside:false`), một acc còn `isDead:true`, nên `dispatchNativeCompanions` không chạy → `perCompanion` toàn 0. Số đo `castRejected`/`selectionRetargets` phải chờ một acc vào ải hỗ trợ. Theo luật repo (verify bằng build + đọc source, không test) thì đây là điểm dừng hợp lệ, không phải thiếu sót.

### #57 — Diệt Thổ Hào không tự vào: chờ `state` mà không bao giờ xin `state` (build `ac7ab9268b0e`)

**Triệu chứng**: trong cửa sổ 20:00–20:30 (thứ Năm/Sáu/Bảy), `KVPV_DIET_THO_HAO_AUTO.status()` trả `reason:'waiting_native_open_state'`, `attempts:0`, `inside:false` — bot không gửi lệnh vào nào. Ở tab đang trong cảnh, `reason:'inside_event'`, `attempts:0` luôn. Tức **không có lệnh vào nào do bot gửi**; cả hai acc đều vào bằng tay.

**Chuỗi bằng chứng** (đo trực tiếp trên tab `...941`, lúc 20:01–20:07):

| mốc | `map` | `state` | `attempts` |
|---|---|---|---|
| 20:01 | 2998 | 0 | 0 |
| gọi tay `rqEtScene(2412,1)` | 2998 | 0 | — (native trả `false`) |
| 20:07 (sau khi vào tay) | 2412 | 1 | 0 |

**Gốc rễ**: `state` là getter `return this._Fft`. Đọc prototype của `_Ba._$d._oet.ins` và của module rpc `_Ba._$d._X_t.ins`:

- `_Fft` **chỉ** được ghi trong `setInfo(_t)` → `_n._Fft = _t[1]`.
- `setInfo` là handler `_VWt` đăng ký cho gói `TbMU`, và `TbMU` là phản hồi của `TuCv` do `_X_t.ins.GetWorldOverlordInfo()` gửi.
- `updateSceneInfo` (`_zWt`, gói `TXbT`) chỉ set `_Lkt/_nH/_kkt/_bosspos/curReward` — **không** set `_Fft`.

Vậy một tab chưa từng mở panel Thổ Hào giữ `_Fft = 0` vĩnh viễn. Module chỉ **đọc** `state` rồi `return`, không bao giờ gửi `TuCv` ⇒ deadlock đúng bằng cả cửa sổ 30 phút. `62-event-priority.entryPlan()` có cùng cổng `state!==1` nên cũng không lên kế hoạch vào.

**Sửa** (`80-diet-tho-hao-auto`, chỉ thêm nhánh chờ): khi `state!==1`, gọi `W._Ba._$d._X_t.ins.GetWorldOverlordInfo()` tối đa 1 lần/10 s (`INFO_REFRESH_MS`), rồi vẫn `waiting_native_open_state`. Đây là **request thông tin**, không phải lệnh vào: `GetWorldOverlordInfo()` chỉ `_v.ins.send("TuCv", null)`, không mở UI, không mua lượt; handler native đã tự chặn 4 request phụ bằng cờ `_OWt`. `status()` thêm `infoRequests` để thấy nhánh này có chạy.

**Không sửa `62`**: `62` chỉ là tầng trọng tài; `80` đã defer khi `62` giữ `hold`/`eventEntry` key `diet_tho_hao`, nên để `62` nguyên là cách tránh double-send. Sửa cả hai sẽ có hai người gửi.

**Sửa kèm (comment)**: đầu file ghi cửa sổ là "thứ Ba, năm, bảy" nhưng code và `03`/`04` đều `days:[4,5,6]` = thứ Năm/Sáu/Bảy. Chỉ comment sai, đã sửa cho khớp.

**Verify**: build `ac7ab9268b0e` (127 module, syntax OK), bundle `14bd1ab805fe` (3.807.562 bytes), `scenarios:check` `failures:[]`. Tab `...941` nhận code mới (`status()` có `infoRequests`); tab `...946` **vẫn chạy module cũ** (`statusSrcLen` 266 vs 296) dù `controllerBuild.id` của cả hai đều là `ac7ab9268b0e` ⇒ **`controllerBuild` không chứng minh code đang chạy**, phải kiểm bằng field mới trong `status()` của chính module đó; tab chưa nạp cần F5. Đã sửa lại ghi chú này trong `MEMORY.md`.

**Bài học**: một cổng đọc **cache do server đẩy** thì phải có nhánh *chủ động xin* cache đó, nếu không thì "chờ dữ liệu" trở thành deadlock im lặng — và `attempts:0` là dấu hiệu phân biệt "chưa từng thử" với "thử rồi thất bại".

### #58 — Tuyệt Học không bao giờ trúng: calibration kẹt ở skill đầu nên chỉ một skill được thử (build `0f7173f9b413`)

**Triệu chứng** (acc chính `...946`, đánh boss Thiên Quan `Quỷ Đao Tu La`):

| nhóm | hits | matchedDamage | attempts |
|---|---|---|---|
| basic 8005 | 110 | 3,18 T | 1098 |
| tuyetHoc | **0** | **0** | 138 |

Toàn bộ damage đến từ đòn thường; Tuyệt Học đóng góp **0**. Và `tuyetHocCalibration.rows` cho thấy chỉ **một** skill từng được thử: `1008` = 195 attempts / 0 hits / 186 unconfirmed, còn `1007..1001` đều `0/0/0`.

**Gốc rễ — deadlock của calibration**: `tuyetHocCalibration()` coi một row là "xong" khi `hits>=minHitsPerSkill(2)` **hoặc** `unconfirmed>=maxUnconfirmedPerSkill(3)`, và `complete` đòi **mọi** row xong. Nhưng calibration là **thụ động**: nó chỉ đo skill nào được cast, không chủ động xoay vòng. Mà `mapSkillSweep` trong `tianQuanThMode()` đặt `start=0` cho mọi lượt, nên `sweepIds[0]` = `thIds[0]` = **1008** được hỏi trước và native chấp nhận ngay (đo được `askChain.firstHit 1121/1121`, `fallbacks 0`) ⇒ row 2..8 **không bao giờ** nhận một lần cast nào ⇒ `complete` không bao giờ true ⇒ `preferredTh` luôn 0 ⇒ lặp lại 1008. 1008 lại là skill không xác nhận được hit, nên cả cửa sổ Tuyệt Học bị đốt vào một skill 0 damage.

**Sửa** (chỉ trong `ST.mode==='SCAN'`, không đụng STRICT/locked và không đụng ngoài TQ): thay vì luôn lấy head `thIds`, chọn **row đầu tiên còn thiếu bằng chứng** (`hits<2 && unconfirmed<3`) làm `preferredTh`; khi mọi row đã xong thì rơi về xếp hạng theo `damage/hits` như cũ. `sweepIds` đã đặt `preferredTh` lên đầu nên chỉ cần đổi cách chọn; fallback chain 5 ứng viên và toàn bộ cổng `allowed()`/native giữ nguyên.

**Verify live** (build `0f7173f9b413`, bundle `61b61331fa81`, `scenarios:check failures:[]`; acc chính nhận code mới — chứng minh bằng hành vi, không phải `controllerBuild`):

| skill | trước | sau |
|---|---|---|
| 1008 | 195 att / 0 hit | 6 / 0 → bị bỏ qua |
| 1007 | 0 / 0 | 6 / 0 → bị bỏ qua |
| 1006 | 0 / 0 | 6 / 0 → bị bỏ qua |
| **1005** | 0 / 0 | **1 hit xác nhận** (`perf` cũng ghi `[1005,1,0]`) |
| 1004..1001 | 0 / 0 | chưa tới lượt |

Tức bot lần đầu tiên **tìm ra một Tuyệt Học thật sự trúng** (`1005` Hoàng Tuyền Minh Hỏa) thay vì đốt cả cửa sổ vào `1008`. Đây là điều kiện cần để "đánh trúng boss nhiều hơn": trước đó bot không có cách nào biết skill nào trúng.

**Quan sát phụ, cố ý KHÔNG sửa**: `hitDiagnostics` cho thấy chỉ **15/71** damage event được chấp nhận (`unsupported_skill` 26, `auxiliary_flags` 21, `nonpositive_damage` 9). Vài event bị loại mang damage rất lớn (`marker 92080000` = 22,1 tỷ; `marker 80050000` flags 257 = 20,6 tỷ). Đã kiểm tra: `transformed:false`, `9208` **không** phải skill đã học (chỉ `9601` là 9xxx) nên marker đó không thuộc skill người chơi — loại là đúng. `flags` bit 256/4 bị coi là auxiliary (proc/DoT) cũng là chủ ý của bộ lọc bằng chứng. Đây là **undercount kế toán**, không phải mất DPS thật, nên không nới lỏng: nới ra sẽ làm bẩn chính bảng `damage/hits` dùng để chọn skill.

**Bài học**: một cơ chế "đo thụ động" mà thứ tự cast lại cố định ở một phần tử thì phép đo chỉ bao giờ chạm phần tử đó — điều kiện dừng kiểu "mọi row đã xong" biến thành deadlock im lặng. Điều kiện dừng phải đi kèm cơ chế **chủ động đi hết** tập cần đo.

### #59 — Tinh chỉnh #58: khám phá cho tới khi có hit, rồi tập trung (build `0cdf42508906`)

**Vấn đề của #58**: #58 cho `preferredTh` = row **đầu tiên còn thiếu bằng chứng**, kể cả khi đã có skill trúng. Nhưng `calibRow` reset theo **boss wave** (đo được: ngay sau khi `complete:true`, đổi boss → `rows:[]`). Hệ quả: mỗi wave lại khám phá lại từ đầu, bot không bao giờ **tập trung** vào skill vừa chứng minh là trúng — đo được `1003: 26 attempts` chỉ để lấy 2 hit, `1005: 8 attempts` cho 1 hit.

**Sửa**: chỉ khám phá khi **chưa có row nào** `hits>0`; ngay khi một row đã trúng thì rơi xuống xếp hạng `damage/hits` và bắn tập trung vào skill đó.

```js
if(ST.mode==='SCAN'&&!thIds.some(id=>Number(calibRow(id)?.hits)>0)){ ...row đầu tiên còn thiếu bằng chứng... }
if(!preferredTh){ ...xếp hạng damage/hits... }
```

**Verify live** (build `0cdf42508906`, bundle `1c26bf6d77c2`, `scenarios:check failures:[]`):

| skill | hits | attempts | unconfirmed | avg | verifiedDistance |
|---|---|---|---|---|---|
| 1008 | 0 | 6 | 6 | 0 | 0 |
| **1007** | **1** | **10** | 5 | **33,7 tỷ** | **305,68** |
| 1006..1001 | 0 | **0** | 0 | 0 | 0 |

Tức: 1008 bị loại sau 6 lần (đúng), **1007 trúng** và được bắn tiếp (10 attempts), còn 1006..1001 **không bị đốt lượt** nữa. `verifiedDistance 305,68` nằm trong band 300..310 nên 1007 sẽ thành `eligible` khi đủ `proofs>=2`.

**Ý nghĩa DPS**: 1007 có multiplier 2,5 và đo được 33,7 tỷ/đòn, so với đòn thường 8005 (multiplier 1,7, ~29 tỷ/đòn trung bình). Trước #58/#59 toàn bộ cửa sổ Tuyệt Học bị đốt vào 1008 = **0 damage**; nay nó dồn vào 1007.

**Bài học**: đo thụ động + reset theo wave thì phải tách rõ **pha khám phá** và **pha khai thác**. Khám phá vô điều kiện biến mỗi wave thành lần đo lại từ đầu; điều kiện chuyển pha đúng là "đã có ít nhất một bằng chứng dương".

### #60 — Tuyệt Học bắn xuyên hồi chiêu: hàng selector của skill chủ động là `[id, lastCastAt, durationMs]` (build `e8ab29dfe48b`)

**Triệu chứng**: sau #58/#59, 1007 vẫn "trúng ít": đo được `1007: 154 attempts / 5 hits / 145 unconfirmed`. Tỉ lệ 5/154 ≈ **1/31** — đúng bằng 1/30, và 1007 có `row[2]=30000`.

**Sai mô hình trước đó**: tôi giả định `row[1]` là **hạn hồi chiêu** (như hàng skill thường, nơi `comboReadyRows` dùng `row[1] < now`). Đo trực tiếp qua `role()` của chính module (không phải `_Ba._rJ._O$.ins` — object đó trả `isCooldown:'n/a'`, `target:false` dù đang cast) trong 100 mẫu liên tiếp:

| skill | `row[1] - now` | `row[2]` |
|---|---|---|
| 1008 | −536.503 (rồi −556.718) | 20000 |
| 1007 | −525.195 (rồi −545.410) | 30000 |
| 1006..1001 | −now (tức `row[1] = 0`) | 24000/17000/15000/13000/10000/7000 |

Hai kết luận đo được:
1. `row[2]` là **độ dài hồi chiêu** (7–30 s, không phải animation 1–3 s), và xếp tăng dần theo id.
2. `row[1]` **không dùng được làm cổng**: nó đứng yên. Trong 20 s mà 1007 được dispatch ~20 lần, `row[1]` chỉ trôi tuyến tính theo thời gian (mỗi mẫu −215 ms) chứ **không nhảy**. Nghĩa là client không ghi hồi chiêu cho Tuyệt Học, vì sweep đi vòng qua đúng đường dispatch native sẽ ghi nó (`KVPV_SKILL_SWEEP_CAST`, và hàng giả `[id,0,0]`). Với 1006..1001 thì `row[1]` = 0 vì client chưa từng cast native.

Nên `row[1] < now` luôn đúng ⇒ mọi cổng dựa trên nó (kể cả `burstCast.readyIds`) đều là cổng mở.

**Sửa** (chỉ trong `08-range-evidence.mjs`):
- `thCooldownLeft(id,rows,now)`: lấy **độ dài** từ `row[2]`, cộng thêm mốc `row[1]` nếu nó là tương lai (`due - dur`), và **tự giữ mốc cast** trong `ST.thCastAt[id]`.
- `mapSkillSweepCommit()` đóng dấu `ST.thCastAt[id]=Date.now()` — commit nghĩa là cast đã thật sự được gửi.
- `mapSkillSweep()`: `sweepPool = sweepIds.filter(id => thCooldownLeft(id)<=0)`. Nếu **rỗng** thì sweep đứng xuống nhường slot cho skill thường (`sweep=false`), `pace.weave` vẫn bật nên skill vừa hết hồi chiêu lấy slot kế tiếp; `ST.thCooldownSkips` đếm số slot đã nhường.
- Nhánh `tqFive` (đường hỏi thứ hai, cũng dùng hàng giả `[chosen,0,0]`) lọc `thIds` bằng cùng hàm.
- `comboStatus().askChain` lộ `thCooldownSkips` + `thCastAt` để kiểm bằng `status()`, không phải bằng build id.

**Verify live** (build `e8ab29dfe48b`, `scenarios:check failures:[]`). Đo khoảng cách giữa hai lần cast liên tiếp của từng skill trong 90 s, so với `row[2]`:

| skill | `row[2]` | khoảng cách đo được (ms) |
|---|---|---|
| 1001 | 7000 | 8134, 13713, 7161, 7445, 10416, 7528, 9094, 7634, 7919, 7695 |
| 1002 | 10000 | 10498, 11964, 14147, 16620, 10092, 10696, 10989, 12581 |
| 1003 | 13000 | 13718, 22720, 13891, 13642, 14831 |
| 1004 | 15000 | 15580, 19584, 17604, 15595, 15138 |
| 1005 | 17000 | 18064, 17639, 18204, 17142, 17599 |
| 1006 | 24000 | 57164, 53648 |

**Mọi** khoảng cách đều ≥ `row[2]`; trước bản sửa chúng là ~1 s bất kể hồi chiêu. Đây là bằng chứng cho cả mô hình (row[2] = hồi chiêu) lẫn bản sửa.

**Chưa đo được**: mức cải thiện `hits/(hits+unconfirmed)` trong Thiên Quan. Cả hai acc đều rời TQ trước khi bản sửa lên (map 2181), `calibRow` reset theo wave nên `att/hit` về 0. Cần một trận boss TQ liên tục rồi so tỉ lệ trên cùng wave.

**Còn mở**: `burstCast()` vẫn lọc `readyIds` bằng `row[1] < now` — cùng lỗi mô hình, nhưng đường này không chạy trong TQ (đo được `lastReason` toàn `casting_native_skill`) nên chưa sửa để giữ diff đo được.

**Bài học**: `row[1]` **không** có cùng nghĩa ở mọi loại skill. Skill thường là hạn hồi chiêu; skill chủ động là **mốc cast gần nhất** + `row[2]` là độ dài. Và khi mình đi vòng qua đường dispatch native thì chính mình phải giữ trạng thái mà đường đó lẽ ra ghi.

### #61 — Lag ở map mặc định: hàng chục bản bundle chồng nhau, và `vnClock` dựng `Intl` mỗi lần gọi (build `bc2d1961aa42`)

**Triệu chứng**: actor chính lag rõ ở map mặc định, trong khi trong Thiên Quan thì không.

**Đo 1 — main thread không bị khoá**: sampler `setInterval(50)` trong 12 s cho `p50 50 ms, p95 64 ms, max 88 ms`, không mẫu nào > 100 ms. Cast 8,3 lần/giây. Vậy không phải JS chặn main thread; phải tìm chi phí CPU.

**Đo 2 — CPU profile (CDP `Profiler`, 10 s/tab)**. Code của **chúng ta** chiếm nhiều hơn renderer của game (~6–8%):

| hàm | nguồn | % CPU |
|---|---|---|
| `vnClock` | `03` (dòng 18164) | **7,2 / 6,9** |
| `tower`, `status4` ×2 | `00-far-scope` | ~3,4 |
| `tuLaStatus` | `03` | 1,9 / 1,8 |
| `eventOccurrences`, `eventScheduleStatus`, `occurrences` | `03`/`01` | ~2,4 |
| `bagFragment`, `floor` | | ~1,5 |

`vnClock` dựng **một `Intl.DateTimeFormat` mới mỗi lần gọi** (`formatToParts` + `Object.fromEntries` + `map`). Đó là phần đắt nhất và đồng hồ chỉ nhảy mỗi giây. Cả `03-daily-core.mjs:2093` và `04-engine.mjs:9006` đều như vậy.

**Sửa** (chỉ 2 file, không đổi hành vi): hoist formatter ra const module, memo kết quả theo **giây** (`03` khoá theo `serverMs()`, `04` theo `Date.now()` — đúng như bản gốc đọc), trả **bản copy** để caller lỡ sửa object không làm hỏng cache.

**Đo 3 — vì sao map mặc định nặng hơn**: `00-far-scope.status()` chạy 5–6 probe con (`tower` → `KVPV_LINHLUNG922.status`, `rune`, `truTien`, `KVPV_TQ_SCOPE.status`, `expedition`, `genericBoss`). Trong Thiên Quan nó **return sớm**; ở map mặc định nó đi hết chuỗi rồi mới trả `OUTSIDE`. Cộng thêm các module "ngoài phó bản" (`03`/`01` events, quest planner) chỉ chạy ở map thường. Đúng khớp với quan sát của user.

**Đo 4 — nguyên nhân lớn nhất: bundle bị inject chồng**. `Debugger.scriptParsed` trên hai tab:

```
tab E0ED6AD432F9 | withURL=31 | sizes=42156,42159,...,42181
tab 05C4E0A50D6E | withURL=28 | sizes=42156,42159,...,42181
```

Tức **31 và 28 bản** `KVPV_LIVE_FULL.js` trong cùng một tab, mỗi bản ~42.177 dòng, kích thước tăng dần ⇒ **mỗi lần inject lại là thêm một bản, không bao giờ dọn bản cũ**. Hậu quả: RAM + áp lực GC (profile có `(garbage collector)` 1,8%) và các timer của bản cũ vẫn chạy (`tuLaStatus`, `eventOccurrences`, `bagScanner`… — toàn hàm **status/timer**, không phải combat).

Đối chiếu: script đang chạy dài **3.809.006** byte và **không** có `VN_CLOCK_FMT`, trong khi `KVPV_V1_FULL.js` trên đĩa là **3.810.207** byte và có `VN_CLOCK_FMT` 4 lần. Nên bản đang chạy **không phải** bản vừa build, dù `controllerBuild.id` báo `bc2d1961aa42`.

**Điểm mấu chốt**: `controllerBuild.id` là metadata do payload mang theo, **không** chứng minh code đang chạy. Muốn biết thật thì phải đọc source của script đang sống: `Debugger.scriptParsed` → `Debugger.getScriptSource` → tìm marker (ví dụ `thCooldownSkips`, `VN_CLOCK_FMT`).

**Chưa sửa (cần quyết định)**: addon (`live/core.cjs` → `edge-addon/core.js`) chỉ inject thêm khi tem đổi, không có bước dọn. Vì không thể "un-inject" một script, cách đúng là **reload document khi build đổi** (đã có sẵn `Page.reload` trong `reloadForActor`) thay vì chồng thêm bản. Trước mắt: **F5 hai tab game** để dọn sạch, sau đó mới đo lại được bản sửa đồng hồ.

**Bài học**: `controllerBuild.id` chỉ là metadata — đã ghi trong MEMORY nhưng lần này nó che mất việc code mới **không hề chạy**. Kiểm bằng `getScriptSource` + marker, và đếm `scriptParsed` để phát hiện bản sao tồn đọng.

### #62 — Chọn Tuyệt Học theo damage/lần **thử**, không phải /hit (build `92af9cb0f0b0`)

**Triệu chứng**: TQ `...941` ở `STRICT`, đã khoá `1006`, nhưng số lần thử lại **nghịch với id**: 1001 = 47, 1002 = 38, 1003 = 28, 1004 = 26, 1005 = 22, 1008 = 19, 1007 = 13, còn đúng skill được khoá `1006` chỉ **17**. Tức là sau khi `preferredTh` dùng hết lượt đầu, pool rơi về **thứ tự hàng native** (1001→1008).

**Nguyên nhân 1 — thước đo sai**: `tuyetHocCalibration().eligible` sắp theo `averageDamage` = `damage/hits` (trung bình mỗi **đòn trúng**). Chỉ số đó thưởng cho skill **hiếm khi trúng**. Đo cùng wave:

| id | hits/att | tỷ/đòn | tỷ/lần thử |
|----|----------|--------|------------|
| 1008 | 0/19 | 0 | 0 |
| 1007 | 2/13 | 5,09 | 0,78 |
| 1006 | 2/17 | **9,25** | 1,09 |
| 1005 | 8/22 | 6,69 | **2,43** |
| 1004 | 2/26 | 6,78 | 0,52 |
| 1003 | 1/28 | 4,11 | 0,15 |
| 1002 | 6/38 | 4,77 | 0,75 |
| 1001 | 6/47 | 4,81 | 0,61 |

`1006` thắng theo "mỗi đòn" nhưng thua `1005` **2,2 lần** theo "mỗi lần thử" — mà lượt weave mua chính là **lần thử**, không phải đòn trúng.

**Nguyên nhân 2 — pool dự phòng không có thứ hạng**: `sweepIds=[preferredTh,...thIds.filter(...)]`. Khi `preferredTh` đang hồi chiêu, `thGate` loại nó khỏi `sweepPool` và phần còn lại vẫn theo hàng native.

**Sửa** (`08-range-evidence.mjs`, +22/−5):
- mỗi row thêm `damagePerAttempt` (`c.attempts?c.damage/c.attempts:0`);
- `eligible.sort` theo `damagePerAttempt` → `averageDamage` → `id`; `reason` đổi thành `locked_highest_confirmed_damage_per_attempt`, `note('TUYET_HOC_LOCKED')` thêm `damagePerAttempt`;
- nhánh SCAN chọn `preferredTh` theo `damage/attempts`;
- `sweepIds` xếp lại toàn bộ theo `damage/attempts`, id chưa đo (`hits=0` hoặc `attempts=0`) xuống cuối ⇒ wave mới vẫn khám phá được, nhưng wave đã có bằng chứng thì dồn vào skill tốt.

**Hiệu quả (mô phỏng trên chính dữ liệu đo)**: thứ tự cũ `1006 > 1001 > 1002 > 1003 > 1004 > 1005 > 1007 > 1008`; mới `1006 > 1005 > 1007 > 1002 > 1001 > 1004 > 1003 > 1008`. Tổng `damage/attempt` của **4 slot đầu**: **2,60e9 → 5,06e9** (×1,95). Khoá cũng đổi từ `1006` (1,09e9) sang `1005` (2,43e9).

**Chưa kiểm live**: cần F5 tab game thì bundle mới lên (xem #61). `thCooldownSkips`/`thCastAt` nằm ở `comboStatus().askChain`, không ở `KVPV_TH300.status()`.

**Bài học**: khi có 2 mẫu số (lần thử vs đòn trúng) thì phải chọn đúng mẫu số mà tài nguyên bị tiêu — ở đây là **slot cast**. Và "ưu tiên số 1" không phải "xếp hạng": hoist một id lên đầu không sắp xếp phần còn lại.

### #63 — Boss Thiên Quan có giới hạn số lượt hit không? (đọc client, không sửa code)

**Trả lời: không.** Không có giới hạn hit nào ở phía client, và client cũng **không tự tính damage**.

**Cách đọc được config**: `client-files-game/configs_yuenan.mpacks` là **ZIP** chứa 1 file `res`; `res` là **msgpack map 737 entry**, khoá = **md5 của tên bảng config** (`md5("monster_res")`…), value = msgpack lồng. Giải bằng msgpack decoder tự viết (`/tmp/cfg.js`): `md5(tên)` → rows. Bảng `skill` 4.172 dòng, `scene` 168, `monster_res` 55.052, `map_path` 137.

**Không có bảng nào tên kiểu `hit_limit`/`damage_cap`.** Quét toàn bộ tên config (`_Sa.getCfg("…")`): chỉ có `effect_play_limit`, `item_imm_make_limit`, `limit_pack`, `merge_serving_time_limit`, `scene_limittime` — đều là UI/giới hạn mua bán, không liên quan combat.

**`skill` — bảng Tuyệt Học** (`[id, skillId, tên, [3], [4], [5], [6]=hồi chiêu, [7]=hệ số, …]`):

| id | tên | [6] hồi chiêu | [7] hệ số | số mục tiêu (mô tả `[9]`) |
|----|-----|---------------|-----------|--------------------------|
| 1001 | Phệ Linh Phong Bạo | 7000 | 1,6 | 4 |
| 1002 | Khai Thiên Kiếm Khí | 10000 | 1,75 | 5 |
| 1003 | Thiên Nhẫn Kiếm Ảnh | 13000 | 1,9 | 8 |
| 1004 | Lôi Đình Vạn Quân | 15000 | 2,05 | 4 |
| 1005 | Hoàng Tuyền Minh Hỏa | 17000 | 2,2 | 6 |
| 1006 | Nguyên Từ Thần Quang | 24000 | 2,35 | 5 |
| 1007 | Hàng Ma Chân Quyết | 30000 | 2,5 | 8 |
| 1008 | Hồng Hoang Cuồng Bạo | 20000 | 3,0 | 5 |

`[6]` **khớp tuyệt đối** `row[2]` đo được ở #60 ⇒ mô hình hồi chiêu đã đúng, và giờ có nguồn gốc. Mô tả là "Gây cho **N mục tiêu** X% sát thương" ⇒ mỗi cast = **một** instance damage/mục tiêu, N là **số mục tiêu** chứ **không phải số hit**. `[13]` là **loại skill** (1=Thiên Phú, 2=proc chủ động, 3=Ngọc Quyết, 4=Tuyệt Học, 5=Ma Thần) — không phải số hit.

**`monster_res` — bảng quái/boss**: `[id, [1]=cờ boss, [2]=id tên, [3], [4]=res, [5], [6]=level, [7], [8], [9]=drop, [10], [11]]` (12 cột, ví dụ `[220001,1,696,270,6047,"310026",5,1,5,[[90140001,100],…],1000,0]`). Không có cột đếm hit. `isBoss(occ)` = `row[1]!=0` (đúng như `_ft._tY.ins.isBoss` dùng).

**Damage là server-authoritative**: `_f._f4n` (socket `Ttfv`) chỉ làm `property.set("hp",[t[0],t[1]])` — client nhận **hp tuyệt đối**, không tự trừ máu. Vì vậy nếu có cap hit thì nó nằm ở **server**, không thể thấy trong file client.

**Đối chiếu chéo (xác nhận mô hình đang chạy)**: `8005` hệ số **1,7** > `8001..8004` **0,45** và `8007..8009` **1,0** ⇒ đúng `thGapBasics.strongestVerifiedBasic:8005` đang báo. `8006` = skill nhảy, `[6]=10000` ⇒ đúng lý do `84-basic310`/`tqStandStill` loại 8006 khỏi pool basic.

**Hệ quả cho bản cast**: tỉ lệ confirm thấp **không** phải do boss chặn hit. Hai nguyên nhân thật: (a) bắn vào hồi chiêu — đã sửa #60; (b) `unconfirmed` đếm cast **không** khớp damage event (lệch mục tiêu / bị hấp thụ), không phải "bị boss giới hạn". `1008` hệ số cao nhất (3,0) mà đo được 0 hit/19 lần ⇒ nghi vấn riêng, chưa kết luận.

**Ghi chú**: `MEMORY.md` đã ở **9449/9450 ký tự** nên chỉ nhét được 1 dòng tóm tắt (#60/#63), chi tiết để ở đây.

### #64 — "Skill thường 0ms hồi chiêu nhưng hit cũng có giới hạn": client nói gì (build `54c4a3d5c65c`)

**Câu hỏi**: skill thường không tính vì hồi chiêu 0ms, nhưng kể cả skill thường thì số hit trúng cũng có giới hạn?

**Trả lời ngắn**: **không có giới hạn số hit** ở client. Có **4 cơ chế** khác nhau dễ bị nhầm là "giới hạn", và một trong số đó là **lỗi của chúng ta**, không phải của game.

**1. Hồi chiêu basic đúng là 0** — `skill[6] = 0` cho 8001..8005, 8007..8009 (chỉ 8006 = 10000, 8010 = 4000, 8011 = 1100). Hàng selector `_wet` = `[id, lastCastAt, 0]`, `row[2] = 0`. `canFire()` chỉ là `return !this._Tn0` (đang choáng) — **không** có van nhịp.

**2. Thứ thật sự pace basic là độ dài hiệu ứng `skill_effect[13]`** — đây chính là "giới hạn" mà người chơi cảm nhận:

| id | `skill_effect[13]` | `[14]` multi-hit |
|----|--------------------|------------------|
| 8001 | 280 ms | `[]` |
| 8002..8004 | 300 ms | `[]` |
| **8005** | **1100 ms** | `[]` |
| 8006 | 300 ms | `[]` |
| 8007..8009 | 0 | `[]` |
| 1001 | 1000 ms | `[2,0,300,200,700]` |
| 1004 | 1100 ms | `[2,0,200,200,600]` |
| 1008 | 2000 ms | `[2,0,400,900,200]` |

8005 (hệ số 1,7 — mạnh nhất) có hiệu ứng **1100 ms**, gấp ~4 lần 8001..8004. Đó là lý do "đánh thường cũng có nhịp". Đo thật: 8005 trên `...946` có gap **median 534 ms**, tức bot đang bắn **nhanh gấp đôi** độ dài hiệu ứng của chính nó; trên `...941` median 453 ms.

**3. `hurtCount` / `count` chỉ là số MỤC TIÊU, không phải số hit** — `monster_strike_*` (`hurtCount = row[25]`, `count = row[10]`); `_Pi0` dùng `hurtCount` để `randomExclude` bớt target. Với boss đơn mục tiêu thì vô nghĩa.

**4. Không có trần damage**: 8005 trên cùng một boss cho 6,1e9 … 77,8e9 (**4,14×**). Và các hit liên tiếp có gap **1 ms / 134 ms** vẫn damage > 0 ⇒ server nhận nhiều hit sát nhau, không có van thời gian.

**Flag 1012 — giải mã từ `_Xyt` (hàm vẽ số damage)**:

| flag | nghĩa | ghi chú |
|------|-------|---------|
| 1 | normal | |
| 2 | crit | `player_hurt_crit_num` |
| 4 | pet | `pet_hurt_num` |
| 8 | **dodge** | client **tự gắn** khi `damage <= 0` (`_cpt(_t<=0 ? 8|_s : _s, …)`) ⇒ **0 damage ≠ trượt** |
| 16 | mount | |
| 32 | heal | `blood_add_num` |
| 64 | **huixin** | `player_hurt_huixin` |
| 128 | monster crit lên player | `ms_hurt_huixin` |
| 256 | **shens** (chân thương) | `player_shens`, `_f &= 127` |
| 512 | gedang (đỡ) | |

**Lỗi thật**: mask cũ `fl&(4|16|32|64|128|256)` coi **64 (huixin)** và **256 (shens)** là nguồn phụ. Đo được **một hit 8005 cho 2 số cùng một mili-giây**: `46,31e9` flag **257** và `126,14e9` flag **65**. Đó là **hai thành phần damage của cùng một hit**, không phải hai nguồn. Vứt đi ⇒ `stats()`, `calibRow()`, `cosmic.thMeasured` đều hụt.

**Sửa** (`08-range-evidence.mjs`, +33/−5):
- mask còn `(4|16|32|128)` ⇒ nhận 64 + 256;
- số damage thứ hai **không có cast riêng** (2-hit TH, hoặc thành phần thứ hai) được credit vào cast **vừa khớp** cùng `id`+`target`: cửa sổ **150 ms** cho basic, **600 ms** cho TH (`skill_effect[14]` = 200..400 ms). Cast đang pending luôn được match trước ⇒ không cướp hit của cast khác;
- thêm `ST.extraHits`, expose ở `comboStatus().askChain.extraHits`.

**Hiệu quả đo trên chính cửa sổ 20 s đã thu**: 8005 `328,4e9 → 419,9e9` (**+28%**), cả tab `622,4e9 → 713,8e9` (**+14,7%**). Tab clone không đổi (cửa sổ đó không có huixin/shens).

**Vì sao 0-damage trông như "giới hạn"**: flag 8 bị client gắn cho **mọi** event `damage <= 0`, nên không phân biệt được trượt / ngoài tầm / bị hấp thụ. Đo: 8005 có **4/22** (946) và **4/23** (941) event 0 damage ≈ **18%**, rải rác chứ không tụm sau burst ⇒ là độ chính xác/tầm, không phải trần hit.

**Chưa verify live**: cần F5 (bundle chồng, xem #61). Kiểm sau F5: `askChain.extraHits > 0`, và `hitDiagnostics.rejected.auxiliary_flags` giảm ~24% trên tab chính.

### #65 — Addon: build đổi thì `Page.reload`, không inject chồng (build `54c4a3d5c65c`, addon-only)

**Triệu chứng** (#61): mỗi tab giữ **31** và **28** bản bundle, mỗi bản ~42k dòng; tab phải parse/giữ 42.156 → 42.181 dòng, và các bản cũ vẫn chạy timer (`tuLaStatus`, `eventOccurrences`, `bagFragment`) ⇒ RAM + GC + CPU trên map thường.

**Nguyên nhân** — `live/core.cjs` `scanContext()`:

```js
if(state.loaded===runtime.build){...return;}
this.attempts.set(attemptKey,runtime.build);
const result=await this.evaluate(context,injection(runtime.full,runtime.build)); // ← thêm 1 bản
```

`injection()` chạy **toàn bộ bundle** trong context đang sống. Không có bước dọn: bản cũ vẫn còn `setInterval`, listener và object. Đây không phải hot-reload, đây là **append**.

**Sửa** (`live/core.cjs`, +13): trước các guard module-set, nếu trang đã có build khác thì `reloadForActor()` (`Page.reload`) rồi `return`.

```js
if(runtime.build&&state.loaded&&String(state.loaded)!==String(runtime.build)){
  this.attempts.delete(context.uniqueId||key);
  await this.reloadForActor(context,key,{...state,reason:'build_changed'});return;
}
```

Ba chi tiết bắt buộc:
- đặt **trước** `if(state.hasRuntime&&!Array.isArray(state.runtimeModules))return;` — bản cũ không có `__KVPV_RUNTIME_MODULE_SET` sẽ bị chặn ở guard đó và **không bao giờ** tới được nhánh reload;
- `reloadForActor` đã có cooldown **60 s** theo `sessionId|actor|reason` ⇒ trang báo mãi build cũ cũng không lặp reload;
- guard `runtime.build` để payload thiếu build id không kích reload mỗi phút.

**Giá phải trả**: mỗi lần build đổi, tab reload **một lần** (mất wave đang chạy) — đúng bằng một lần F5 tay, nhưng đổi lại còn **đúng một** runtime thay vì N.

**Hệ quả vận hành**: từ giờ `npm run build` là đủ; không cần F5 tay để bundle mới lên. Đây cũng là cách verify #62/#64: build kế tiếp sẽ tự reload tab.

**Verify**: `node --check edge-addon/core.js` OK; `grep -c build_changed edge-addon/core.js` = 1; `npm run scenarios:check` `failures:[]`. Bundle ESM không đổi (`54c4a3d5c65c` / `de4a355cd1eb`) vì chỉ sửa addon. **Cần reload extension một lần** để `edge-addon/core.js` mới được nạp.

### #66 — Ải TQ rỗng đã đủ wave: `stage_complete_empty`, không press, xoá `m.auto` (build `a30d98846f99`)

**Triệu chứng**: cả 2 tab đứng im trong ải Thiên Quan, `isInMission:true`, **0 quái**, `curWare 3/3`, không lên được level. Log live:

```
{"mons":0,"mis":true,"map":2996,"lv":5060,"ware":3,"auto":true,
 "acReason":"native_auto_on","entries":0}
{"lv":5060,"wave":3,"need":3,"map":2996,"mis":true,"mons":0,
 "stageExit":{"exits":0,"cap":2,"unverified":2,"ignored":2,"stalled":false}}
```

`window._ft._h$.ins.getCfgByLv(5060)` trả `[2011,…,3]` ⇒ `cfg[2]=3`, `curWare=3`: ải **đã đủ wave**. Không wave nào sẽ spawn nữa, nên `waiting_stage_spawn` là chờ một thứ không bao giờ tới.

**Chuỗi deadlock** — hai đường cùng bị chặn bởi **cùng một cờ**:

| đường | điều kiện chặn | ai ghi cờ |
|---|---|---|
| `11.stageGate` | `isInMission && 0 quái` → `waiting_stage_spawn` | — |
| `09.frozenStageExit` | `model?.auto===true` → `return false` | `11.pressStageAuto` ghi `m.auto=true` |

`09` trước đó còn đốt được 2 slot (`far_stage_frozen` → `exit_unverified` → `level_cap` 180 s) vì `auto` còn `false`. Sau khi `11` press, `auto=true` và `09` **dừng hẳn** (`exits:0`, `ignored` đứng ở 2) ⇒ không còn đường nào.

Điểm mấu chốt: guard `model.auto===true` trong `09` là **đúng** (không giật ải đang tự chạy). Lỗi nằm ở `11`: nó press vào một ải mà press không thể có tác dụng, rồi tự khoá đường thoát.

**Sửa** — một file, hai chỗ (`esm/modules/11-auto-tianquan.mjs`):

```js
// stageGate: tách "thiếu wave" khỏi "đã xong wave"
const stageComplete=Number.isFinite(needed)&&needed>0&&Number(wave)>=Number(needed);
if(stage?.isInMission===true&&alive===0)return deny(stageComplete?'stage_complete_empty':'waiting_stage_spawn');
```
```js
// autoVuotTick, nhánh far-ring, trước stageGate: trả ải rỗng-đã-xong về cho 09
if(sm?.auto===true&&salive===0&&Number.isFinite(sn)&&sn>0&&Number(sw)>=Number(sn)){
  try{sm.auto=false;}catch(error){autoVuot.lastReason='frozen_auto_clear_error';return;}
  autoVuot.nativeAuto=false;autoVuot.lastReason='stale_native_auto_cleared_frozen';return;
}
```

**Vì sao không cần dwell** (khác với nhánh `stale_native_auto_cleared_outside` phải chờ 30 s): nhánh ngoài sân chạy song song với `enterFromCommon` vẫn có thể press, nên phải chờ cho hết nhiễu. Ở đây `stageGate` **không còn press** trong đúng trạng thái này ⇒ không có gì bật lại `m.auto` trong lúc `09` đang thoát. Ải đang giữa 2 wave thì vẫn còn quái ⇒ không đụng vào.

**Vì sao không "press cho nó qua"**: `challenge(cfg[0])` bị `checkEnterScene` từ chối khi `isInMission`, nên press trong ải không đi đâu cả, chỉ ghi cờ.

**Verify live** (build `a30d98846f99`; addon tự `Page.reload` cả 2 tab theo #65, **không cần F5 tay**):

| tab | trước | sau ~3 phút |
|---|---|---|
| `...946` | map 2996, lv 9077, 0 quái, kẹt | lv 9077→9078→**9079**, 12–14 quái, `waiting_target_spawn` |
| `...941` | map 2996, lv 5060, 0 quái, `auto:true`, `exits:0` | map 2996→**2992**, lv 5060→**5061**, 14 quái |

`...941` đi đúng đường thiết kế của #51/#52: xoá `auto` → `09` gửi exit (`exit_unverified`, `ignored` 2→3) → `stalled` → `recover()` relogin → map 2992. Sau đó `presses` 22→33, `entries` tăng, `settleInMs` quay vòng 0→4783 ⇒ vòng press bình thường trở lại.

**Không hồi quy**: nhánh "có quái" của `stageGate` giữ nguyên điều kiện cũ ⇒ nhịp press khi đang đánh boss không đổi. `stageComplete` chỉ **thêm** một lý do deny, không nới điều kiện nào.

**Ghi chú về một kết luận sai của tôi**: probe đầu tiên viết `W._ft._h$…` với `W=window._Ba` ⇒ thực chất đọc `window._Ba._ft` (không tồn tại) ⇒ tưởng `cfg` hỏng và `09` chết vì `needed=NaN`. Sai: `_ft` là global **anh em** của `_Ba`, tức `window._ft`. Đo lại `window._ft._h$.ins.getCfgByLv(5060)` = `[2011,…,3]` bình thường.

**Verify**: `node --check esm/modules/11-auto-tianquan.mjs` OK; `npm run build` → V1 `a30d98846f99` (127 modules, ESM `a43563fd341d`); `npm run scenarios:check` `failures:[]`.

### #67 — Đo lại: 36–40% sát thương của ta bị vứt khỏi mọi báo cáo (build `8c0456083807`)

**Cách tìm**: không đoán. Đọc `hitDiagnostics` live (CDP, iframe `kvpv-tjqy-center`) trong một cửa sổ Thiên Quan:

```
{"received":249,"accepted":85,
 "rejected":{"unsupported_skill":90,"auxiliary_flags":38,"nonpositive_damage":36}}
```

`unsupported_skill` là **36%** số event nhận được. Trước đây nhánh này chỉ `reject()` rồi bỏ, nên mọi con số sát thương trong `report()`/`dps` thấp hơn thực tế đúng bằng phần đó.

**Vì sao bị loại** — `candidate(id)`:

```js
if(!Number.isSafeInteger(id)||id<=0||(id>=8001&&id<=8013))return false;
return [r.s?._rtt,r.s?._wet].some(rows=>rows.some(row=>Number(row?.[0])===id));
```

Chỉ id **có trong hàng selector** mới được coi là kỹ năng của ta. Nhưng log cho thấy các id sau đều là sát thương **của chính actor** (`source===actorId`) và đều **đã học** (`_Ba._rJ._O$.ins.skills`):

| id | tên (bảng `skill`) | cd | coef | đo được |
|---|---|---|---|---|
| `2016` | Tỏa Yêu Phù Chú | 8000 | 0 | 2 hit, **156,2e9** (78e9/hit) |
| `9208` | — | — | — | 6 hit, 107,8e9 (18e9/hit) |
| `3907` | — | — | — | 2 hit, 90,0e9 (45e9/hit) |
| `7907` | — | — | — | 3 hit, 58,3e9 |
| `0` | (proc, marker 0) | — | — | 16 hit, 56,5e9 (3,5e9/hit) |
| `5611` | Long Chiến Tinh Dã | 4000 | 1.2 | 11 hit (clone) |

Đối chiếu: một hit `8005` trung bình **35e9**. Tức `2016` mạnh **hơn gấp đôi** basic tốt nhất, và nó nằm ngoài mọi bảng xếp hạng của ta.

**Sửa** (`08-range-evidence.mjs`, +~12): nhánh `unsupported_skill` giờ ghi vào bộ đếm riêng trước khi `reject()`.

```js
if(!candidate(id)&&!isBasic(id)){
  const amount=Number(damage),row=ST.foreignById[id];
  ST.foreignHits++;ST.foreignDamage+=amount;
  if(row){row.hits++;row.damage+=amount;}else ST.foreignById[id]={hits:1,damage:amount};
  reject('unsupported_skill');return;
}
```

Ba ràng buộc **cố ý** giữ nguyên:
- **không** vào `calibRow`/`thMeasured` — id không chọn được thì không được xếp hạng kỹ năng (đúng như comment ở nhánh `ambiguousTH`);
- **không** vào `mixed` — bộ điều tiết basic/TH chỉ đếm hai làn của nó;
- **không** vào `metrics` — `metrics.result()` khoá theo `serial` của cast, mà event ngoài bảng không có cast.

`report().foreignDamage` phơi ra `{hits,damage,byId}` và reset cùng `hitDiagnostics` khi đổi target.

**Verify live** (addon tự reload theo #65): `fh` == `rejected.unsupported_skill` trên cả 2 tab (67==67, 62==62). Tab chính: `foreignDamage.damage` = **535,6e9** trong khi `accepted` chỉ 41 event. `KVPV_INIT_ERRORS` = 0, `skillPackage.healthy` = true, `scenarios:check` `failures:[]`.

**Đã loại trừ (đo, không phải suy đoán)**:
- *Giả thuyết "TH toàn trượt vì cooldown"*: sai. `attempts` trong 60 s khớp đúng hạn mức cooldown từng skill (1001 8/8, 1002 5/6, 1003 5/4, 1007 2/2) ⇒ cổng `thCooldownLeft` chạy đúng. TH trượt thật (2 hit/34 lượt) nhưng mỗi lượt TH chỉ chiếm **một slot ask ~10 ms**, không đẩy basic ra khỏi làn ⇒ không phải đòn bẩy sát thương.
- *Giả thuyết "`_rtt[1]` đứng yên"* (comment cũ ở `thCooldownLeft`): chỉ đúng một nửa. Đo live `_rtt` = `[[1008,1796321288904,20000],[1007,1796320826322,30000],[1006,…],[1005,…],[1004,0,15000],…]` ⇒ **có** tiến khi client tự cast, và **bằng 0** cho skill ta cast qua sweep. `thCooldownLeft` đã xử lý cả hai nhánh nên không phải lỗi.
- *Giả thuyết "TH thiếu id"*: sai. `_Ba._rJ._O$.ins.skills` có đủ `1001..1008` trên cả 2 tab.

**Còn lại**: `2016` chỉ nổ 2–3 lần trong cửa sổ dù cd 8 s ⇒ đang bị dùng thiếu. Nó **không** nằm trong `_rtt`/`_wet` nên không thể đưa vào vòng xoay bằng đường selector hiện có; muốn khai thác phải gọi thẳng `combat(2016)` — thay đổi hành vi, cần user đồng ý.

#### #67b — Thử đưa `2016` vào vòng xoay: **không được**, và vì sao (build `869e50adabbb`)

User chọn "bật luôn cho 2016". Đã thử hai đường, cả hai đều đo được là bịt.

**Đường 1 — gọi thẳng `r.c.combat(2016)`** (đúng mẫu `dungeonFinishBasic` đang dùng cho basic):

```js
offRow.at[id]=now;offRow.attempts++;
r.c.combat(id);
```

Kết quả live: `attempts:4, casts:4, refused:0, lastReason:"cast_2016"` — gọi **không lỗi** — nhưng `foreignDamage.byId[2016]` = **0 hit**. Cast đi vào hư không. Ngoài ra `attempts` đứng yên ở 4 suốt 90 s dù cooldown 8 s: cổng `nativeReady(r.c)` bị sweep (120 cast/s) chiếm gần hết, nên gần như không có cửa sổ rảnh.

**Đường 2 — handshake selector trước khi cast** (đúng như `dungeonFinishBasic`: `selectSkill()` rồi mới `combat(id)`):

```js
const selected=Number(r.s?.selectSkill?.());
if(selected!==Number(id)){offRow.lastReason='native_selector_cannot_offer_'+id;...}
```

Kết quả live, 3 mẫu liên tiếp: `attempts:0, casts:0, lastReason:"native_selector_cannot_offer_2016"`.

**Kết luận**: `combat()` chỉ dispatch **đúng thứ `selectSkill()` đã chọn**, và `selectSkill()` không bao giờ trả id ngoài `_rtt`/`_wet`. Nên skill ngoài bảng chọn **không thể** lên lịch bằng đường native — không phải vấn đề cooldown hay range.

**Đồng thời sửa lại một kết luận sai của #67**: `2016` **không** bị dùng thiếu. Trong các cửa sổ 25 s đo lại: 2–4 hit, 37e9–373e9. Nó tự nổ theo nhịp riêng của client (phù chú auto), không cần ta can thiệp. Con số "2–3 lần/cửa sổ" trước đó là cửa sổ quá ngắn.

**Đã gỡ** toàn bộ đường off-row (`grep -c offRow` = 0) — giữ lại một nhánh cast chắc chắn không có sát thương thì chỉ tốn một `selectSkill()` mỗi 8 s và có thể nhiễu nhịp chọn skill của sweep. Giữ lại `foreignDamage` của #67, và ghi thẳng kết luận vào `note` của nó để lần sau không ai thử lại.

**Verify**: `node --check` OK; build `869e50adabbb`; `scenarios:check failures:[]`; diff so với #67 chỉ còn **1 dòng** (`note`), bundle sạch.

#### #67c — Dụng cụ tách "trượt" khỏi "không hề được xử lý" (build `74c335173ee7`)

Câu hỏi còn treo từ #67: TH chỉ land **2/34 lượt** trong khi cổng cooldown đã chứng minh đúng. Hai nguyên nhân khả dĩ cần **hai cách sửa ngược nhau**:

- cast **đến được server rồi trượt** (ngoài tầm / bị né) ⇒ sửa tầm bắn hoặc vị trí;
- cast **không được server xử lý** (cooldown server dài hơn `skill[6]`, thiếu điều kiện) ⇒ sửa nhịp gọi.

Trước đây không phân biệt được vì nhánh `nonpositive_damage` vứt luôn `marker`, tức vứt luôn skill id. Một cú trượt **vẫn** sinh event: client gắn flag 8 (né) với `damage 0`, và marker vẫn mang id.

**Sửa** (+7, `08-range-evidence.mjs`):

```js
if(!(Number(damage)>0)){
  const zeroId=Number(marker)/10000;
  if(Number.isSafeInteger(zeroId)&&zeroId>0)ST.zeroById[zeroId]=(ST.zeroById[zeroId]||0)+1;
  reject('nonpositive_damage');return;
}
```

`report().zeroDamage.byId` phơi ra, reset cùng `hitDiagnostics`/`foreignDamage` khi đổi target.

**Cách đọc**: id TH **có** trong `zeroDamage` ⇒ trượt thật. Id TH **vắng** trong khi `stats(occ,id).unconfirmed` vẫn tăng ⇒ server không xử lý cast.

**Dữ liệu đã có, chưa đủ kết luận**: 13 hit / 64 lượt, và hai lần đo nhịp hit bằng `history()` cho thấy hai hit liên tiếp **cách 55,5 s** trên **hai skill khác nhau** (`1001` rồi `1003`). Nếu là cooldown riêng từng skill thì chúng có thể chen nhau; cách nhau 55 s trên skill khác nhau nghiêng về **một cổng TH chung phía server** (~25–30 s), chứ không phải `skill[6]` (7–30 s). Chưa đủ mẫu để khẳng định — `zeroDamage` sẽ trả lời dứt điểm khi có ải chạy.

**Lưu ý chi phí (đã đo)**: mỗi lượt TH bị từ chối chỉ chiếm **một slot ask ~10 ms**, không đẩy basic ra khỏi làn (tỉ lệ dispatch basic:TH ≈ 15:1 theo `cadence`). Nên kể cả khi xác nhận cổng chung, mức tăng sát thương từ việc siết nhịp TH là **nhỏ** — đừng kỳ vọng lớn.

**Verify**: `node --check` OK; build `74c335173ee7`; `scenarios:check failures:[]`; live `KVPV_INIT_ERRORS`=0, `report().zeroDamage` có mặt trên cả 2 tab.

#### #67d — Đo lại: bác bỏ "cổng TH chung", tìm ra chỗ bỏ đói calibration (build `8fe3237cdde9`)

#67c đặt câu hỏi đúng nhưng **đọc sai** vì hai bộ đếm `zeroById` và `calibRow.unconfirmed` reset ở hai mốc khác nhau (target change vs cả wave). Bản #67d ghép chúng vào **cùng một mốc**: `unconfirmedById` tăng ngay trong `expire()`, cạnh `zeroById`, cùng reset.

**Kết quả đo trên tab chính (boss `10229146465579`, scene `1009`, khoảng cách `305,68`)**

`zeroDamage`:

| id | byId (trượt thật) | unconfirmedById |
|---|---|---|
| 1001 | 0 | 6→13 |
| 1002 | 0 | 4→9 |
| 1003 | 0 | 3→7 |
| 1004 | 0 | 4 |
| 1005 | 0 | 2→5 |
| 1006 | 0 | 1→4 |
| 1007 | 0 | 1→3 |
| 1008 | 0 | 1→3 |

⇒ **20–70 lượt TH, không một event nào — kể cả event trượt.** Id TH vắng hoàn toàn trong `byId`. Theo quy tắc đọc của #67c thì đây là "server không xử lý cast", không phải trượt.

**Nhưng hai giả thuyết của tôi sau đó đều bị dữ liệu bác bỏ:**

1. *"Client từ chối cast"* — sai. `report().nativeCombat.dispatch` = `calls 542 / signals 542 / silent 0`. Mọi lượt gọi `combat()` đều phát ra event 1039 khớp đúng `(targetId, id)`. Cổng ask **không hề** đóng, nên **mọi chỉnh nhịp gửi đều vô nghĩa** — đây là lý do tôi không sửa gì ở phía nhịp.
2. *"Một cổng TH chung ~25–30 s phía server"* — **sai**. Thêm `thHitAt` (mốc thời gian hit TH) và đọc được `gapsMs: [26675, 4162]`: hai hit TH cách nhau **4,2 s**. Cổng cứng 25–30 s không thể cho phép điều đó. Cooldown riêng từng skill (7/10/13/15/17/20/24/30 s, cộng lại ≈ 1,75 s một lượt) giải thích đủ. **Bỏ giả thuyết cổng chung.**

**Lỗi thật lộ ra qua `TUYET_HOC_LOCKED`:**

```
1008 hits 0 unconfirmed 3   (coef 3,0)
1007 hits 0 unconfirmed 3   (2,5)
1006 hits 0 unconfirmed 4   (2,35)
1005 hits 0 unconfirmed 5   (2,2)
1004 hits 2 unconfirmed 4   (2,05)  ← khoá calibration
1003 hits 0 unconfirmed 7
1002 hits 0 unconfirmed 9
1001 hits 1 unconfirmed 13  (1,6)
```

`thCalibration.maxUnconfirmedPerSkill = 3` là **hằng số cứng**. Với tỉ lệ land thật ~1/24, ba lượt là **12%** cơ hội có hit. Nên ba skill mạnh nhất (`1008`, `1007`, `1006` — hệ số 3,0 / 2,5 / 2,35) bị bỏ **trước khi** bất kỳ hit nào xuất hiện, và calibration khoá vào `1004` (2,05) nhờ **hai hit may mắn**. Đây là **bỏ đói calibration**, không phải lỗi tầm bắn hay nhịp.

**Sửa** (`08-range-evidence.mjs`): ngân sách bỏ cuộc suy từ tỉ lệ land **quan sát được**, không dùng hằng số.

```js
function thAttemptBudget(){const landed=ST.thLanded,seen=ST.thSeen;
  return landed>0?Math.min(40,Math.max(thCalibration.maxUnconfirmedPerSkill,Math.ceil((seen+landed)/landed))):thCalibration.maxUnconfirmedPerSkill;}
```

`ST.thSeen` tăng trong `expire()` cho id 1001..1008; `ST.thLanded` chỉ tăng ở nhánh **khớp duy nhất** (không tính `EXTRA-HIT-CREDIT`, vì một cast sinh nhiều số sát thương). Hai chỗ dùng: `complete` (dòng 1411) và `preferredTh` (dòng 2203). Reset trong `start()`.

Ải khoẻ vẫn chốt trong 3 lượt (tỉ lệ land cao ⇒ ngân sách về 3); ải bị chặn thì giữ lượt cho skill mạnh thay vì bỏ đói. Trần 40 để không quét vô hạn.

**Bài học về công cụ**: `gapsMs` ra `1 ms` và `0 ms` đã tự tố cáo một lỗi trong chính công cụ — `thHitAt` đếm **số sát thương**, không đếm **lần cast**. Đã tách: `thHitAt` giữ nguyên (khoảng cách số sát thương vẫn hữu ích), còn `thLanded` chỉ đếm cast khớp duy nhất. Nếu không đọc `gapsMs` thì `thLanded` sẽ thổi phồng tỉ lệ land và ngân sách lại bị kéo về 3.

**Verify**: `node --check` OK; build `8fe3237cdde9`; `scenarios:check failures:[]`; `dispatch.silent`=0 trên cả 2 tab; `report().thHitGap` có `attemptBudget`/`seen`/`landed`.

#### #67e — Ngân sách phải sống theo phiên, không theo ải (build `32fc02c42aca`)

#67d reset `ST.thSeen`/`ST.thLanded` trong `start()`. Đo live sau khi sửa: `seen:2, landed:0, budget:3` dù `calibRow.unconfirmed` của TH đã cộng tới 14 — vì `start()` chạy lại **mỗi lần vào ải** (`entries:6` trong 4 phút), nên tỉ lệ land không bao giờ có mẫu và ngân sách **không bao giờ** rời sàn 3. Tức bản #67d vô hiệu trên thực tế.

Tỉ lệ land là thuộc tính của **tài khoản và mục tiêu**, không phải của một ải. Bỏ reset khỏi `start()`; hai bộ đếm sống theo phiên module (reset khi module reload, do `ST` được tạo lại). `calibRow` vẫn reset theo wave như cũ — hai thứ đo hai thứ khác nhau, và đó là chủ ý.

**Verify**: `node --check` OK; build `32fc02c42aca`; `scenarios:check failures:[]`.

#### #68 — Row Thánh Trang không được tiêu cast token (build `0203e2454e5b`)

`rotateGenericSkill()` trong `50-companion-combat` lấy mọi row `_rtt/_wet` có id > 0 để clone thành skill "sẵn sàng". Cùng module đã khai báo `HOLY_RELIC_SKILLS = {passive:[3021,3031,3041,3051,3061], proc:[3022,3032]}` nhưng nhóm này chỉ để drift/status; không có bộ lọc runtime nào chặn chúng vào vòng xoay chung. Theo catalog mpack (#23/11): `3021/3031/3061` là passive, `3022/3032` là proc variety 2 (`-Chủ Động`) — config semantics là proc theo đòn đánh, không phải skill rotation; ép gọi có thể mở panel 724 và không sinh damage. Ba id `3022/3032/3061` còn có `COMPANION_CD_MS = 0`, nên van 5% cũng không chặn: chúng tiêu slot `rate`, slot `session.companionTurn` và `attempts` mà không tăng `matchedDamage`.

Đây không phải lỗi nhịp gửi (`dispatch.silent = 0` #67d) cũng không phải lỗi tầm (`farSupport` là policy chốt #25/11). Độ chính xác ở đây là damage trên mỗi lượt: bỏ các row không có animation riêng khỏi pool được chọn.

**Sửa** (`50-companion-combat.mjs`, +5/−1): thêm `HOLY_RELIC_NON_CAST` (Set tạo một lần từ `HOLY_RELIC_SKILLS`) và dùng nó trong `filter()` của `rotateGenericSkill()`. Không thêm module/API, không đụng rotation riêng của pet/fuwa/ride/thần thú, không ép variety 2/3. Quan sát proc vẫn đi qua `08` + opt-in `holyProcTag` như cũ.

**Verify**: `node --check` OK; `npm run build` → V1 `0203e2454e5b`, ESM `72f46a97a294`; `HOLY_RELIC_NON_CAST.has` có trong `KVPV_V1_FULL.js`. Không chạy test suite theo lệnh dự án. Khi vào ải, `KVPV_COMPANION_COMBAT.status().lastSkill` không còn rơi vào các id trên qua generic rotation.

#### #69 — Hai bộ đếm tỉ lệ land phải cùng cổng (build `6fd4bd78d39f`)

#67d định nghĩa `thAttemptBudget() = clamp(ceil((seen+landed)/landed), 3, 40)` để không bỏ đói `1008/1007/1006` khi tỉ lệ land thật ~1/24. #67e chuyển hai bộ đếm ra khỏi `start()` để chúng sống theo phiên module. Nhưng khi đối chiếu source, `ST.thSeen` tăng trong `expire()` cho **mọi** cast hết hạn, còn `ST.thLanded` lại nằm bên trong `if(tqFive?.active()&&id>=1001&&id<=1008)` tại `onHit()`. `tqFive` là flag cửa sổ Thiên Quan 5 basic, có thể tắt khi đổi ải/reload profile; một hit Tuyệt Học về đúng lúc flag tắt thì `seen` tăng, `landed` không tăng. Tỉ lệ bị đọc là 0, budget về 3 — tái diễn đúng triệu chứng đã sửa ở #67d.

Sửa: tách `ST.thLanded++` và `thHitAt` ra khỏi `tqFive`, chỉ giữ `cosmic.thMeasured` (bảng learning riêng) bên trong flag. Đây là sửa cổng đo, không phải sửa nhịp gửi, target hay cooldown. `EXTRA-HIT-CREDIT` ở dòng 3007 vẫn không đếm landed cast: một cast vẫn là một lần thử, tránh thổi phồng tỉ lệ như `gapsMs 1 ms` đã tố cáo ở #67d.

**Bài học**: khi hai bộ đếm tạo thành một tỉ lệ, phải kiểm tra **cả hai mốc tăng** và **cả hai cổng điều kiện**, không chỉ nơi reset. #67c từng sửa mốc reset của `zeroById`/`unconfirmedById`; #69 là trường hợp tương tự ở cổng tăng.

**Verify**: `node --check` OK; `npm run build` → V1 `6fd4bd78d39f`, ESM `9f4e8372ed9c`; note `landed is independent of tqFive` có trong bundle. Không chạy test suite. Live đọc `KVPV_TH300.report().thHitGap` — `seen/landed/attemptBudget` phải cùng tiến khi `tianQuanFiveBasics` đổi trạng thái.

#### #70 — Client game không có cổng để ép hit (read-only audit)

Đọc `client-files-game/a4ddb0f4-29b4-400f-af34-22c955bda0de.js` để trả lời câu hỏi "cast 8005 1000 lần mà chỉ 200 hit, có thể làm trúng hết không". Không sửa file client, không can thiệp mạng.

- `31290` `_f.combat = function(_t,_n,_i,_s)`: `_s` mặc định `true`; kiểm tra config skill, `isValidTarget(_i)` (hoặc `_a[18]===1` / force), chơi animation rồi `publish(1039, targetId, skillId)` ở `31322`. Không có phép tính damage hay accuracy trong hàm này, không gọi `isValidRange()`.
- `46891` `_o._Vyt = function(_t,_n){ _v.ins.send("Tmvx",[_t,_n]); }` — event `1039` được chuyển thành gói `Tmvx` gửi server. Đây là định nghĩa "cast" mà bot đang đếm.
- `62119` handler `Trts` nhận packet server, lấy `_a[3]` damage, `_a[4]/_a[7]/_a[9]` flags rồi phát `1012`. Client chỉ **hiển thị/đếm** damage đã được server quyết. Không có thuộc tính accuracy có thể gán từ page JS.
- `8005` trong `docs-tieng-viet/mpack-skill-catalog.json`: basic, variety 0, `cooldownMs=0`, hệ số 1,7, không skillEffect, raw[18]=0. Client không có cổng cooldown để chặn gửi; server vẫn tự xử lý.

Hệ quả: `Tmvx` là *yêu cầu*, `Trts`/`1012` là *kết quả*. Emission accuracy (`1039` khớp lệnh) có thể 100% trong khi server damage rate 20% — hai chỉ số không mâu thuẫn. Phần 80% cần tách bằng `hitDiagnostics.rejected` (`nonpositive_damage` = có event damage 0; `no_matching_pending_cast`; `auxiliary_flags`) và `zeroDamage`/`unconfirmedById`, không gọi chung là "cast hư".

Không thực hiện và không nên thực hiện: forge `Tmvx`, sửa handler `Trts`, giả `1012`, hoặc tự nhận `ok:true` mà không có damage packet. Đó là can thiệp máy chủ/cheat. Phạm vi an toàn vẫn là giảm lượt gửi không có khả năng ra damage (#68), giữ target/range ổn định và đứng ở sector có damage confirmed (#23/11).

**Verify**: read-only, không build/test trong mục này. Định nghĩa nằm ở client bundle đã check-in; phát hiện được ghi vào log ngày và `MEMORY.md` để không audit lại.

#### #71 — Không gửi skill companion đang hồi khi chưa có bản ghi cooldown (build `c3f13ef0a791`)

#70 xác nhận client `combat()` không kiểm cooldown: cứ gọi là publish `1039`/`Tmvx`. Trong `50-companion-combat`, `rotateGenericSkill()` ép `row[1]=0` để native selector luôn trả skill, nhưng `cooldownWaitMs()` chỉ có `COMPANION_CD_MS` và khoảng `5402..5431`. Id không nằm trong hai nguồn đó có `cd=0` → lặp gửi trong suốt thời gian server còn tính cooldown. Đây là cùng cơ chế từng làm Tuyệt Học `1007` có 154 lượt gửi nhưng 5 hit trước khi `08.thCooldownLeft` tự giữ mốc (`row[2]` là duration, `row[1]` không tiến khi sweep cast).

Sửa: generic rotation lưu `row[2]` vào `companionCooldown.nativeDuration` và, khi thấy `row[1]` là mốc tương lai, suy `lastAt = due - len` ngay lúc quan sát để ngay lượt đầu cũng bị chặn. `cooldownWaitMs()` dùng duration đầy đủ cho nhóm mới này; bảng tune 5% và các bypass `rideNoCooldown`/`thanThuNoCooldown` giữ nguyên thứ tự ưu tiên. Không đụng `SKILL_PACKAGE.cooldown` hay 9 field companion trong `packageDrift()` (#55), nên không cấp lại ngân sách burst.

Đây chỉ nhắm nhóm trước đó **không có gate nào**, không đổi nhịp của skill đã được tune. Chi phí là ít `Tmvx` vô hiệu hơn; lợi là tăng `castAccepted/attempts` mà không fake ACK hay sửa packet.

**Verify**: `node --check` OK; `npm run build` → V1 `c3f13ef0a791`, ESM `bfb4528f609b`; marker `nativeDuration[id]` trong bundle. Không chạy test suite. Live đọc `KVPV_COMPANION_COMBAT.status().companionCooldown.nativeDuration` và `reason` (`companion_cooldown_half` nên xuất hiện thay vì lặp gửi cùng id).

#### #72 — Ý nghĩa của bộ basic `8001..8009` và `cooldownMs=0` (read-only audit)

Config mpack: `8001..8004` hệ số 0,45/cd 0; `8005` hệ số 1,7/cd 0; `8007..8009` hệ số 1,0/cd 0; `8006` hệ số 0,1/cd 10 s. Client đăng ký `_wet` cho actor với danh sách `[80050001,80010001,80020001,80030001,80040001]` (`client...js:46545`) và tạo row `[id,0,cfg[6]]` trong `_Bkh` (`:29218-29247`). `selectSkill()` → `_f7t()` (`:37118-37128`) ghi `row[1]=now+row[2]` rồi xoay `commonIndex`.

Vòng thường khởi tạo `commonIndex=1` trừ khi `exterior[5]>0` (`:37125`), nên `8001→8002→8003→8004→8001`; slot index 0 (`8005`) là đòn/form đặc biệt, không phải basic có thể thay cả chuỗi. `8006` được giữ riêng trong `_Let/_ket` cho nhảy/sprint. `8007..8009` là biến thể/form khác theo catalog.

Vì vậy `cooldownMs=0` chỉ nói skill không có cooldown **riêng**; nhịp vẫn do selector xoay + animation + server quyết (#70). Bot xếp `8005` đầu trong `SKILL_CATALOG_BASIC_ORDER` theo hệ số damage, không phải theo thứ tự native combo — spam 8005 không làm tăng tỉ lệ hit server. Không đổi code/build.

#### #73 — `pace.basicCursor` write-only: basic sweep không xoay, 8005 chiếm slot đầu (build `6c078e763b06`)

Sau #72, user yêu cầu gói skill chạy **tất cả** skill thường. Rà `mapSkillSweep()` trong `08-range-evidence.mjs` cho thấy `comboBasicOrder()` lọc row sẵn sàng rồi xếp theo damage đo được, nhưng nhánh basic luôn lấy `list[i]` từ index 0. `pace.basicCursor=(i+1)%list.length` vẫn được ghi sau mỗi cast thành công từ thời #43, nhưng **không có nơi nào đọc**. Vì `8005` có hệ số 1,7 và là cao nhất, nó thắng slot đầu mỗi khi có đủ mẫu damage; `8001..8004` chỉ xuất hiện qua fallback native hoặc không xuất hiện. Đây là lỗi phân phối lượt, không phải lỗi emission (#68/#70): `dispatch.silent=0`, client vẫn gửi đúng lệnh.

Quyết định #43 (bỏ xoay để luôn ưu tiên damage cao nhất) bị **đảo ngược có chủ ý nhưng chỉ cho nhánh basic**, vì yêu cầu mới là dùng đủ bộ basic. Cách sửa giữ được cả hai mục tiêu:

```js
const list=orderedBasic;
const start=((Number(pace.basicCursor)||0)%list.length+list.length)%list.length;
for(let i=0;i<list.length&&tries<ASK_TRIES;i++){
  const chosen=list[(start+i)%list.length];tries++;
  const got=Number(sweepPick(pick,selector,[[chosen,readyBasic.get(chosen),0]],[],1));
  if(got===chosen){id=chosen;pace.basicCursor=(start+i+1)%list.length;break;}
}
```

Modulo kép xử lý cursor stale khi số row ready thay đổi; `ASK_TRIES=5` và cờ `W.KVPV_PLAYER_ASK_OPEN` giữ nguyên nên không mở thêm cửa sổ gửi. Fallback vẫn chạy liền trong cùng một slot; cursor tiến theo **id thực tế được chọn**, không phải vị trí giả định, nên một lượt bị native từ chối không làm nhảy oan. Xếp hạng damage vẫn xác định thứ tự tương đối trong `orderedBasic`; chỉ điểm bắt đầu xoay vòng. Nhánh Tuyệt Học không đụng: `preferredTh>0||tqThMode` vẫn start 0, SCAN vẫn xoay `pace.cursor` để khám phá (#43/#54..#62).

**Giới hạn**: danh sách là `orderedBasic` đã lọc theo target/range/cooldown, nên "tất cả basic" ở đây là **mọi basic hợp lệ theo policy hiện hành**, không phải ép gọi skill ngoài tầm hoặc đang hồi. Không đổi `SKILL_PACKAGE`, companion, target/range/RPC hay bộ đếm server.

**Verify**: `node --check esm/modules/08-range-evidence.mjs` OK; `npm run build` → V1 `6c078e763b06` (127 module), ESM `a22f18d034c4`; `npm run scenarios:check` `failures:[]`; marker `const list = orderedBasic, start4 = ((Number(pace.basicCursor) || 0) % list.length + list.length) % list.length` có trong `KVPV_V1_FULL.js`. Không chạy test suite. Live cần thấy `8001..8005` luân phiên trong lịch sử cast; nếu muốn nghiêng lại về damage cao, chỉnh trọng số/`fairEvery` của bảng xếp hạng thay vì khôi phục cursor write-only.

##### #73b — Add cứng `8006..8009` không phải là sửa đúng (read-only audit)

User hỏi tại sao không thêm `8006..8009` cùng đợt. Đối chiếu catalog và source:

- `8007/8008/8009` **đã nằm trong** `SKILL_CATALOG_DEFAULT_BASIC_ORDER` (`[8005,8007,8008,8009,8004,8002,8003,8001,8006]`), `SKILL_CATALOG_PLAYER_ZERO_MS_BASIC_IDS` và `PLAYER_BASIC_IDS` (`08:43`). Mpack ghi basic/cd 0/variety 0/hệ số 1,0/`manualComboCandidate:true`. Chúng không bị filter bởi `comboBasicOrder()` hay `varietyAllowed()`; điều kiện duy nhất là phải có row native.
- `comboReadyRows()` (`08:2140-2148`) dựng pool từ `[...selector._rtt,...selector._wet]`; `nativeIdsFromRows()` (`08:2102-2109`) chỉ đọc id có row. `sweepPick()` sau đó hỏi chính `selectSkill()` native (`08:2157`, `2321/2338`). Đây là lý do #67b bác bỏ việc gọi thẳng `combat(id)` cho skill ngoài bảng chọn: lệnh đi ra nhưng server không trả damage. Thêm id vào mảng cứng không tạo ra row native, nên không tăng damage mà chỉ tạo lượt vô hiệu — đi ngược #68/#71.
- Client bundle đăng ký actor `_wet` với `[80050001,80010001,80020001,80030001,80040001]` (`client...js:46545`), còn `80060001` nằm ở `_Let/_ket`. Không có khởi tạo trực tiếp cho `8007..8009` trong bundle thường; nếu trạng thái/form cung cấp qua `_rtt` hoặc `getTransformingSkills()`, vòng cursor #73 đã tự đưa chúng vào `orderedBasic` mà không cần add cứng.
- `8006` nằm trong catalog/default order nhưng bị hai gate cố ý: `jumpInBasic` mặc định `false` (chỉ bật theo tower jump scope) và `farRingJump` mặc định `false` (`08:1738-1744`, `2261-2274`). Lý do: cú nhảy arms `GAP_SKILL_RETREAT` 2,5 s, phá vòng đứng 310 và hệ số chỉ 0,1 với cd 10 s — bật mặc định làm stall chuỗi ask. Opt-in qua `KVPV_COMBO_POLICY.configure({jumpInBasic:true, farRingJump:true})` nếu user muốn đánh tay/tháp.

**Cách quyết định bằng đo**: đọc `KVPV_COMBO_POLICY.status().nativeBase.basic` (id client thật trả) và so với `basicOrder` (fallback). Có row mà không cast mới là lỗi xoay; không có row thì giữ nguyên, không forge selector. Không đổi code/build trong mục này.

#### #74 — Hai cổng ép 8005 trong LINH_LUNG / PHU_VAN (build `c63942ef747b`)

User báo gói skill trong Linh Lung Tháp và Phù Văn Tháp vẫn bị ép `8005`. #73 đã sửa vòng xoay của `mapSkillSweep()`, nhưng audit lại thấy tháp có **hai cổng riêng** đứng trước vòng đó.

| Cổng | Vị trí | Hệ quả |
|---|---|---|
| `ensureTianQuanRotation()` | `08:1172-1188`, chạy mỗi `tick()` (`08:3490`) | `ids = towerScope ? [8005] : SKILL_CATALOG_DEFAULT_BASIC_ORDER` → `tqFive.configure(true,0,[8005])`, `mixed.rotation=[8005]`, `basicRotation()`/`primaryBasicId()` cũng chỉ còn 8005 |
| `mapSkillSweep()` | `08:2182-2184` | `thuongId` trong scope tháp chỉ nhận `id===TOWER_SINGLE_BASIC`, nên `readyBasic`/`orderedBasic` có đúng 1 row — cursor #73 xoay trên một phần tử |

**Đã loại trừ**: `50-companion-combat.applyToScope()` (được `16-phu-van-th.applyProfile()` và `17-linh-lung-th.applyProfile()` gọi) chỉ `setTianQuanFiveBasics(true,0)`; hàm này gọi `tqFive.configure(enabled,wait)` **không truyền** `skillIds`, nên mặc định là `SKILL_CATALOG_BASIC_ORDER`. `00-tq-basic-profile` cũng khởi tạo từ catalog đầy đủ. Không có cổng ép 8005 trong `16`/`17`/`50` — sửa ở đó là sửa nhầm chỗ và có thể phá idempotent handoff.

**Sửa** (`08-range-evidence.mjs`, +12/−9): thay `TOWER_SINGLE_BASIC`/`towerSingleBasicScope()` bằng `TOWER_BASIC_IDS = SKILL_CATALOG_DEFAULT_BASIC_ORDER` + `TOWER_BASIC_SET` + `towerBasicScope()`. `ensureTianQuanRotation()` dùng chung danh sách player order cho cả ba far-ring; `wantTh=true` giữ nguyên. `thuongId` lọc theo `TOWER_BASIC_SET.has(id)` thay vì so sánh với 8005 — vì `_rtt/_wet` có thể chứa cả basic thú cưng/phúc oa (`3601`, `5102`, …), không nên tự động kéo chúng vào vòng đánh thường của nhân vật. `8006` vẫn bị `towerJump.enabled=false` và gate `farRingJump` chặn; chỉ opt-in bằng `configureTowerJump({enabled:true})`. Không đụng standoff 307, target/range/cooldown/RPC hay `KVPV_SKILL_PACKAGE`.

Kết quả là #73 có hiệu lực ở cả hai tháp: `tqFive.ids`, `mixed.rotation`, `nativeBasicIds` và `pace.basicCursor` cùng thấy 9 basic player thay vì một id.

**Verify**: `node --check` OK; `npm run build` → V1 `c63942ef747b` (127 module), ESM `0a9dcb1980c1`; `npm run scenarios:check` `failures:[]`; marker `TOWER_BASIC_SET.has` trong `KVPV_V1_FULL.js`. Không chạy test suite. Live: `KVPV_TH300.report().tianQuanFiveBasics.ids` và `KVPV_COMBO_POLICY.status().basicOrder` trong LL/PV phải là 9 id; nếu vẫn chỉ 8005 thì mới quay lại kiểm tra row native bằng `nativeBase.basic`.

#### #75 — Burst 30s bị hardcode tắt ngay cả khi bật tay (build `2cede96e2a25`)

User hỏi có thể vượt ải trong 30s không vì tầng cao boss trâu, rồi chọn hướng **tăng DPS 30s**. Lịch sử dự án đã thử burst tự động trong Linh Lung và phải bỏ vì bắn ~7–8 TH/giây gây lag (`2026-11-23`, build `3f5f8d01bb7d`). Quyết định hiện tại vẫn là **không tự bật lại**; chỉ giữ đường bật tay. Nhưng khi rà `configureCombo()` thì thấy cổng bật tay cũng chết:

```js
if(config.burst.enabled!==undefined){
  // One package only: the alternate burst package can no longer be armed.
  comboPolicy.burstEnabled=false;   // bỏ qua config.burst.enabled hoàn toàn
}
```

Hệ quả:
- Lệnh trong `COMBO_SKILL_PVE.md` (`configure({burst:{enabled:true,...}})`) không bao giờ bật được.
- `measureStart('x',{mode:'burst'})` gọi `configureCombo({burst:{enabled:true}})` nên cũng bị tắt — mọi phép đo A/B trước đó thực chất là native vs native.
- Đây là lỗi cổng cấu hình, không phải burst "không có tác dụng" như kết luận cũ (#640) từng suy luận từ `askChain.tries=0` trong một cửa sổ bị event chiếm.

**Sửa**:
- `08`: `comboPolicy.burstEnabled=config.burst.enabled===true`; thêm `burstManual` theo giá trị đó và phơi `burst30s.manual`. Automatic installers (`17`, `11`, `50`) vẫn chỉ truyền `false` hoặc không đụng burst, nên không có đường tự bật lại.
- `50.applyToScope()`: chỉ gọi `configure({burst:{enabled:false}})` khi `burst30s.manual!==true`. Opt-in của user sống qua map/floor handoff; gõ `configure({burst:{enabled:false}})` mới tắt hẳn.
- `COMBO_SKILL_PVE.md`: sửa đoạn mô tả sai (`17.start()` không còn gọi configure burst), thêm `thOrder` vào lệnh mẫu và `manual` vào danh sách telemetry.

**Giới hạn cố ý**: burst chỉ xếp lại **row TH native đã sẵn sàng** trong 30s đầu theo hệ số damage; giữ cooldown, range, target, variety 2/3, selector và RPC. `thGapMs` mặc định 1500 chống chồng animation; không hạ dưới 800. Không ép server hit, không giả `Trts`, không tự `finishLevel` — tầng cao vẫn cần damage thật và ACK server (#70/#74).

**Verify**: `node --check` 2 file OK; `npm run build` → V1 `2cede96e2a25` (127 module), ESM `25b81402eac5`; `npm run scenarios:check` `failures:[]`; marker `burstManual`, `burst30s?.manual` có trong bundle. Không chạy test suite. Console cần thấy `burst30s.enabled===true && manual===true` sau khi configure và sau ít nhất một lần đổi tầng.

#### #76 — Burst bật mặc định trên mọi map, `thGapMs=1000` (build `d479741b1d4a`)

User yêu cầu: "bật burst mặc định cho gói skill cho tôi, tôi muốn áp dụng mọi map và chỉnh lại thgapms 1s". Đây là **quyết định mới của user**, đảo lại chỉ thị `2026-11-23` bỏ burst tự động sau lần client giật vì 7–8 TH/giây. Khác với bản cũ, lần này vẫn có van `thGapMs` nên không quay lại nhịp đó.

Default trong `comboPolicy`:

```js
burstEnabled:true, burstManual:true, burstWindowMs:30000,
burstActiveOrder:defaultThOrder.slice(), burstThGapMs:1000
```

`burstManual=true` ngay từ lúc nạp module ⇒ nhánh ép tắt trong `50.applyToScope()` bị bỏ qua; burst áp dụng ở mọi map và sống qua handoff. Opt-out vẫn là `KVPV_COMBO_POLICY.configure({burst:{enabled:false}})` — đặt `manual=false`, và không installer nào tự bật lại cho tới khi user gõ lệnh bật. Giữ nguyên `windowMs=30000`; thứ tự TH vẫn ưu tiên damage đã đo (#62), catalog chỉ là tie-breaker.

Tài liệu `COMBO_SKILL_PVE.md` được đổi từ "đã bỏ — chỉ còn bật tay" sang "BẬT MẶC ĐỊNH — mọi map"; lệnh mẫu thành chỉnh/tắt, `thGapMs` mặc định `1000`, khuyến cáo nâng `1500/2500` nếu client giật. Không đổi target/range/cooldown/animation/variety/selector/RPC; không ép hit server.

**Verify**: `node --check` OK; `npm run build` → V1 `d479741b1d4a` (127 module), ESM `b599475f3244`; `npm run scenarios:check` `failures:[]`; marker `burstEnabled: true, burstManual: true` và `burstThGapMs: 1e3` trong `KVPV_V1_FULL.js`. Không chạy test suite. Live: `KVPV_COMBO_POLICY.status().burst30s` phải có `enabled:true, manual:true, thGapMs:1000, windowMs:30000` ngay sau reload, và `active:true` trong trận.

## #77 — Pet cadence: bỏ animation wait, van 200ms (build `44b0bd62476a`)

**Vấn đề**: pet cast ~1/s dù `petMaxPerSec=120`, `petMinGapMs=10`, `rate.backoffMs=0`. Telemetry live `reason=native_companion_cooldown` chủ yếu; `perCompanion.pet` 304→311 trong 8s. Điểm chặn là `50.follow()`: `combat._jh?.isPlaying===true` giữ pet suốt pose 8012, trong khi ride/than_thu đã nằm trong danh sách bypass từ trước.

**Sửa**:
- `if((key!=='pet'&&key!=='than_thu'&&key!=='ride'&&combat._jh?.isPlaying===true)||...)` — pet join animation bypass; Phúc Oa/mansion giữ gate.
- `petMinGapMs:200` trong `rate`, `SKILL_PACKAGE.rate`, `CLONE_SAFE.rate`, `FAR_FAST.rate` — bằng `COMPANION_CD_MS[8012]=200`, nên không có preset nào kéo van về 10ms.
- `rateAllow()`: `(burst&&key!=='ride'&&key!=='pet'?0:baseGap)` — nếu không, 3 slot burst tiếp theo của pet dùng gap 0 và bắn 4 cast trong cùng 1 poll.

**Giữ nguyên**: native `selectSkill()`/`_f7t`, `petBasicFocus=8012/0ms`, `cooldownWaitMs` (scale 0.05), `targetKind` per-skill, `isValidTarget`/`isValidRange`+`farSupport`, combat claim, budget chung 120/s, và mọi packet path. Không sửa client, không forge damage.

**Verify**: `node --check` OK; `npm run build` → V1 `44b0bd62476a` (127 ESM modules), ESM `213019ad6e92`, extension core rebuilt; `npm run scenarios:check` `failures:[]`; `petMinGapMs: 200` xuất hiện 4 lần trong bundle. Live: `KVPV_COMPANION_COMBAT.status().castRate.petMinGapMs===200`; pet 207→256 trong 10s (~5/s), `castRejected` không tăng, reason chuyển sang `safe_rate_wait`/`companion_cooldown_half`. Tab 946 bị đóng ngoài trong lúc verify nên chỉ có tab 941 đo được.

**Rủi ro/chấp nhận**: interruption pose 8012 giống ride/than_thu; cast/sec tăng không đảm bảo hit/sec tăng vì server vẫn là nguồn `Trts`. Nếu client giật, nâng gap bằng `configure({rate:{petMinGapMs:300}})` — không quay lại animation gate vì đó là lý do pet kẹt 1/s.

## #78 — UCB allocation cho Tuyệt Học (build `144ff718c532`)

**Audit trước khi sửa**: `burst30s` không nằm trong đường chọn skill. `pace.burstKey` bị gán `null` mọi lần sweep, `burstOrderCache` chỉ được khởi tạo/reset, không có caller nào dùng `KVPV_COMBO_POLICY.burstOrder()`. Vì thế các thay đổi cờ burst trước đó chỉ có tác dụng telemetry; không tự reorder TH. Đường hiệu lực thật là `preferredTh` và `thRanked` trong `mapSkillSweep()` — dùng `damage/attempts` tĩnh, rất nhiễu khi tỉ lệ trúng ~1/24.

**Sửa**: thêm `TH_UCB` + `thUcbRank(ids)` trong `08-range-evidence.mjs`.
- `unit` = mean của `damage/hits` trên các row đã có hit; `landing` = hits/attempts của nhóm đó; `prior = unit × catalogDamage(id) × max(landing, 0.02)`.
- `mean = (damage + 6×prior)/(attempts+6)`; `ucb = mean + 0.7 × max(mean,prior) × √(ln(N+2)/(n+7))`.
- `hits===0 && unconfirmed >= thAttemptBudget()` → `score=-1` (tail). Budget cũ trở thành trần khám phá; không phát thêm cast nào.
- Dùng chung cho `preferredTh` và `thRanked`; nhánh SCAN chưa có hit giữ nguyên; `tuyetHocCalibration.ucb` phơi `score/mean/prior/attempts/exhausted`.

**Không đổi**: SCAN/STRICT, auto-lock theo evidence, native readiness/cooldown/variety/target/range/farSupport, packet path, và cấu trúc burst config (không mở rộng cơ chế cũ gây 7–8 TH/s).

**Verify**: `node --check` OK; `npm run build` → V1 `144ff718c532` (127 module), ESM `7af9a5685fc3`; `npm run scenarios:check` `failures:[]`; 4 lần xuất hiện `thUcbRank` trong bundle (helper, telemetry, preferredTh, thRanked). Live: addon tự reload, `ucb` xuất hiện. Snapshot đầu cho thấy bug `exhausted=!m||...`: mọi row chưa có calibration row bị gán `score=-1`, UCB mất khả năng khám phá. Đã sửa thành `exhausted=!!m&&(hits===0&&unconfirmed>=budget)` rồi build lại; row chưa đo giờ nhận prior > 0 và chỉ row **đã tiêu budget mà vẫn 0 hit** mới bị đẩy cuối. Không ép reload giữa stage đang chạy.

**Giới hạn**: UCB chỉ xếp lại row native sẵn sàng; không tăng số lượt gửi, không sửa xác suất trúng server. Nếu exploration chiếm ưu thế quá lâu (`ucb[0].exhausted===true` trong khi row khác đã hit), hạ `explore` 0.7 → 0.4.

## #79 — Auto-lock SCAN→STRICT theo UCB (build `99b457dcfeb1`)

**Vấn đề**: `updateTuyetHocCalibration()` vẫn lấy `result.best` = row `damagePerAttempt` cao nhất trong tập `hits>=minHitsPerSkill && verified && distance>=300`. Khi SCAN kết thúc, row có 2 hit may mắn khoá `STRICT` cho cả wave dù `thRanked` đã chạy UCB — luật cũ lấn át luật mới.

**Sửa**: `tuyetHocCalibration()` tính `ucbBest` từ **cùng tập eligible**, xếp theo `ucb.score` rồi `damagePerAttempt` rồi id; giữ `best` cũ để A/B. `updateTuyetHocCalibration()` khoá `ucbBest ?? best`, reason `locked_ucb_best_confirmed_skill`; event `TUYET_HOC_LOCKED` ghi `ucbBest`, `ucbScore`, `previousBest`, `averageDamage`, `damagePerAttempt`. Không nới evidence gate, không đổi mode/selector/cooldown/target/RPC, không gửi thêm cast.

**Verify**: `node --check` OK; `npm run build` → V1 `99b457dcfeb1` (127 module), ESM `138c93fcd40b`; `npm run scenarios:check` `failures:[]`; bundle có `ucbBest` (12 lần) và `locked_ucb_best_confirmed_skill` (1 lần). Live: addon tự reload, field `ucbBest` đã hiện trong `tuyetHocCalibration`; wave hiện tại vẫn `complete:false` (`best`/`ucbBest` null) nên chưa có cặp giá trị để khẳng định `ucbBest !== best`. Không reset calibration giữa stage.

**Giới hạn**: UCB lock vẫn chỉ chọn trong số row có bằng chứng; nếu mọi row đều chưa đủ hit thì `skillId=null` như cũ. Không đụng burst telemetry, packet path hay server damage. Cần quan sát wave kế tiếp để xác nhận trường hợp `ucbBest !== best` và so với `TUYET_HOC_LOCKED.previousBest`.

## #80 — Adaptive companion lane budget (build `46530de6feb6`)

**Mục tiêu**: "làm cho hệ thống thông minh hơn" — thay rate cap cố định bằng dữ liệu damage thật từ server.

**Đo** (`00-skill-async-observer.mjs`): `recordCompanionDamage()` chạy trước filter `source !== actor` trong `onServerDamage()`. Lane được xác định bằng context id (`petContext`, `fuwaContext`, `rideContext`), sau đó cờ `4`=pet / `16`=ride, rồi skill id `7701..7708` để tách `than_thu` khỏi `ride`. Cửa sổ 5s, JS counters bounded. `verifyStatus().companionLanes` phơi `damagePerSec`, `eventsPerSec`, `damage`, `events`, `lastLane`, `recent`. Player-hit verification không đổi.

**Tự chỉnh** (`50-companion-combat.mjs`): `adaptiveRateTick()` mỗi 2s, EWMA `damage/cast` = observer `damagePerSec` ÷ `S.perCompanion` delta. `ratio>=0.75` → gap −20ms; `ratio<=0.35` → gap +20ms; bound pet/ride `120..320`, fuwa/than_thú `20..200`. `ADAPTIVE_GAP_KEYS` được `matchesRate()` bỏ qua trong `packageDrift()`, nếu không `applySkillPackage()` reset gap mỗi 2s (đúng cảnh báo memory). `configure({adaptiveLanes:false})` trả preset. Status phơi `adaptiveLanes` với `ticks`, `lastReason`, `gaps`, `bounds`, `scores`, `history`.

**Verify**: `node --check` 2 file OK; `npm run build` → V1 `46530de6feb6` (127 module), ESM `74445781658d`; `npm run scenarios:check` `failures:[]`; bundle có `companionLanes`, `adaptiveRateTick`, `ADAPTIVE_GAP_KEYS`, `matchesRate`. Live lần đầu `reason='observer_unavailable'`: `companionLanes` chỉ nằm trong `verifyStatus()` (nhúng dưới `castVerification`), trong khi `50` đọc top-level `KVPV_SKILL_ASYNC_OBSERVER.status()`. Đã phơi thêm top-level rồi build lại. Sau reload: damage/s pet `≈2.91e10`, events/s `≈12`, `ticks=10`, `reason='adjusted'`, gaps `pet=120, fuwa=200, ride=320, than_thu=200` — lane có damage thật được ưu tiên, lane không có sample bị đẩy biên trên.

**Giới hạn**: tổng cast/s hiện ~12 so với trần 120/s, nên budget không phải nút thắt; thay đổi gap có thể chỉ tái phân bổ, chắc chắn tăng DPS thì cần A/B matched damage vài trận. Không đổi native readiness/cooldown/variety/target/RPC, không forge packet.

## #81 — UCB skill companion (build `919fe8f730b0`)

User chọn "UCB skill companion (Recommended)" sau khi đã có UCB Tuyệt Học và adaptive lane. Mục tiêu: không chỉ chia ngân sách giữa 4 lane mà còn chọn đúng skill **bên trong** mỗi lane theo damage server thật.

**Vấn đề**: `rotateRideSkill()`/`rotatePhucOaSkill()`/`rotateGenericSkill()` vẫn xoay cursor tĩnh theo catalog; `rotatePetBasicSkill()` khoá `8012`. Lane telemetry #80 chỉ có tổng damage/lane, không có damage theo skill, nên không thể biết skill nào trong 21 mount id hay 4 Tien Ky id thực sự trúng.

**Đo** (`00-skill-async-observer.mjs`): `companionLanes.skills` cộng dồn `damage/events/lastAt` theo `skillId = floor(marker/10000)` trong từng lane, reset cùng cửa sổ 5s, phơi qua `companionLaneStatus().skills`. `recent` cũng ghi `skill`. Player-hit verify không đổi; `companionLaneOf` giữ nguyên thứ tự context id → flag → skill id.

**Học/chọn** (`50-companion-combat.mjs`):
- `S.skillCastsByCompanion` đếm **cast được client chấp nhận** (`castResult!==false`) theo lane/skill, tách biệt `S.attempts` vẫn đếm mọi attempt.
- `updateSkillUcb()` chạy trong `adaptiveRateTick()` mỗi 2s, dùng **delta damage** (`lastDamage`) và **delta cast** (`lastCounts`) để tránh tính trùng khi cửa sổ 5s của observer chưa reset; EWMA `score = 0.6×prev + 0.4×damage/cast`.
- Prior = `0.7×thứ tự catalog + 0.3×cooldown proxy`, không dùng catalog damage vì companion id không có multiplier đáng tin trong config đã kiểm. `mean` lấy score đã học, bonus `0.35×max(mean,prior)×√(ln(N+2)/(n+5))`.
- `skillUcbReady()` chỉ cho UCB điều khiển khi có ít nhất 2 cast đã đo cho một skill trong pool; trước đó giữ nguyên cursor xoay cũ → không regression lúc mới vào trận.
- `companionSkillPick()` lọc skill đang bị `cooldownWaitMs()` chặn khi còn phương án khác; nếu tất cả đang hồi thì fallback pool đầy để không tạo nhánh return mới.
- Áp dụng: `rotateRideSkill()` cho ride (5402..5422) và than_thú (7701/7702/7703/7708); `rotatePhucOaSkill()` cho fuwa; `rotateGenericSkill(selector,key)` cho lane còn lại. `phucOaFocus` nếu user cấu hình vẫn thắng như cũ; `petBasicFocus=8012` không đổi.
- `configure({skillUcb:false})` tắt, trả về cursor xoay thuần. Status phơi `skillUcb.{enabled,explore,pseudoCasts,minCasts,lastReason,scores,casts,rank}`.

**Giữ nguyên**: native `selectSkill()`/`_f7t`, `preview.id` phải khớp `selected` trước `combat()`, `targetKind` per-skill + `setTarget`, `isValidTarget`/`isValidRange` + `farSupport`, animation bypass pet/ride/than_thú, `ADAPTIVE_GAP_KEYS` và package drift, global 120/s budget, RPC/packet path. Không forge `Trts`/`Tmvx`/`1012`; không đổi xác suất trúng server hay ép hit/kill.

**Verify**: `node --check` 2 file OK; `npm run build` → V1 `919fe8f730b0` (127 module), ESM `a9f1c5b6dd63`; `npm run scenarios:check` `failures:[]`; bundle V1/ESM đều có 27 lần khớp `skillUcb|companionSkillPick|companionSkillStatus|SKILL_UCB`. Live trên tab 941: `skillUcb.enabled=true`, scores/casts/rank có mặt. Ride rank hiện dẫn `5411 (0.68) > 5412 (0.668) > 5405 (0.664)`; fuwa rank dẫn `5611 (0.153) > 5612 (0.150)`; than_thú rank dẫn `7701 (0.103)`. Có 2 skill ride chưa đo (`5412/5413/5414`, n=0) vẫn được prior + exploration bonus — đúng thiết kế, không bị đẩy tail như bug UCB #78 cũ. `lastReason='waiting_damage'` tại thời điểm chụp chỉ có nghĩa tick 2s đó không có cast delta mới; score tích lũy vẫn còn.

**Giới hạn/chấp nhận**: damage/cast là tín hiệu nhiễu vì một cast có thể sinh nhiều damage number và cửa sổ observer 5s không khớp tick học 2s; EWMA + delta damage được dùng để giảm tính trùng, nhưng so sánh lợi ích thật vẫn cần A/B matched DPS vài trận. `score` pet rất lớn do attribute event pet theo context (không dùng để đổi pet skill), nên không nên dùng giá trị pet để kết luận DPS pet tăng. Nếu UCB khóa quá cứng vào một skill, hạ `explore` trong source (`SKILL_UCB.explore`) rồi rebuild, hoặc tắt bằng configure.

## #82 — Tự phát hiện và sửa kẹt Thiên Quan (build `1d743b340e3a`)

**User yêu cầu**: "hệ thống phải thông minh lên, thiên quan vào mà kẹt không cast hoặc không thấy boss thì cũng phải tự động biết và fix."

**Audit trước khi sửa**: `09-modes.frozenStageExit()` đã có verify/cap/recovery rất chặt, nhưng chỉ xét một dạng kẹt: `curWare >= cfg[2]` **và** `monsters.length===0`. Hai dạng user thấy không khớp: (1) vào TQ nhưng target native không bao giờ vượt `eligible` của TQ (có thể vẫn còn quái sai `occ`, hoặc scene đang giữa wave), watchdog chỉ gọi `selectTar(1,-1)` mỗi 5s vô hạn; (2) target hợp lệ, boss vẫn sống, nhưng main actor không cast dù đã rearm vài lượt. `frozenStageExit()` trả về ngay khi `alive>0` hoặc `ware<needed`, nên không có đường thoát cho hai trạng thái này. Không thêm watchdog thứ ba.

**Sửa** (`09-modes.mjs`): mở rộng chính `frozenStageExit(scope,now,obs)`:
- `stageComplete` vẫn giữ định nghĩa cũ nhưng **bắt buộc** `alive===0`, nên không bao giờ exit khi boss còn sống.
- `blind = obs.targetOk!==true` (target hiện tại do `observeFarCastWatchdog()` đọc một lần rồi chia sẻ). Khi blind, đồng hồ `blindMs` khởi động theo key `map/curLv/curWare`; sau `tqNoBossExitMs()` mặc định `30000` → exit `tq_no_boss`. Biến vẫn reset khi target hợp lệ trở lại hoặc khi scope đổi.
- `noCastStuck = !castChanged && lastFarCastAt>0 && farEntryRecoveries>=2 && now-lastFarCastAt>=farFrozenExitMs()` (60s). Dùng `obs.casts` để không exit đúng lúc cast vừa tăng trong tick hiện tại. → exit `tq_no_cast_stuck`.
- Fast level-up exit chỉ áp cho `stageComplete`; blind early wave không bị coi là đã xong stage. Slow wait của blind dùng 30s, của no-cast dùng ngưỡng 60s đã thỏa.
- Exit reason mới vẫn đi qua `KVPV_SCENE_ENTRY_GUARD.exit()` hiện hữu: giữ `requested===true`, actor/session hợp lệ, không chết/UI/hidden/manual/event hold, `model.auto===false`, `isInMission===true`.
- Tái dùng nguyên verify 3s, cap 2 lần/cấp, unverified cap 2, 3 lần map không đổi → `recover('far_stage_stalled')`, cooldown 180s và cap-release 180s. Không tạo budget riêng có thể chạy vô hạn.
- `resetFarWatchdog()` clear `blindMs/blindKey`; status `KVPV_MODE.status(false).farWatchdog` thêm `blindExitMs`, `blindKey`, `blindMs`, `stuckReason` cạnh `stageExit`.
- `observeFarCastWatchdog()` đọc target trước khi gọi frozen helper và truyền `{casts,targetOk}`; phần recovery phía sau dùng lại cùng biến, không đọc native target hai lần trong một pass.

**Giữ nguyên**: `01.safeContext()`, `KVPV_SCENE_ENTRY_GUARD` không bọc `rqEtScene`, contract `exit()` (`checkEnterScene(0,false)===true` rồi `rqEtScene(0,1)`; `ok:true` chỉ là đã gửi), `m.auto` semantics của `11`, `EVENT_SCHEDULE.priority`, `deferInBossScope()`, `23.priority_over_event`, `ENTRY_POLICY.manual`, một cửa sổ một người gửi, farSupport rộng, bản đồ/gọi RPC/gói tin. Không `finishLevel`, không bỏ qua Boss còn sống, không forge packet.

**Verify**: `node --check esm/modules/09-modes.mjs` OK; `npm run build` → V1 `1d743b340e3a` (127 module), ESM `ae59cc1e6536`; `npm run scenarios:check` `failures:[]`; bundle có 7 marker (`tq_no_boss`, `tq_no_cast_stuck`, `blindExitMs`, `blindMs`, `TQ_NO_BOSS_EXIT_MS`). Live sau rebuild: `KVPV_MODE.status(false).farWatchdog` báo `blindExitMs:30000`, `blindKey:null`, `blindMs:null`, `stuckReason:null` — field đã nạp. Tab hiện đang ngoài TQ (`scope.inside:false`, `reason:'scene_busy'`), nên chưa có ca blind/no-cast thật để quan sát exit; không ép vào TQ hoặc reset trận chỉ để thử nghiệm.

**Giới hạn/chấp nhận**: 30s no-boss là chậm hơn `FAR_STAGE_EXIT_FAST_MS=12s` cố ý, vì spawn giữa các wave có thể mất vài chục giây; chỉnh read-only `window.KVPV_TQ_NO_BOSS_EXIT_MS` (clamp >=12s) nếu muốn phản ứng nhanh hơn. Nếu exit bị client nuốt 3 lần, hệ thống đã dừng spam và gọi `recover()` có throttle 10 phút — không-auto chắc chắn rời map trong mọi trường hợp. Không đổi xác suất trúng hay server damage.

## #83 — Rút ngắn kẹt Thiên Quan và chặn target lạ (build `17f3208ab4d8`)

**User yêu cầu**: "fix lỗi kẹt thiên quan" sau khi bản #82 đã tự exit thành công nhưng vẫn để actor đứng yên ~60s.

**Audit live**: trên tab đang kẹt, `KVPV_MODE.status(false).farWatchdog` báo `blindMs≈51s`, `stuckReason:'tq_no_boss'`, `stageExit.emptyMs≈53s`, `exits:0`; `KVPV_TQ_AUTO_CONTROL.reason='stage_complete_empty'`. Ở thì điểm tiếp theo `exits:1`, `lastExitReason:'far_stage_frozen'`, cast và target đúng trở lại. Nghĩa là detection đúng nhưng đường `stageComplete` vẫn chờ `farFrozenExitMs()=60000`, trong khi cửa sổ no-boss đã là 30000. Ngoài ra `FAR_SCOPE.eligible()` cố ý chấp nhận một generation occ mới trong TQ; khi stage rỗng mà entity lạ vẫn type-1/hp>0, targetOk có thể làm blind clock reset.

**Sửa** (`09-modes.mjs`, vẫn là `frozenStageExit()`):
- Tính `exitWaitMs = kind==='THIEN_QUAN' ? tqNoBossExitMs() : farFrozenExitMs()`. Áp cho cả `stageComplete` (đồng hồ rỗng) và `noCastStuck` (≥2 lần sửa + không cast). Blind giữ nguyên `blindExitMs` 30s. Không đổi `farFrozenExitMs()` cho LL/PV.
- Thêm `bossProof = KVPV_TQ_SCOPE.status().stageBossMatches===true`. Với TQ, `blind = !targetOk || (!bossProof && alive===0)` — vẫn cho phép boss thăng cấp occ khác cfg khi còn quái (`alive>0`), nhưng không cho entity lạ reset blind clock khi stage rỗng.
- Status `farWatchdog.exitAfterMs` theo scope: 30000 ở TQ, 60000 ở LL/PV. `blindExitMs` vẫn phơi riêng.

**Giữ nguyên**: mọi gate exit (`requested`, actor, sống, UI/hidden/manual/event hold, `model.auto===false`, `isInMission===true`), verify 3s, cap 2/cấp + unverified cap 2, 3 lần map không đổi → `recover()` throttle, cooldown 180s, `01.safeContext()`, priority/event, một người gửi, farSupport, target/range/cooldown/RPC, packet path. Không `finishLevel`, không bỏ qua boss còn sống, không forge damage.

**Verify**: `node --check` OK; `npm run build` → V1 `17f3208ab4d8` (127 module), ESM `7aaf6fc45d39`; `npm run scenarios:check` `failures:[]`; bundle V1 có marker `exitWaitMs`/`bossProof`. Live sau rebuild: một tab ngoài TQ và một tab LL/PV nên `exitAfterMs:60000` là đúng theo scope; không ép đổi map chỉ để thử ca TQ.

**Giới hạn**: 30s vẫn cố ý chậm hơn 12s để đợi spawn giữa wave; chỉnh `window.KVPV_TQ_NO_BOSS_EXIT_MS` (>=12000) nếu muốn nhanh hơn. Exit client có thể nuốt; khi đó vẫn dừng spam và dùng `recover()` có throttle như #82.

## #84 — Đồng ý popup nhanh hơn, vẫn cấm KNB (build `1777974b8852`)

**User yêu cầu**: popup `Đồng ý(6)` xuất hiện liên tục, cần bấm lẹ nhưng tuyệt đối không dùng KNB. Ảnh cho thấy nút xác nhận có đếm ngược của hộp thoại chung (client `_aBn` → `_oBn.run()`, label `Đồng ý(N)`), nội dung là tên người mời.

**Audit**: `22-confirm-popups.mjs` đã có bộ lọc `paidText` (`knb|nguyen bao|yuanbao|ingot|nap tien|thanh toan|mua|tieu hao|chi phi`) chặn trước khi bấm, nhưng timer nền vẫn `1000ms` dù header ghi 100ms; panel 12 có `_aBn` và `_oBn.run` (lời mời tổ đội) bị đưa vào `unverified_action_cost` vì chỉ `information` khi `_oBn.run` không phải hàm.

**Sửa**:
- Poll nền `200ms`, status `pollMs:200`; `beforeTask()` vẫn quét 50ms.
- Thêm `freeInvite = id===12 && nativeGeneric && /moi ban|xin vao|vao to doi|to doi|trung thanh|tinh than|gia nhap|tham gia/` trên nội dung đã normalize. `freeInvite` nằm **sau** `paidText`, nên popup có KNB/mua/phí vẫn bị skip; callback lạ vẫn `unverified_action_cost`.
- `nativeGeneric` chuyển lên trước `information` để tái dùng; history ghi `kind:'free_invite'` để theo dõi A/B.

**Giữ nguyên**: `allowKNB:false`, `unknownCosts:'manual'`, verify panel gốc/visible/generation/seen, disconnect auto, first-recharge close, quick-buy close, activation showcase, bag quick-fusion, battle result, hook `open` native, one action mỗi lần mở, scene/event/safe context.

**Verify**: `node --check` OK; `npm run build` → V1 `1777974b8852` (127 module), ESM `6dd61405a441`; `npm run scenarios:check` `failures:[]`; bundle có marker `freeInvite`, `free_invite`, `pollMs:200`. Live cả 2 tab: `KVPV_CONFIRM_POPUPS.status()` báo `pollMs:200`, `allowKNB:false`, `unknownCosts:'manual'`, `skipped:[]`; không có popup nào trong lúc đo nên chưa có `kind:'free_invite'` thực tế. Đã tháo các wrapper đo lường tạm thời trên tab.

**Giới hạn**: nếu popup lạ không khớp từ khóa miễn phí hoặc có callback không xác minh được, hệ thống cố ý không bấm — user tự xử lý để tránh tiêu KNB/nguyên bảo/phí ẩn.

## #85 — TQ/LL/PV chạm tâm boss rồi bật ra vòng xa (build `401b353d63b0`)

**User yêu cầu**: "sửa lỗi thiên quan linh lung phù văn, cho nhân vật chạy vào tâm boss rồi mới chạy ra xa, nhớ là thời gian chạy chỉ vài ms."

**Audit**: `08-range-evidence.centreTapAllowed()` có một cổng cấm cứng `STAGE_KIND || LINH_LUNG || PHU_VAN`, nên cả ba map far-ring không bao giờ chạy state machine `centreTapTick()` dù nó đã có sẵn chuỗi `moveTo(tâm)` → `moveTo(vòng 310)`. Khi được phép trước đây, pha vào `1800ms` / pha ra `2200ms` giữ nhân vật ở melee quá lâu; stall guard `1200ms` cũng không phù hợp với recoil vài ms. `00-skill-pacing.maBeginCenterTap()` còn ép kẹt tối thiểu `200ms`, kéo dài whitelist waypoint tâm dù pha đã ngắn.

**Sửa**:
- Bỏ cổng cấm cứng; giữ nguyên các gate an toàn: `!transforming()`, `scope.inside`, `FAR_RING_SCOPES`, actor/session, còn sống, không hidden/manual/event/halt. Trong Ma Thần vẫn cấm chạm tâm.
- `CENTRE_TAP_IN_MS=8`, `CENTRE_TAP_OUT_MS=12`, `CENTRE_TAP_STALL_MS=60`; bỏ `Math.max(200,...)` trong `maBeginCenterTap()` thành `Math.max(4,...)`, default `8ms`. Tick vẫn chạy theo far-ring ask gap (~30ms), nên đây là ngưỡng nhả pha chứ không thêm timer/sender mới.
- Probe vẫn 1 lần/wave (`CENTRE_PROBE_MAX=1`), cooldown 6000ms, wave key theo `curLv/finishLevel/currLv` từng map; post-boss tap vẫn giữ 1 probe dự phòng.
- Thêm `centreTapMs` cạnh `centreTap` trong `KVPV_TH300.status(false)` để đọc cấu hình thực tế.

**Giữ nguyên**: hai cặp `forceClaim('08-centre-tap'/'08-centre-tap-exit',90,'movement')` + `withdraw`, `ST.ownMove`, `beginCenterTap()`/`beginRingRecovery()`/`endCenterTap()`, whitelist waypoint tâm trong `09-modes.guardEntryMove()` và `09-range-keeper310.guardApproach()`, radial goal 300..310, target/range/cooldown/RPC, một người gửi, broad `farSupport`, `01.safeContext()`, exit/TQ scope contract. Không forge `Trts`/`Tmvx`/`1012`, không `finishLevel`.

**Verify**: `node --check` 2 file OK; `npm run build` → V1 `401b353d63b0` (127 module), ESM `e5db1c15dafa`; `npm run scenarios:check` `failures:[]`; bundle có marker `centreTapMs`/`CENTRE_TAP_STALL_MS`. Live: tab ngoài TQ báo `centreTapMs={inMs:8,outMs:12,stallMs:60,radius:12,scopes:[THIEN_QUAN,LINH_LUNG,PHU_VAN]}`; tab Linh Lung tầng 1587 có `centreTap.taps=1`, `probeAttempts=1`, `doneKey='probe/LINH_LUNG/2021/1587#1'`, `active:false` — recoil đã chạy xong, không kẹt ở tâm.

**Giới hạn**: thời gian giữa hai lệnh `moveTo` vẫn chịu chu kỳ scan far-ring (~30ms) và tốc độ path native; các hằng 8/12ms là ngưỡng nhả pha, không ép client teleport. Không đổi xác suất trúng hay damage server.

## #89 — Đơ trên bản đồ Thiên Quan nhưng không có ải: tự vào lại ải (build `f644106a35bc`)

**Triệu chứng (đo live tab `...a0a1`, actor `...946`)**: `scope.kind=THIEN_QUAN`, `inside:true`, map `2998`, nhưng `stage.isInMission=false`, `curLv=9366`, `curWare=0/3`, không có target, `monsters=1` (mob lạ `occ=110003`, Boss mong đợi `occ=229366`). `TQ_AUTO.reason='waiting_3_waves'`, `presses=354` nhưng `lastPressAt` cách đây ~530 s; `KVPV_COMBAT_ENGINE` `casts=0`, `yield_tower_owner`; watchdog `blindMs≈530 s`, `stuckReason='tq_no_boss'`, `targetSelect={key:'THIEN_QUAN/2998///',count:3,cap:3}`, `exits=7`, `lastExitReason='target_select_cap'`. Nhân vật đứng yên 9–10 phút dù `desktop_applied`, `stageAllowed:true`, `stageGuard.locked:false`.

**Nguyên nhân**: ba đường đều bỏ qua trạng thái này. `09.frozenStageExit()` từ chối exit vì `isInMission!==true`; watchdog chỉ `selectTar(1,-1)` đến cap 3 rồi dừng; `11.autoVuotTick()` chỉ bấm auto khi `scope.inside!==true` (vào từ map thường) hoặc khi đã ở trong ải có wave `>=3` + boss proof. Ở giữa hai trạng thái (đứng trên map TQ sau exit/challenge hỏng) `curWare=0` mãi, không thể có boss proof, nên không ai ghi cờ `m.auto` để mở ải mới.

**Sửa** (`esm/modules/11-auto-tianquan.mjs`, 3 chỗ trong module có sẵn):
- Nhánh mới trong `autoVuotTick()` ngay sau khi xác nhận `scope.inside===true`: nếu `kind===THIEN_QUAN` mà `stage.isInMission!==true`, dùng chính `stageGate('tq-auto-map-entry',true,true,scope)` + `pressStageAuto(...,'pressed','entry_pressed_from_stage_map')` của đường vào thường. Giữ nguyên mọi gate của `stageGate`: `requested`, `native_auto_on`, `tuVuotCanRun`, `event_hold`, `ENTRY_POLICY.manual`, dead/UI, settle 5 s, stage trống, `scene.can/acquire('stage')`.
- Cờ `m.auto` bị bỏ quên trên map TQ quá `TU_VUOT_SETTLE_MS` (5 s) thì xoá rồi để nhịp sau bấm lại — tránh lặp lại lần kẹt với `auto===true` mà không có ải.
- Không set `entryArmed` ở nhánh này (dùng counter `pressed`): nếu set, đoạn disarm chạy tick kế tiếp sẽ xoá `m.auto` trước khi native kịp `challenge()`. Telemetry `status().mapEntries` đếm số lần vào lại từ map.

**Giữ nguyên**: `01.safeContext()`, contract `exit()`, `m.auto` ownership của `11`, `EVENT_PRIORITY`/manual, một cửa sổ—một người gửi, far-ring 310, target/cooldown/range/RPC/gói tin, không fake `finishLevel`, không forge damage. Không thêm module/wrapper/test.

**Verify**: `node --check` + `git diff --check` sạch; `npm run build` → V1 `f644106a35bc` (127 module), ESM `600caa61653a`; `node build-android.cjs` đồng bộ userscript/ZIP. Sau build addon tự nạp lại: tab có `mapEntries:0` (field mới), `KVPV_INIT_ERRORS={}`, watchdog `blindMs:null`, `targetSelect.count:0`, `bossProof:true`; actor đã rời map TQ sang Linh Lung theo luồng automation thường. Không chạy test suite theo chỉ thị dự án.

**Giới hạn**: nhánh mới chỉ bấm lại khi `KVPV_TQ_AUTO_CONTROL.requested=true`; nếu user tắt tự vượt/đang event/manual/UI thì cố ý không vào ải. `scope.floor` của TQ là `null` nên `targetSelect.key` vẫn thiếu lv/wave nhưng cap 3 đã chặn spam; không đổi key ở `09` trong đợt này.

## #90 — Tự sửa đơ trên map thường (build `17ff31ad407d`)

**User yêu cầu**: chọn phương án (1) sau khi được liệt kê các dạng đơ còn lại — "map thường `OUTSIDE` chỉ có `32-combat-stall` đọc, không tự recover".

**Audit**: `12-basic-outside.mjs` là sender duy nhất của map thường, có timer 16 ms riêng nhưng không có watchdog tự sửa. Các lý do `waiting_native_target` / `waiting_native_range` / `combat_dispatch_wait` / `waiting_ready_skill_thuong_or_tuyet_hoc` có thể đứng vĩnh viễn nếu hook `_f7t`/`combat` bị hot-reload làm rơi, `S.lastCast` bị kẹt, sweep pending không commit, hoặc lane player bị owner cũ giữ. `32-combat-stall.snapshot()` chỉ trả `diagnosis:'possible_combat_stall'`; `recover()` của nó gọi `KVPV_XA_MENH_LV2.recover?.()` — không phải phục hồi controller map thường. Đồng thời phát hiện `__getKVPV_BASIC10()?.stop()` chỉ có `12` (stop bản cũ khi cài lại) và `30`/`99` (start lại), nên `S.enabled` không phải nguyên nhân chính.

**Sửa** (`esm/modules/12-basic-outside.mjs`, 4 chỗ trong module có sẵn; `32-combat-stall.mjs` 1 chỗ đọc):
- `S.stall` lưu `key` theo `map/sceneType/(occ,id)`, `signature` theo bốn counter do chính controller sở hữu (`attempts`, `targetSearches`, `normalMapSearches`, `normalMapMoves`), mốc `since/lastSeen/lastAt/lastSelectAt`, `selects`, `rearms`, `lastReason`.
- `observeOutsideStall(now,role,selector,combat())` gọi từ đầu `tick()` nhưng chỉ khi `!road()`, `normalMapClear()`, actor/session hợp lệ, không dead/hidden/manual/UI/event. Signature đổi hoặc `lastSeen` gián đoạn quá ngưỡng thì reset đồng hồ — map không có quái vẫn gọi `selectTar` mỗi 800 ms nên `normalMapSearches` đổi và **không** bị coi là đơ.
- Sau `KVPV_OUTSIDE_STALL_MS` mặc định `60 s` không có bất kỳ tiến triển nào: `release()` để tick sau `bind()` lại hook, `S.lastCast=-Infinity`, xoá `S.sweep.pending`, nếu reason cũ là `combat_dispatch_wait` thì `forceClaim('12-outside-stall',40,'player')`, và tối đa 3 lần `selectTar(1,-1)` cho một generation target (cách nhau 800 ms). Cooldown giữa hai lần tự sửa `15 s`. Không timer mới, không sender mới, không RPC/gói tin/giả cooldown.
- `status().outsideStall` phơi toàn bộ trạng thái trên; `32-combat-stall.snapshot()` phơi thêm `outsideStall` để quan sát cùng snapshot diagnosis.

**Giữ nguyên**: `01.safeContext()`, mọi gate dead/hidden/UI/event/boss-team/manual, role/selector/combat native, `isValidTarget`/`isValidRange`, `forceClaim` chỉ đúng cửa sổ stall, Road cadence, far-ring handoff, target/cooldown/RPC/packet, không KNB/fee/GM/holy, không forge damage. User vẫn có thể chỉnh ngưỡng read-only `window.KVPV_OUTSIDE_STALL_MS` (>=10 s).

**Verify**: `node --check` 2 file OK; `git -c core.whitespace=cr-at-eol diff --check` sạch; `npm run build` → V1 `17ff31ad407d` (127 module), ESM `9559a9e1ecee`; `node build-android.cjs` đồng bộ. Sau reload tab `...a0a1`: `KVPV_BASIC10.status().outsideStall` và `KVPV_COMBAT_STALL.status().outsideStall` đều có `waitMs:60000`, `cooldownMs:15000`, `rearms:0`, `errors:{}`, `scope:'OUTSIDE'`, reason hiện tại `combat_dispatch_wait` — đúng trạng thái sẽ được watchdog xử lý nếu giữ nguyên 60 s. Không chạy test suite theo chỉ thị dự án.

**Giới hạn**: watchdog chỉ sửa controller của chính nó; không sửa server không spawn quái, popup lạ, event/manual hold hay lease bị module khác giữ (các trường hợp đó cố ý dừng). `selectTar` vẫn là lệnh native monsters-only, giới hạn 3 lần/generation nên không spam. Cần quan sát một ca stall thật để xác nhận `rearms` tăng và cast trở lại sau đó.

## #91 — TQ map mà game đánh dấu common scene: thoát có gate riêng (build `45b6d423852c`)

**Triệu chứng (02:47, actor `...946`)**: sau khi bật profile đêm, vẫn đơ dù bản #89 đã chạy `mapEntries=42`. Live: map `2996`, `scope.kind=THIEN_QUAN`, `inside:true`, nhưng `stage.isInMission=false` **và** `SceneUtil.isCommonScene=true`, `curScene=35`, `curWare=0/3`, `monsters=6` có `occ=110003` trong khi `expectedOcc=229369`, `bossProof=false`. `09.farWatchdog`: `blindMs≈146s`, `stuckReason='tq_no_boss'`, `castCount` đứng ở 2628, `recoveries=102`, `exits=3`; `TH300` kẹt `ring_recovery` ở distance `262` thay vì 310.

**Nguyên nhân mới**: bản #89 chỉ bấm `m.auto` để mở ải. Ở trạng thái này native không `challenge()` được (client nghĩ đang ở common scene), nên cờ bị xoá/bấm lại theo chu kỳ ~10 s (`mapEntries` tăng nhưng `entries=0`, `curWare` vẫn 0). `09.frozenStageExit` và `KVPV_SCENE_ENTRY_GUARD.recover()` đều bị chặn vì `isInMission!==true` / `document.hidden=true` — trong khi game vẫn mô phỏng ở tab ẩn. Đọc native: `checkEnterScene(0,false)===true`, `rqEtScene` có sẵn, tức client vẫn cho rời map.

**Sửa**:
- `esm/modules/02-scene.mjs`: `requestSceneExit(reason,opts)` chấp nhận `opts.commonStage===true` chỉ khi `KVPV_TQ_SCOPE.status()` báo `inside`, `type===35` và `SceneUtil.isCommonScene===true`. Khi đó mới bỏ qua gate `isInMission!==true`; mọi gate khác (halt/dead/UI/manual/event) và `checkEnterScene(0,false)` vẫn giữ nguyên. Không có quyền này thì `exit()` vẫn trả `not_in_mission` như cũ.
- `esm/modules/11-auto-tianquan.mjs`: trong nhánh map-TQ-không-có-ải của #89, nếu `isCommonScene===true && !tqBossProof(scope)` thì khởi động đồng hồ riêng; sau **30 s** gọi `exit('tq_common_scene_stall',{commonStage:true})`, cooldown **60 s** giữa hai lần, đếm `status().commonExits`, ghi diagnostic `{type:'tq_common_scene_exit',ok,reason,lv,at}`. Sau khi exit gửi thành công, reset đồng hồ để đường `enterFromCommon()` ở OUTSIDE lo phần vào lại ải.

**Giữ nguyên**: contract `exit()` cho mọi caller khác, `checkEnterScene(0,false)` là authority cuối, `01.safeContext()`, manual/event/UI/dead/halt, một người gửi, không `finishLevel`, không forge packet/damage. Không dùng `recover()`/relogin trong ca tab ẩn.

**Verify**: `node --check` 2 file OK, `git -c core.whitespace=cr-at-eol diff --check` sạch; `npm run build` → V1 `45b6d423852c` (127 module), ESM `c4abee6e7055`, Android đồng bộ. Sau build renderer của tab game trở nên không phản hồi CDP (`Runtime.evaluate`/`Page.getFrameTree` timeout, 0 execution context) nên chưa đọc được `commonExits` tăng — cần kiểm tra lại khi tab phản hồi. Không chạy test suite theo chỉ thị dự án.

**Giới hạn**: nếu native `checkEnterScene(0,false)` từ chối thì `exit()` trả `native_denied` và hệ thống chỉ thử lại sau 60 s (không ép server). Ca này khác #89: #89 sửa "không có ải", #91 sửa "có map TQ nhưng client nghĩ là common scene".

## #92 — Không đợi hết 180s cap khi TQ blind/exits đã cạn (build `dc7a8a7e53bc`)

**Triệu chứng (03:13, actor `...946`)**: map `2996`, `curLv=9369`, `curWare=3/3`, `isInMission=true` nhưng `SceneUtil.isCommonScene=true`, `monsters=1` (mob lạ, `bossProof=false`). `TQ_AUTO.reason='stage_complete_empty'`, `farWatchdog.exits=2/2`, `stageExit.capReleaseInMs≈165000`, `lastExitReason='target_select_cap'`, `sinceCastMs≈170s`. Actor đứng im chờ hết cửa sổ cap 180 s dù `checkEnterScene(0,false)===true`, tab không ẩn, manual/event đều sạch.

**Nguyên nhân**: `frozenStageExit()` chỉ gọi `recoverFrozenStage()` khi `stageComplete` (cần `alive===0`). Ở đây còn 1 mob lạ nên `stageComplete=false`, rơi vào nhánh `blind` chờ 30 s rồi bị gate `farStageExitLvExits>=cap` chặn đến hết 180 s. Thêm vào đó, `recoverFrozenStage()` chỉ nhả `farStageStalledKey` khi `reason==='throttled'` — nếu `recover()` bị từ chối vì `hidden`/UI/dead thì key dính và mọi exit/recover sau đó bị chặn bởi `if(farStageStalledKey===stageKey)return false`.

**Sửa** (`esm/modules/09-modes.mjs`, 2 chỗ):
- `recoverFrozenStage()`: **mọi** kết quả `ok!==true` đều release one-shot key (không chỉ `throttled`), để tab ẩn một nhịp không biến stage thành "give up" vĩnh viễn.
- Trigger recover mở rộng: `exitSwallowed` (đã có: ignored/unverified/cap) + (`stageComplete && emptyMs>=exitWaitMs` **hoặc** `blind && !stageComplete && blindMs>=tqNoBossExitMs()`). Dùng reason `tq_no_boss_cap` cho nhánh blind. Vẫn đi chung một `recoverFrozenStage()` → một lần/stageKey, throttle relogin 10 phút của `KVPV_SCENE_ENTRY_GUARD`, không thêm timer/sender/exit budget.

**Giữ nguyên**: mọi gate exit (`exit()`/`recover()`), verify 3 s, cap 2/cấp, unverified cap 2, 3 ignored → relogin, `model.auto` ownership của `11`, `01.safeContext()`, priority/event/manual/UI/dead/hidden, far-ring 310, target/range/cooldown/RPC/packet. Không forge damage, không `finishLevel`.

**Verify**: `node --check` + `git -c core.whitespace=cr-at-eol diff --check` sạch; `npm run build` → V1 `dc7a8a7e53bc` (127 module), ESM `7e52a30b1072`, Android đồng bộ. Sau build actor tự sang TQ map `2991`, `mission:true`, `waiting_target_spawn`, `exits:0`, `errors:{}` — chu kỳ mới sạch, chưa tái hiện ca blind-cap để đo `tq_no_boss_cap`; self-heal được vũ trang trong bundle. Không chạy test suite theo chỉ thị dự án.

**Giới hạn**: vẫn tôn trọng throttle 10 phút của relogin và mọi gate ẩn/UI/manual/event — nếu `recover()` bị từ chối thì key được nhả và hệ thống quay lại exit ladder cũ (nay cap 10 s), không ép server.

## #93 — Rút cooldown/cap-release exit từ 180s xuống 10s (build `f25ac4287f78`)

**User yêu cầu**: "cooldown 180s dài quá giảm xuống 10s" sau khi quan sát actor đứng chờ hết cap window ở #92.

**Sửa** (`esm/modules/09-modes.mjs`): `FAR_STAGE_EXIT_COOLDOWN_MS=10000`; `FAR_STAGE_EXIT_SLOW_MS` là alias nên cap-release/unverified-release cũng còn 10 s. Thêm `farStageExitCooldownMs()` đọc override `window.KVPV_FAR_STAGE_EXIT_COOLDOWN_MS` (>=1000 ms) và dùng ở gate cooldown giữa hai map thay vì hằng số; phơi `stageExit.cooldownMs` cạnh `slowMs`. `FAR_STAGE_EXIT_FAST_MS=12000` và `FAR_STAGE_EXIT_VERIFY_MS=3000` giữ nguyên.

**Giữ nguyên**: cap 2 exit/cấp, unverified cap 2, verify 3 s, 1 exit/key trong `farFrozenExitMs()=60s`, throttle relogin 10 phút, mọi gate exit/manual/event/UI/dead/hidden, `exit()`/`recover()` contract, `01.safeContext()`, far-ring 310, target/range/RPC/packet. Không thêm sender/timer.

**Verify**: `node --check` + `git -c core.whitespace=cr-at-eol diff --check` sạch; `npm run build` → V1 `f25ac4287f78` (127 module), ESM `aace1fa83f95`; Android đồng bộ. Live sau reload: `KVPV_MODE.status(false).farWatchdog.stageExit.cooldownMs=10000`, `slowMs=10000`, `exits:0`, `KVPV_INIT_ERRORS={}`. Không chạy test suite theo chỉ thị dự án.

**Giới hạn**: 10 s là cooldown giữa hai lần exit **đổi map**; cùng một stage key vẫn bị chặn 60 s bởi `farExitSentKey/farExitSentAt`, và relogin vẫn throttle 10 phút — nên không tạo vòng spam exit. Có thể chỉnh thêm qua override read-only mà không rebuild.

## #94 — Vào TQ từ map thường khi `curWare < cfg[2]` (build `33b2ce87ebed`)

**Triệu chứng (03:23, actor `...946`)**: map thường `1007`, `scope.kind=OUTSIDE`, `curWare=2/3`, `TQ_AUTO.reason='waiting_target_spawn'`, `entries` tăng 18→25 nhưng map không đổi. `basic.reason='normal_map_approaching'`, target quái lạ `occ=110003`, máu giảm và actor vẫn di chuyển — **không phải đơ combat**, mà là đơ đường vào ải.

**Nguyên nhân**: đọc native setter `model.auto` → `_Eit()`:
```js
this._Vit && (_t=this._Vit[2], _pwh.ins.auto) && _pwh.ins.curWare === _t &&
  _Ij._Dit.ins.challenge(this._Vit[0]);
```
Native chỉ gọi `challenge(mapId)` khi `curWare === cfg[2]`. Sau reset/thoát ải `curWare=2`, nên mọi lần `stageGate(entry=true)` ghi `m.auto=true` đều bị `_Eit()` bỏ qua. `stageGate` cố ý bỏ wave gate cho đường vào, nhưng bản thân native không theo.

**Sửa** (`esm/modules/11-auto-tianquan.mjs`):
- `pressStageAuto()` sau khi ghi `m.auto=true`: nếu `wave<needed` thì lấy `mapId=getCfgByLv(curLv)[0]` (fallback `m._Vit[0]`) và gọi **chính API native** `_Ba._Co._Dit.ins.challenge(mapId)`. Đây là hàm mà `_Eit()` sẽ gọi nếu wave khớp; vẫn đi qua wrapper authorize/đếm sự kiện của `04-engine`, scene lease do `stageGate` đã acquire. Nếu challenge throw → release lease, reason `native_challenge_error`.
- Khi `wave>=needed` không gọi thêm — tránh double challenge, cờ auto tự làm việc như cũ.
- Counter `status().directChallenges` để quan sát.

**Giữ nguyên**: mọi gate `stageGate` (requested, native_auto_on, daily, event, manual, dead/UI, settle 5s, stage trống, boss proof trong ải, `scene.can/acquire`), `tuVuotSettleClear`, `entryArmed`, exit/recovery ladder, one sender, RPC/packet/cooldown/range/target. Không forge challenge packet, không sửa wave counter.

**Verify**: `node --check` + `git -c core.whitespace=cr-at-eol diff --check` sạch; `npm run build` → V1 `33b2ce87ebed` (127 module), ESM `9d615dc091ef`, Android đồng bộ. Sau build actor đang ở Linh Lung (`scene_busy`), `directChallenges:0`, `errors:{}` — chưa có ca OUTSIDE wave 2/3 để đo trực tiếp; self-heal đã nạp trong bundle. Không chạy test suite theo chỉ thị dự án.

**Giới hạn**: chỉ gọi challenge khi có `mapId>0` và native API tồn tại; nếu native từ chối thì vẫn quay lại chu kỳ settle/auto cũ, không ép server. Cùng một cửa sổ vẫn một sender (`11` giữ stage lease).

## #95 — commonStage exit bị nuốt thì escalate sang recover (build `3ad674fe18d6`)

**Triệu chứng (03:28, actor `...941`)**: map TQ `2991`, `isCommonScene=true`, `isInMission=false`, wave `2/3`, `monsters=8`, `m.auto=true`, `directChallenges=8`, `commonExits=1`, không cast 56 s. Gọi `exit('tq_common_scene_stall',{commonStage:true})` thủ công trả `ok:true` nhưng sau 10 s map vẫn `2991`, common vẫn `true`, watchdog lại đếm `commonExits=2`, `directChallenges=10` — exit bị client ACK rồi nuốt.

**Nguyên nhân**: #91 chỉ lặp exit mỗi 60 s, không verify map sau khi gửi; khác với `09-modes` đã có verify 3 s + unverified/ignored → `recoverFrozenStage()`.

**Sửa** (`esm/modules/11-auto-tianquan.mjs`): `commonExit` thêm `verifyAt/exitMap/recoverKey/recovers`. Sau `exit()` thành công, đợi 3 s rồi so scope: nếu map vẫn cũ **và** vẫn common scene → gọi `KVPV_SCENE_ENTRY_GUARD.recover('tq_common_scene_stall_ignored')` đúng **một lần/stage key**, nhả key ngay nếu recovery bị từ chối (`throttled`/`hidden`/UI/dead) như #92. Nếu map đổi hoặc hết common scene thì reset agree và quay lại entry bình thường. Phơi `status().commonRecovers` + diagnostic `tq_common_scene_recover`.

**Giữ nguyên**: mọi gate của `exit()`/`recover()`, throttle relogin 10 phút, 30 s dwell + 60 s cooldown của common-exit, `stageGate`, native challenge trực tiếp của #94, one sender, far-ring/target/RPC/packet. Không thêm timer/sender.

**Verify**: `node --check` + `git -c core.whitespace=cr-at-eol diff --check` sạch; `npm run build` → V1 `3ad674fe18d6` (127 module), ESM `f108c833abc3`, Android đồng bộ. Sau build acc phụ ở Linh Lung (`2021`), `TH300.fastCasts=48`, `KVPV_INIT_ERRORS={}`, không còn kẹt common-scene TQ; `commonRecovers=0` nên nhánh recover mới chưa được tập huấn live. Không chạy test suite theo chỉ thị dự án.

**Giới hạn**: vẫn tôn trọng `document.hidden` và throttle 10 phút của `recover()`; nếu bị từ chối thì nhả key và quay lại vòng exit 60 s, không ép relogin. Cần một ca common-exit nuốt thật để thấy `commonRecovers` tăng.

## #96 — Hybrid AI Decision Engine M1–M10 trong `43-context-brain.mjs` (build `fecb0d229704`)

**Bối cảnh**: KVPV có **ba cơ chế veto** độc lập (scene lease 4 s, combat lane `player|companion|movement|manual`, stage ownership 15 s) nhưng **không có vòng lặp chấm điểm** nào trả lời "trong các việc đang mở, việc nào đáng làm ngay". Bảy tầng dưới đây bổ sung đúng khoảng trống đó, **tất cả chỉ đọc / advisory**, nằm gọn trong một module sẵn có thay vì tạo engine riêng.

| M | Tầng | API | Dòng | Build |
|---|---|---|---|---|
| M1 | State Analysis | `snapshot()`, `analyse()` | +186 | `346c7aa46e79` |
| M2 | Unified Rule Engine | `constraints()` | +186 | `f8ed66149e6a` |
| M3 | Decision | `choose()` | +138 | `002c3ce83d77` |
| M4 | Observation (shadow) | `shadow.{status,log,reset,observe}` | +96 | `2033f5fe6678` |
| M5 | Resource Budget | `budget()` | +36/−7 | `d728bf1b64a2` |
| M6 | Action Planner | `actionPlan()` | +70/−7 | `044d9c80b39e` |
| M7 | Execution Gate | `execute()`, `execution` | +44/−2 | `436b5c18a6ea` |
| M10 | Safety/Recovery | `guard.{status,reset}`, `health()` | +77 | `bc565f0264a6` |

**Bất biến đã giữ**: `allowKNB:false` (M2 luôn `deny` `spend_knb` với `severity:'block'`; M5 phơi `knbViolation` nếu policy bật), material reserve (M5 hạ `materialFactor` 0.7→0.4 khi reserve bật), Events > Daily (M2 cross-check: reservation còn hiệu lực mà trọng tài báo clear ⇒ `unknown`; M3 cho `event` điểm urgency 1.0), một sender (không tầng nào gọi RPC/combat/moveTo/recovery), actor isolation (cache khoá theo actor, lệch ⇒ `unavailable`), không timer mới (M4 neo vào `autoPveTick` 1 s sẵn có), `EVENT_PRIORITY.hold()` không bị gọi từ tầng thuần (dùng `timeline.reservation()`, cache key có cờ `skip`).

**Phát hiện trong quá trình làm**:
1. `01-parallel-actions.start()` luôn trả `false` với `reason:'red_dot_only'` và `tick()` thoát ngay dòng đầu ⇒ module **đang tắt hoàn toàn**, không còn là consumer của `activity()`. Vì vậy M4 không đặt shadow ở đó.
2. **Lỗi M3↔M6**: `daily_trial` cho `progress` cao hơn khi `inFlight` (0.85 > 0.75) ⇒ engine chọn trial đang chạy, rồi `actionPlan` chặn bằng `trial_idle`. Đã sửa `0.85 → 0.3`, bỏ risk thừa. Kiểm lại: trial ready `0.5225` (executable), trial in-flight `0.3650` (không), event 3 phút vẫn `0.71` và thắng.
3. **Knapsack (M5 theo lộ trình cũ) không làm được**: `phongThuyCandidates()` (`src/04-engine.js:8599`) trả `{current,itemId,need,have,remain}` tức có cost thật, nhưng `KVPV_UPGRADES.phongThuyCanNang()` gọi `console.table` (side effect, không được gọi trong hot path) và **không có nguồn value** để so sánh upgrade ⇒ mọi knapsack sụp về cheapest-first, đúng cái `phongThuyTask()` đã làm. Đã hoãn, ghi lý do trong output (`knapsack:'deferred_no_value_source'`).

**M7 chưa nối dây**: `EXECUTION_ENABLED` là hằng `false`; `execute()` luôn trả `executed:false` (literal, không phải biến) nên không có nhánh nào gọi native kể cả khi bị sửa. `EXECUTION_CONTRACT` chỉ ghi entry point đã đọc thấy: `stage_progress → KVPV_DAILY.tuVuotIdle` (verified), 4/5 còn lại `module:null, verified:false`. Bật thật cần: xác minh chữ ký RPC 4 executor còn lại + sửa hằng + chỉ đạo trực tiếp.

**Cách kiểm chứng khi chạy thật** (chưa thực hiện): gọi `KVPV_CONTEXT_BRAIN.health()` — một lời gọi trả cả bảy tầng. Đọc `shadow.status()`: `quality.unavailable` cao ⇒ M1 không đọc được dữ liệu; `noChoice` ~100% ⇒ ngưỡng/trọng số sai; `flips` lớn ⇒ lựa chọn dao động; `ready.no` cao ⇒ tiên quyết M6 chặn. Chỉnh lúc chạy được: `stateEngine.decision.threshold/.weights`, `stateEngine.budget.materialFactor*`, `shadow.config.sampleMs`, `guard.config.*`.

**Giới hạn**: **không tầng nào đã chạy trong game** — toàn bộ xác minh là build + đọc source + kiểm số học bằng `node -e`. M8 (Feedback) và M9 (Learning) **chưa làm** vì M7 đóng cứng, không có kết quả thực thi để phản hồi hay học. Rollback: `stateEngine.setEnabled(false)` (mọi tầng trả `unavailable`), hoặc `git revert` từng commit.

## #97 — Gói skill: đồng bộ vòng xoay ở Tháp (build `27449b3e738d`)

**Bệnh**: `skillPriority='tuyet_hoc_first'` được dùng như cổng chặn đầu tiên trong `sweep` (`08-range-evidence:4221`), nên **mọi tick có ít nhất 1 TH sẵn sàng là 100% TH**; pool skill thường không bao giờ chạy. Đo trên `d3281a3eccc8` ở Thiên Quan: `thGate.readyCount 8` suốt cửa sổ, `hitRotate.hits 38` nhưng `switches 0 / thCasts 0 / basicCasts 0`.

**Ba thay đổi** (một chủ cho mỗi quyết định):
1. `08`: `tuyet_hoc_first` không còn short-circuit weave. Ý nghĩa mới = "TH mở chu kỳ và không bị `basicAskGap` chặn", số lượng = 1 TH mỗi `thWeave` (`comboPolicy.cadence`, đang 2) lần cast thường. Fallback cùng tick `(!thuong.length&&!rest.length)` giữ nguyên nên không thể đứng.
2. `08`: khe 500 ms chỉ còn là **luật của basic**. Pool ở nhánh Tháp là skill thường (không phải basic) nên bị áp 500 ms = stutter cứng giữa hai skill khác nhau. Nay: basic 500 ms, còn lại `askGap()` (30 ms ở vòng xa).
3. `50`: **tắt lại `hitRotate`**. Nó là controller xoay của nhánh **ngoài Tháp**, bị `tqFive` vô hiệu hoàn toàn; bật nó còn tắt comparator damage-per-attempt ở `ranked()` (`:4352`) ⇒ `damageFirst:true` và `basicBiasEvery:1` bị vô hiệu trên **mọi map thường**. Gói nay sở hữu weave qua `cadence` và đọc `visualSpeed` từ chính nó thay vì literal `1` trong `applyToScope()` (writer thứ hai đè gói mỗi lần handoff).

**Đo được**: `package.status().healthy true`, `drift []`, `cadence 2`, `hitRotate.enabled false`, `skillPriority tuyet_hoc_first`, `tqThPaceMs 1`. Trước khi vá: `animWaits 4556`, `animIdleMs 297 s`, `castAttempts` +1/s.

**Giới hạn**: chưa đo được nhịp TH→thường xen kế vì cả hai acc đều rời Tháp trong lúc kiểm (`inside:false`, type 10/0), `castAttempts 0`. Cần một ca có boss trong Thiên Quan để đọc `tqBasicStreak` chuyển 0→1→0 và hai id khác hệ (1001–1008 vs 8001+) xuất hiện trong `history()`.

## #98 — Gói skill: cắt chi phí `packageDrift()` 4,0 ms → 0,8 ms (build `90ec6b1bd4d3`)

**Đo trước khi sửa** (`performance.now()` bọc 200 lần gọi, CDP, cả 2 acc): `packageDrift()` = **4,03 ms** (acc chính) / **4,10 ms** (clone) mỗi lần; một `KVPV_TH300.status(false)` = **0,29 ms**. `packageAutoCheck()` gọi drift mỗi **2 s** trên vòng scan **1 ms** ⇒ một khối nghẽn 4 ms định kỳ = 24% khung hình 60 fps. Đây là "giật nhịp" thấy được, không phải lý thuyết.

**Nguyên nhân 1 — gọi trùng**: mỗi field trong object trả về tự gọi lại `W.KVPV_TH300.status(false)` trong closure riêng (`confirmedTailCut`, `basicBiasEvery`, `basicFairEvery`, `askDedupeMs`, `basicAskMs`, `basicNativeOrder`) ⇒ **7 lần dựng cả object** cho một lần drift; `KVPV_FAR_SCOPE.status()` bị gọi 2 lần. Nay tất cả đọc snapshot `th` / `far` lấy một lần ở đầu hàm. Đo lại: **1,99 / 2,11 ms**.

**Nguyên nhân 2 — `TRANSFORM10.status()` = 1,125 ms**: nó dựng `matchedSkills()`, `skillCoordinators()` và probe native `transformed()`. Gói chỉ cần **một boolean**, và module đã có accessor rẻ `isEnabled()`. Nay dùng `isEnabled()` (fallback `status()` nếu vắng). Đo lại: **0,75 / 0,85 ms** ⇒ giảm **81% / 79%**. `healthy:true`, `drift:[]`, `applied.transform.enabled:true` xác nhận accessor trả đúng.

**Sửa kèm — `setInterleaved()` không idempotent**: nó reset `mixed.wantBasic=false`, `mixed.suspended=false`, `mixed.unconfirmed=0` **mỗi lần gọi**, mà `applyToScope()` gọi nó ở mọi handoff và mọi lần `recoverFarRing()`. Hệ quả: cast đầu tiên sau mỗi lần recovery **không bao giờ là basic** — cùng lớp lỗi với `setHitRotate` pin phase. Nay chỉ reset khi `enabled` thật sự đổi.

**Chưa chứng minh**: vẫn chưa đo được nhịp TH→thường (cả 2 acc `inside:false`, type 2, `castAttempts 0`, `ready:0` trong lúc kiểm).

## #99 — Gói skill: controller thứ hai cũng short-circuit weave + chẩn đoán thật (build `4f429626bf3b`)

**Lỗi còn lại**: bản vá #97 chỉ sửa `08:4237` (nhánh Tháp). `skillPriority==='tuyet_hoc_first'` **còn một cổng nữa** ở `08:2821` trong `mapSkillSweep` — controller chạy trên **mọi map ngoài Tháp có boss** (điều kiện `!(towerFinish()&&canFight())` ở `08:4167`). Vì cooldown TH bị ép 0 nên `sweepPool` không bao giờ rỗng ⇒ `sweep` luôn true ⇒ **100% TH**, nhánh basic chỉ chạy khi native từ chối một TH. Đây là cùng một lỗi ở hai nơi; sửa một nơi thì gói vẫn "chỉ TH" ở nửa còn lại của bản đồ.

**Sửa**: `thFirst` không còn là cổng thay thế weave mà là **điều kiện dùng `basicStreak+1>=cadence`** thay cho cờ `pace.weave`. Ý nghĩa "ưu tiên" giữ nguyên bằng cấu trúc: nhánh TH đứng **trước** nhánh basic, và khe 500 ms chỉ nằm trong nhánh basic ⇒ TH không bao giờ bị khe basic chặn. `!orderedBasic.length` và `thWorthSlot` (TH đo được ≥1,5× basic) vẫn nâng TH lên khi không còn basic hoặc khi TH thật sự đáng slot ⇒ không thể đứng im và không mất damage đã đo.

**Chẩn đoán**: `skillPackageDiagnosis()` chỉ in `cc.reason` (nửa companion) nên ca "gói bật mà không cast" hiện `reason=native_companion_cooldown` trong khi chặn thật nằm ở `TH300.lastReason`. Nay in thêm lý do của skill caster, trạng thái chờ pose TH, và weave đang áp. Đo live build `4f429626bf3b`:

- acc chính: `skill: ring_recovery_in_progress; xoay: 1 TH mỗi 2 skill thường`
- clone: `skill: ring_recovery_in_progress; đang chờ pose TH (cap 2500ms); xoay: 1 TH mỗi 2 skill thường`

⇒ Hai acc **không** cast vì đang `ring_recovery_in_progress` (đi vòng ring), không phải vì gói skill. Đây là câu trả lời trực tiếp cho chuỗi câu hỏi "sao acc không cast" trước đó.

## #100 — Bằng chứng nhịp xoay + watchdog phá state khi đang khoẻ (build `5f2936c67b26`)

**Bằng chứng nhịp xoay (lần đầu đo được)**: `KVPV_TH300.dps(false).current.skills` trên acc chính trong Thiên Quan:

| Nhóm | Id | Hits | Damage |
|---|---|---|---|
| basic | 8005 | 31 | 639,97 B |
| basic | 8003 | 1 | 4,11 B |
| tuyetHoc | 1003/1004/1005/1006/1007 | 5/2/4/3/3 | 158,3/27,9/198,0/75,1/72,7 B |

TH **17 hit** / basic **32 hit** = **1 TH mỗi 1,9 basic**, khớp `cadence: 2`. Đồng thời basic dồn vào 8005 (31/32) ⇒ damage bias đang chạy. Kết luận: weave hoạt động, và **TH đáng 31,3 B/hit so với 20,6 B/hit của basic** (1,5×) — đúng ngưỡng `thWorthSlot` dùng để nâng TH khi đo được lợi thế.

**Lỗi watchdog**: `recoverFarRing()` không chỉ chạy sau một cửa sổ không cast — `09-modes` gọi nó **mỗi chu kỳ watchdog** (cả nhánh `targetOk` lẫn nhánh không). Đo trên `4f429626bf3b`: `farRecoveries` **47 → 50 trong 12 s** (~1 lần/4 s) trong khi `castAttempts` tăng **11** ⇒ actor đang cast 0,9/s mà recovery vẫn chạy. Mỗi lần như vậy nó xoá `ST.positioning`, `ST.moveGoal`, `resetRingRecovery()`, `ST.castBlock` và `forceClaim('08-far-ring-recovery',90,'movement')`. Tự nó là nguồn jitter.

**Sửa**: chỉ bỏ qua khi **chứng minh được là không có gì để cứu** — đang ở band (`tqCastBand`), `ST.castBlock==null`, và có cast trong 3 s (`ST.lastInvocation`). Actor kẹt sẽ trượt ít nhất một điều kiện; lệnh gọi không kèm `reason` (API export) **luôn chạy**. Đếm `status().farRecoveryHealthy` để việc bỏ qua **quan sát được** thay vì im lặng.

**Chưa quan sát được**: lúc kiểm acc ở `ring_recovery_in_progress` (ngoài band, `castAttempts 0`) nên `farRecoveryHealthy` vẫn `0`; nhánh mới chỉ chạy khi actor vào band và đang cast. Cần một ca đứng bắn boss để thấy counter tăng.

## #101 — Latch pose TH: **đính chính** (build `7272304be5cb`)

**Kết luận ban đầu (SAI)**: tôi đọc `thGate.animWait` = true 80/80 mẫu trong 20 giây và kết luận `ST.thAnimAt` là latch chết, đang tắt `stallWatchdog` vĩnh viễn. Tôi báo "sửa xong: poseBlockedPct 100 → 0".

**Đo lại khi acc đang đánh (build `ba7c446c2e24`)**: 150 mẫu @100 ms, **13 cast** trong 15 giây, `animWait` true **150/150** — tức con số không hề đổi. Con số "→ 0" trước đó đo **lúc acc vừa reload, không có target**, nên `animWait` false chỉ vì không có pose nào. Đó là **artifact của phép đo**, không phải kết quả của bản vá.

**Sự thật**: `ST.thAnimAt` được đóng dấu ở mỗi commit TH. Khi đang cast liên tục (~1 cast/s, animation ~1 s) thì cờ gần như luôn khác 0 — điều này **bình thường**, không phải latch. `stallWatchdog` bị chặn trong lúc đang animation, nhưng lúc đó actor cũng đang dispatch nên `lastDispatchAt` vẫn tiến ⇒ watchdog vốn không cần bắn. Không có bằng chứng watchdog bị tắt oan.

**Giữ lại**: bản vá vẫn **đúng và vô hại** — nó xoá cờ khi pose thật sự kết thúc thay vì đợi đủ 2,5 s, nên khi actor dừng animation thì watchdog trở lại ngay. Nhưng nó **không** phải bản sửa cho một lỗi đã chứng minh, và không được tính là một cải thiện hiệu năng.

**Sửa để không lặp lại**: `animWait` một mình **không** có nghĩa "bị pose chặn". Đã tách thành ba trường trong `status().thGate`: `animWait` (cờ có stamp), `posePlaying` (animation đang chạy thật), `animGateAgeMs` (tuổi cờ). Từ nay muốn nói "bị pose chặn" phải đọc `posePlaying`, không đọc `animWait`.

**Bài học**: khi một chỉ số đổi từ 100% sang 0% sau khi sửa, phải kiểm lại **trong cùng điều kiện tải** — nếu không thì đang đo sự khác biệt giữa "đang đánh" và "đang rảnh", không phải tác dụng của code.

## #102 — Tối ưu damage: ult bị client từ chối vẫn ăn nguyên slot (build `c277db689483`)

**Số đo** (`KVPV_TH300.dps(false).current.skills`, acc chính, Thiên Quan, build `7272304be5cb`):

| id | hits / attempts | unconfirmed | damage | **damage/attempt** |
|---|---|---|---|---|
| 1007 | 3 / 27 | 23 | 135,4 B | **5,01 B** |
| 1005 | 6 / 30 | 23 | 173,1 B | **5,77 B** |
| 1006 | 0 / 3 | 3 | 0 | **0** |
| 1008 | 0 / 4 | 3 | 0 | **0** |
| 8005 | 24 / 36 | 7 | 610,0 B | **16,94 B** |

Mỗi lần ult bị từ chối vẫn ăn **nguyên một slot** (~1 s thời gian actor) và trả về 0 damage. Ult đang **kém basic 3 lần tính theo attempt** (5,0–5,8 B so với 16,94 B) — nghịch với kết luận "TH đáng 1,5× basic" nếu chỉ nhìn damage/hit.

**Loại trừ nguyên nhân range**: `status().confirmedOver300` cho thấy 1001–1007 **đều đã chứng minh bắn được ở 306** với goal 310. Vậy không phải vì đứng xa.

**Nguyên nhân thật**: bản ép cooldown TH về 0 (`KVPV_TH_COOLDOWN_ZERO`) làm **cổng của mình** báo ult sẵn sàng trong khi **client vẫn giữ cooldown thật**. `thReadyGate` thấy 0 ⇒ weave dồn slot vào ult ⇒ client từ chối ⇒ `expire()` ghi `unconfirmed`. Đúng như comment cũ ở `08:2746` đã cảnh báo ("1007 landed 5 hits out of 154 attempts — exactly its 30s cooldown").

**Sửa (không đụng lệnh ép của user)**: `expire()` ghi id vừa hết TTL không damage; cả hai caster loại id đó khỏi pool trong `KVPV_TH_REJECT_BACKOFF_MS` (mặc định 6000, `0` = tắt). Cooldown ép vẫn nguyên — chỉ **không mời lại** skill vừa chứng minh là không cast được. Với cooldown thật ~30 s, backoff 6 s biến ~30 attempt lãng phí mỗi chu kỳ thành ~5; slot được nhả xuống nhánh basic.

**Kỳ vọng (tính từ số đo, CHƯA quan sát)**: ~55–60 slot lãng phí mỗi cửa sổ được chuyển sang 8005 với 16,94 B/attempt và tỉ lệ confirm 67% ⇒ khoảng **+600 B** mỗi cửa sổ, tức gần gấp đôi damage hiện tại của 8005 (610 B). **Chưa** xác minh được vì lúc kiểm 2 acc không có target (`thRejectHeld: 0`).

## #103 — Backoff luỹ thừa theo id + self-hold khi ult đã trúng (build `dd583a4c7950`)

#102 dùng **một mức phẳng 6 s**. Nhưng cooldown thật của 8 ult trải 7–30 s: với ult 30 s, backoff 6 s vẫn mời lại **5 lần mỗi chu kỳ**, tức vẫn lãng phí ~5 slot. Mức phẳng không thể đúng cho cả 1001 (7 s) lẫn 1007 (30 s).

**Sửa 1 — chụp cooldown thật trước khi xoá nó.** `forceThCooldownZero()` zero `row[1]`/`row[2]` mỗi tick, nên độ dài thật **chỉ tồn tại đúng một khoảnh khắc** trước khi bị xoá. Nay nó ghi `row[2]` vào `ST.thRealDur[id]` (lọc `0 < dur ≤ 120000`, cùng dải `thCooldownLeft` đã kiểm chứng `row[2]` là **duration ms**, không phải mốc thời gian) rồi mới zero.

**Sửa 2 — backoff luỹ thừa, trần = cooldown thật.** `thReject()` nhân đôi cửa sổ mỗi lần bị từ chối: 4 → 8 → 16 → 30, `Math.min(thRejectCapMs(id), prev*2)`. Trần là `thRealDur[id]` nếu biết, ngược lại **30 s**. Quan trọng: trần **không** được fallback về `base` — `Math.min(cap, prev*2)` với `cap === base` dừng ngay bước đầu, tức là tái tạo đúng mức phẳng vừa bỏ *và tệ hơn* vì sàn tụt 6 s → 4 s. Thời lượng chưa biết phải **nới** trần, không phải siết.

**Sửa 3 — self-hold: không trả giá để học lại điều đã biết.** Khi một ult **đã xác nhận trúng** (`onHit`, `08:4139`), client đã khởi động lại cooldown thật ngay lúc cast ⇒ độ dài đã biết chính xác. `thSelfHold(id,t)` giữ id đó đúng `thRealDur[id]` và **reset ramp về mức thật** (một cú trúng là bằng chứng skill cast được, không nên thừa hưởng cửa sổ đã nhân đôi từ chu kỳ từ chối trước). Không có bước này, weave mời lại ult ngay lập tức và đốt 1–3 slot để khám phá lại ranh giới — đúng những slot làm 1007 trông tệ 3× theo attempt.

**An toàn**: `thSelfHold` là **no-op tuyệt đối** khi `row[2]` chưa từng được công bố (`thRealDur` rỗng) — không đoán độ dài, vì đoán sai sẽ giam một ult lâu hơn cooldown thật của nó. Cả hai đường đều bị chặn trần `thRejectCapMs` nên **không thể** giữ quá cooldown thật; kể cả khi `expire()` của một cast cũ cùng id gọi `thReject` đè lên self-hold, `Math.min(cap, prev*2)` vẫn kẹp ở `cap`. Kill switch `KVPV_TH_REJECT_BACKOFF_MS=0` nay tắt **thật** (trước đó bị `Math.max(1000,…)` vô hiệu hoá, comment nói tắt được nhưng không tắt).

**Trạng thái**: `thGate` không còn một scalar `thRejectMs` (nó sẽ nói dối khi backoff theo id) — thay bằng `thRejectBaseMs`, `thRejectMsById`, `thRealDur`, `thRejectHeld`, `thSelfHeld`.

**Chưa xác minh live**: lúc build xong, **cả hai tab game đều không có bundle** (`typeof KVPV_V1 === 'undefined'`, chỉ có `__KVPV_KEY_BRIDGE` — boolean của chính game), tức client đang ở màn load/login. Không lấy được `thRejectHeld`/`thSelfHeld`/`dps().current.skills`. Khi vào game, kiểm: `KVPV_TH300.status(false).thGate` phải cho `thSelfHeld > 0` sau cú ult trúng đầu tiên, `thRealDur` phải có khoá 1001–1008 với giá trị 7000–30000, và `dps().current.skills` phải cho TH `hits/attempts` tiến gần basic thay vì 3/27.

## #104 — Khe basic 500 ms: đo trước khi hạ (build `aae87e1dddff`)

Nguồn damage tốt nhất trong bundle là **basic** (8005: 16,94 B/attempt, confirm 67%). Nó đang bị chặn bởi `CFG.basicAskMs = 500` — tối đa **2 cú/giây**, trong khi `CAST_RATE_LIMIT` đã là `1e29` (không giới hạn). Nếu khe này là nút cổ chai thật thì hạ nó là đòn tăng damage lớn nhất còn lại.

**Nhưng số đo cũ phản đối**: trong cửa sổ đo far-ring, `castAttempts` chỉ tăng 11 trong 12 s ≈ **0,9 cast/s** (≈1100 ms/cú) — *trên* 500 ms. Nghĩa là native cooldown + animation **có thể** đã là limiter thật, và khe 500 ms chỉ là con số không ai dám hạ. Hai khả năng này cho hành động **ngược nhau**, và hiện **không có cách phân biệt** vì nhánh chặn là `return -1` im lặng.

**Sửa**: không hạ mù. Đếm đúng chỗ chặn (cả hai cổng: `mapSkillSweep` và nhánh Tháp), rồi quy ra một số duy nhất đọc được ngay:

`basicGapMsPerCast = basicGapSkips × scanMs ÷ basicCommits`

- ≈ **0** ⇒ native cooldown/animation mới là limiter; hạ `basicAskMs` **không mua được gì**.
- ≈ **500** ⇒ khe chính là trần của nguồn damage tốt nhất và **phải hạ**.

Chỉ nhánh basic được đếm (`gapMs === basicAskGap()`); khe 30 ms của skill thường không phải trần damage nên trộn vào sẽ làm số liệu trông như khe 500 ms đang chặn trong khi không phải.

Hiện thêm vào `skillPackageDiagnosis()` (dùng lại đúng object `th` đã có, **không** gọi `status()` lần nữa — bài học `packageDrift` 4,03 ms): chỉ in khi `>= 100 ms/cú`, để actor khoẻ vẫn im lặng.

**Vì sao chưa hạ**: cùng lý do đã ghi ở #101 — đổi nhịp cast rồi đọc kết quả lúc acc rảnh là **đo sai**. Khe này phải được A/B trong **cùng điều kiện tải**, và hiện không có acc nào trong game.

## #105 — Né (dodge) của basic trong Tháp bị bỏ im lặng (build `609cbc6faab5`)

`onHit` ghi `dodges` cho một đòn damage-0 **chỉ khi** `thGap.measured.has(id)` **hoặc** `ST.basicPool.includes(id)` (`08:3992`). Nhưng `ST.basicPool` **chỉ được ghi ở nhánh map** (`08:2813`); nhánh Tháp không ghi gì. Vậy trong Tháp, `basicPool` là dữ liệu cũ của lần sweep map trước, và với basic chưa có dòng đo (`measured.has === false`) thì **mọi lần boss né đều bị bỏ**.

Hệ quả đúng bằng điều comment tại chỗ nói phải chặn: *"otherwise a skill the Boss dodges often keeps its inflated per-hit average and wins slots it does not deserve"*. Mẫu số `hits+dodges` mất phần `dodges` ⇒ damage/attempt bị **thổi phồng** cho đúng skill mà boss hay né ⇒ skill đó tiếp tục thắng slot. Và nó đau nhất **trong Tháp**, nơi boss thực sự được đánh.

**Sửa**: nhánh Tháp công bố pool basic thật của nó (`ids` lọc bằng chính `isBasic`, đúng vị từ mà nhánh zero-damage dùng), chỉ gán khi tập id **thay đổi** để hook selector 1 ms không cấp phát mỗi tick.

**Loại trừ giả thuyết sai (ghi lại để không lặp)**: tôi đã tưởng `cast.used=true` thiếu ở nhánh TH nên `expire()` sẽ vừa tính trúng vừa `thReject` ⇒ ult trúng bị giữ thêm 3,5 s. **Sai**: `cast.used=true` ở `08:4109` nằm **ngoài** nhánh `if(cast.basicCast)`, nên áp dụng cho cả TH. Ult trúng không bao giờ hết hạn, `thSeen` chỉ đếm cast bị từ chối, `thAttemptBudget()` tính `(seen+landed)/landed` — nhất quán. Hai sửa đổi dựa trên giả thuyết đó đã được **hoàn nguyên sạch** (cây làm việc về đúng `4a009edc`) trước khi làm việc khác. Bài học: đọc **ranh giới khối bao ngoài** trước khi kết luận một phép gán bị thiếu.

## #106 — Số đo live đầu tiên: `thRealDur` đúng, `readyCount` nói dối (build `1bef0165b197`)

Bundle `609cbc6faab5` **đã chạy thật trên cả hai acc** (client trong game, chưa có target). Đọc được:

| Trường | Giá trị đo |
|---|---|
| `thGate.thRealDur` | 1001=7000, 1002=10000, 1003=13000, 1004=15000, 1005=17000, 1006=24000, 1007=30000, 1008=20000 |
| `basicPool` | `[8005,8001,8002,8003,8004]` |
| `skillPriority` | `tuyet_hoc_first` |
| `thGate.readyCount` | **8** |
| `basicCommits` / `basicGapSkips` | 1 / 0 |
| `lastReason` | `ring_recovery_in_progress` |

**Xác nhận #103**: bước chụp `row[2]` trước khi `forceThCooldownZero` zero **hoạt động thật** — `thRealDur` đầy đủ 8 id, đúng dải 7000–30000 như `thCooldownLeft` đã kiểm chứng. Trần backoff giờ là số đo, không phải phỏng đoán.

**Lỗi chẩn đoán**: `readyCount` = 8 trong khi **cả 8 ult đang hâm** (7–30 s). Vì `forceThCooldownZero` zero `row[1]`/`row[2]` mỗi tick, cổng đọc hàng của client luôn thấy "sẵn sàng". Hành vi vẫn đúng (weave bị chặn bởi `thRejected`), nhưng đây là **con số đầu tiên** người ta đọc khi hỏi "sao không có ult", và nó nói dối. Sửa: `thGate.effectiveReady` = `readyCount` − số id đang bị giữ; `skillPackageDiagnosis()` in thẳng `ult: 8 báo ready nhưng đang giữ hết (cooldown thật 7000-30000ms)`.

**Cơ chế đã cân nhắc và TỰ BÁC BỎ** (ghi lại vì nó rất dễ bị làm lại): dựng cổng cooldown riêng bằng `ST.thRealAt` ghi lúc **commit**. Nếu client **từ chối** cast thì cooldown **không** khởi động, nên ghi lúc commit sẽ giam ult tới 30 s — tệ hơn hẳn backoff hiện tại. Ghi lúc **xác nhận trúng** thì nó trùng đúng `thSelfHold` đã có. Vậy không có cơ chế mới nào đáng thêm; thiết kế hiện tại (self-hold khi trúng + backoff luỹ thừa có trần chính xác khi bị từ chối) là đúng.

**Hệ quả cho `cadence`**: tổng cung TH thật = Σ(1/dur) = 0.5703 ult/s. Với `cadence = 2`, nhu cầu TH = (tốc độ basic)/2, nên **hoà vốn ở 1,14 basic/s**. Đo throughput cũ (~0,9 cast/s tổng) nằm dưới ngưỡng đó ⇒ cadence 2 hơi đòi nhiều hơn cung, nhưng khi `thIds` rỗng (mọi ult bị giữ) weave tự rơi về basic, nên phần dư chỉ mất đúng **lần từ chối đầu tiên** mỗi chu kỳ — không thể loại bỏ vì không có cách nào biết cooldown client bắt đầu mà không có một lần trúng.

## #107 — ĐÍNH CHÍNH #102/#103 bằng số đo mới, và ult "lạnh" vẫn chiếm slot (build `812c091d6b42`)

### Kết luận cũ đã bị số đo mới phủ định

Cửa sổ live 357 s trên `1bef0165b197`, acc `a0a1f981` (`dps(false).current.skills`, damage đã khớp):

| id | nhóm | hits | attempts | unconfirmed | dmg (B) | **dmg/attempt** |
|---|---|---|---|---|---|---|
| 1006 | TH | 10 | 21 | 11 | 680 | **32,36** |
| 1003 | TH | 19 | 31 | 12 | 557 | **17,96** |
| 1002 | TH | 20 | 35 | 15 | 623 | **17,80** |
| 1001 | TH | 26 | 49 | 23 | 814 | **16,62** |
| 1005 | TH | 12 | 27 | 15 | 388 | **14,38** |
| 1007 | TH | 7 | 18 | 11 | 213 | **11,84** |
| 1004 | TH | 10 | 35 | 23 | 374 | **10,69** |
| 8001 | basic | 139 | 172 | 3 | 1292 | **7,51** |
| 1008 | TH | 0 | 17 | 17 | 0 | **0** |

**#102/#103 kết luận "ult kém basic 3× theo attempt" — SAI khi áp lên build hiện tại.** Con số cũ (TH 5,01–5,77 B so với basic 16,94 B) đo trên build **trước** backoff + self-hold, khi 127 cast bị từ chối nằm trong mẫu số. Sau khi sửa, tỉ lệ confirm TH tăng từ 11–20% lên **29–61%**, và TH giờ **1,4–4,3× basic** theo attempt. Đổi lại, basic trong cửa sổ này là 8001 (7,51 B) chứ không phải 8005 (16,94 B) — nên so sánh chéo hai cửa sổ là không hợp lệ; chỉ kết luận được **trong cùng cửa sổ**.

⇒ **Không được hạ `cadence`.** Đề xuất "TH đắt hơn basic nên bớt ult" ở lượt trước là dựa trên số liệu đã hỏng; đã rút lại.

### Lỗi thật: cơ chế `TH_COLD` có nhưng nhánh Tháp không dùng

`TH_COLD` (`08:976`) quy định `hits === 0 && attempts >= 3` ⇒ `score = -1`, đẩy xuống **cuối** danh sách (không xoá — `08:973-975`). Nhưng nhánh Tháp chọn ult bằng `thIds[ST.tqTuyetCursor % thIds.length]` — **cursor chia đều**, không hề gọi `thUcbRank`. Nên 1008, đã 0 hit sau 17 attempt, vẫn nhận 1/N slot ult.

**Sửa**: `thPool = thIds` trừ các id lạnh, **chỉ khi còn ult khác không lạnh**; nếu tất cả đều lạnh thì giữ nguyên `thIds` (đúng nguyên tắc "đẩy xuống cuối, không xoá", roster không bao giờ chết đói). Cursor chạy trên `thPool`. Thêm `thGate.thColdSkips` để chứng minh nó chạy.

**Rủi ro đã cân nhắc**: `calibRow` khoá theo **scene** và reset sau 600 s (`08:3369-3373`), **không** theo boss ⇒ một id có thể bị bỏ oan ở boss khác trong cùng Tháp. Giảm thiểu bằng fallback "giữ đủ danh sách khi tất cả lạnh" và chỉ bỏ qua khi còn lựa chọn khác.

### Đo được: khe basic 500 ms KHÔNG phải nút cổ chai

`basicGapMsPerCast` = **3,4 ms** (acc `a0a1f981`) và **3,9 ms** (acc `53b37981`), với 316 và 269 basic commit. Tức khe 500 ms chỉ lấy ~3,5 ms mỗi cú — **hạ `basicAskMs` không mua được gì**. Câu hỏi mở từ #104 đã đóng bằng số đo, và quyết định **không hạ mù** ở lượt trước là đúng.

`effectiveReady` cũng đã **verify live**: acc 1 cho `readyCount 3` / `effectiveReady 0` — 3 ult báo ready nhưng đang bị giữ hết, đúng như thiết kế.

## #108 — ĐÍNH CHÍNH mức lợi của #107 + dụng cụ tách slot ult (build `c16309f7fa2c`)

### Mức lợi của #107 bị tôi phóng đại

#107 ghi lợi ích của cold-skip là **+2% đến +9%**, tính bằng `17 slot × 7,51 B`. Nhưng phép tính đó **giả định** 17 slot của 1008 đang cướp slot của một basic sẵn sàng. Đo live `812c091d6b42`: `thRejectHeld 170` / `thSelfHeld 178` ⇒ chỉ **~51%** ask ult là trúng, và **không có số đo nào** cho biết 49% trượt kia có cướp slot basic hay rơi vào lúc basic đang hâm.

Nếu phần lớn rơi vào **idle**, 17 slot của 1008 vốn cũng sẽ bỏ trống ⇒ lợi ích thật **gần 0**, không phải +2…+9%. Con số cũ phải coi là **chưa chứng minh**. Sửa cold-skip vẫn đúng về nguyên tắc (không bao giờ nên tiêu slot cho skill 0 hit), nhưng **chưa được phép nhận là đã tăng damage**.

### Dụng cụ tách slot: `thGate.thSlotMix`

Mỗi lần weave chiếm một slot cho ult, ghi nhận nó **chiếm của ai**:

| Bộ đếm | Nghĩa | Chi phí khi trượt |
|---|---|---|
| `overBasic` | có basic sẵn sàng ⇒ ult lấy slot của basic | ~7,51 B (8001 đo được) |
| `overRest` | chỉ có skill thường | nhỏ hơn |
| `overIdle` | không còn gì khác | gần như **miễn phí** |

Đây là phép đo **quyết định duy nhất còn lại** cho `cadence`: nếu đa số là `overIdle` thì tăng tỉ trọng ult là damage miễn phí (ult 11,8–32,4 B/attempt so với basic 7,51 B) và `weave: 2` nên hạ xuống 1; nếu đa số là `overBasic` thì 49% trượt đang được trả bằng basic bị mất và weave **phải giữ nguyên**. Không có số này thì mọi thay đổi `cadence` chỉ là đoán.

Thuần quan sát: không đổi hành vi, không đổi damage. `thSlotMix` chỉ tăng khi có target (weave chạy), nên **cần một trận đánh** mới có số.

### #109 — `weave: 2 → 1` (build `57989936bf3a`) — đặt cược có điều kiện hoàn

Lệnh user 2026-12-10: chọn hướng "sửa code trước, verify sau".

**Đổi**: `SKILL_PACKAGE.tuyetHoc.weave` 2 → 1 (`50-companion-combat.mjs:188`). Một ult mỗi lượt skill thường thay vì một ult mỗi hai lượt.

**Cơ sở duy nhất**: cửa sổ live `1bef0165b197` (357 s) — ult 11,8–32,4 B/attempt so với basic 8001 7,51 B. Nếu slot ult thực sự đổi lấy một basic thì đây là lãi.

**Điều chưa biết, và đây là lý do đây là đặt cược**: 49% ask ult bị từ chối (`thRejectHeld 170` / `thSelfHeld 178`). Nếu các slot đó đang cướp basic sẵn sàng (`overBasic`), damage **giảm**. `thGate.thSlotMix` là phép đo trả lời đúng câu này và nó **vẫn bằng 0** ở mọi lần probe vì cả 2 acc đều ngoài transaction boss (`outside_tianquan_native_combat`, `target_lost_grace`, `waiting_ready_skill_thuong_or_tuyet_hoc`).

**Điều kiện hoàn**: nếu `thSlotMix.overBasic` chiếm đa số ⇒ trả `weave` về 2. Đã ghi thẳng vào comment tại chỗ sửa để không ai nâng lại mà không có số.

**Hai cổng, không phải một** (bẫy đã trả giá): `comboPolicy.cadence` được đọc ở `08:2824` (`mapSkillSweep`) và `08:4322` (nhánh Tháp). Cả hai cùng đọc một nguồn nên đổi một chỗ là đổi cả hai. `configureCombo` chấp nhận `cadence` nguyên 1..60 ⇒ `1` hợp lệ, không bị kẹp về 2.

**Fallback `||2` giữ nguyên có chủ ý**: chỉ chạm tới trước khi `applySkillPackage` đẩy giá trị gói vào. Nếu để fallback = 1 thì bất kỳ lỗi cấu hình nào cũng âm thầm thành "ult mọi slot" — đúng kiểu nói dối mà bài học kill-switch đã cảnh báo.

### #110 — Lỗi do chính #109 sinh ra: `cadence=1` biến một slot trượt thành đứng im (build `9959477c2430`)

`08:4408` trả `-1` khi native không chọn đúng id vừa mời, và nó trả **trước** khi cập nhật `tqBasicStreak` (`:4409`). Với `cadence=2` điều đó chỉ mất **một** slot vì nhịp sau là nhịp basic. Với `cadence=1` **mọi** nhịp đều là nhịp ult (`basicStreak+1>=1` luôn đúng) ⇒ nếu client từ chối (cooldown thật vẫn còn, bị `forceThCooldownZero` che khỏi hàng của ta) thì actor **không cast gì** cho tới hết cooldown thật 7–30 s. Đây đúng loại lỗi "đứng im" mà user đã phàn nàn nhiều lần, và nó do thay đổi của tôi gây ra.

**Sửa**: nhánh `sweep` gọi `thReject(Number(chosen?.[0]))` trước khi `return -1`. `thRejected()` loại id đó khỏi `thIds`, cursor đi tiếp; khi cả 8 bị giữ thì `thIds` rỗng ⇒ `sweep` false ⇒ basic chảy lại. Thời gian xấu nhất bị chặn bởi **số ult trong roster (8)**, không phải bởi cooldown 30 s. Không thêm cơ chế mới, dùng đúng backoff sẵn có; `expire()` không double-count vì cast chưa được dispatch nên nó không bắn cho id này.

**Đo được sau build** (`9959477c2430`, cả 2 acc): `KVPV_COMBO_POLICY.status().cadence = 1`, `source = custom`; `KVPV_SKILL_PACKAGE.status().tuyetHoc.weave = 1` và `drift.tuyetHoc = false`. Bundle + Android đều chứa `weave: 1`.

**Vẫn chưa chứng minh**: `thSlotMix` còn 0 vì cả 2 acc ngoài transaction boss (`outside_tianquan_native_combat`, `target_lost_grace`). Điều kiện hoàn về `weave: 2` vẫn treo.

### #111 — Gỡ gốc: ngừng ép cooldown TH về 0 + cửa sổ ứng viên cho nhánh Tháp (build `a3d7f44ccb2a`)

**Đo trước khi sửa** (delta 5 s, build `9959477c2430`): acc ...946 `castAttempts` 158→165 (1,4/s), `thSelfHeld` 56→58, `thRejectHeld` 27 đứng yên — khoẻ. Acc ...941 `castAttempts` 108→112, `thRejectHeld` 35→39, `thSelfHeld` 28→28 ⇒ **4 ask ult bị từ chối trong 5 s, không ult nào trúng**. Không halt, không `lastError`, `slotMix` 0 trên cả hai (far-ring dùng `mapSkillSweep`, không phải weave Tháp).

**Sửa 1 — gỡ nguyên nhân gốc.** `forceThCooldownZero` (`08:1696`) giờ chỉ zero khi `W.KVPV_TH_COOLDOWN_ZERO === true` (mặc định **TẮT**). Đây chính là thứ làm `thReadyGate` báo ready trong khi client vẫn giữ cooldown thật ⇒ weave mời ult mà client không cast. Phần **chụp `row[2]` → `ST.thRealDur` được tách ra chạy vô điều kiện**, vì đó là phép đo (trần đúng cho backoff theo id) chứ không phải side effect; nếu để nó phụ thuộc cờ zero thì tắt zero là mất luôn bảng cooldown thật.

**Sửa 2 — nhánh Tháp yếu hơn nhánh map.** `mapSkillSweep` (`08:2937-2953`) thử tối đa 5 ult rồi cast basic ngay trong cùng nhịp. Nhánh Tháp (`08:4397`) chỉ mời **một** id; native từ chối là `return -1`. Ở `cadence=2` điều đó mất 1 slot; ở `cadence=1` mất **mỗi nhịp**. Nay nhánh Tháp dựng cửa sổ tối đa 5 ứng viên trong **một** lần gọi native — native tự chọn, nên không cần mở ask-gate lần hai và không thêm call. Nhánh thất bại vẫn `thReject` id đầu để cursor không kẹt.

**Kiểm sau build**: bundle + Android chứa `KVPV_TH_COOLDOWN_ZERO!==true`; `npm run build` xanh, 127 module.

**Đánh đổi đã biết**: tắt ép cooldown làm **cung ult giảm về đúng thực tế** (Σ 1/dur = 0,5703 ult/s). Với `cadence=1`, khi không có ult sẵn sàng thì weave rơi về basic — đúng hành vi, nhưng số ult/giây sẽ thấp hơn các cửa sổ trước (khi đó con số bị thổi lên bằng các cast bị từ chối). So sánh damage phải làm trong cùng điều kiện, không so với cửa sổ `forceThCooldownZero` đang bật.

### #112 — Watchdog ring recovery đập state khi target không castable (build `8c8d9130fa20`)

**Đo được** (build `a3d7f44ccb2a`, acc ...941, cửa sổ 9 s): `farRecoveries` **36 → 39**, `farRecoveryHealthy` **0**, `dist 310 = goal`, `target` có nhưng `blockedBy` gồm `target_not_eligible`, `lastReason` nhảy giữa `outside_tianquan_native_combat` và `ring_recovery_to_goal`, **0 cast**. Acc ...946 trong cùng lúc thì khoẻ: 12 attempt/8 s, 8 basic, 2 ult trúng, **0 ult bị từ chối**.

**Cơ chế lỗi**: cổng "đang khoẻ thì đừng đụng" (`08:5780`) coi bằng chứng khoẻ là **vừa cast trong 3 s**. Khi target tồn tại nhưng **không castable** (`outside_tianquan_native_combat`), `fastCast()` bên dưới là no-op ⇒ không bao giờ có cast ⇒ `lastInvocation` cũ ⇒ cổng không bao giờ mở. Kết quả: mỗi ~3 s nó xoá `ST.positioning`/`ST.moveGoal`, `resetRingRecovery()`, `forceClaim('movement')` và `ST.castBlock=null` để thực hiện một cast **không thể xảy ra**. Watchdog chống lại chính đường lấy target thay vì giúp nó.

**Sửa 1** — cổng khoẻ không phụ thuộc "vừa cast" khi target không castable: `castable=eligible(target,scope)`; skip khi `inBand && castBlock==null && (!castable || vừa cast)`. Đếm riêng bằng `farRecoveryIdle` (và `farRecoveryHealthy` như cũ) để chứng minh cổng chạy — cổng im lặng không counter là cổng không kiểm chứng được.

**Sửa 2** — chỉ xoá state di chuyển khi **thật sự** phải di chuyển: khối `ST.positioning=false; ST.moveGoal=null; …; resetRingRecovery()` được bọc trong `if(!inBand)`. Trên band recovery không tái định vị, nên xoá `moveGoal` chỉ có thể phá waypoint mà chủ khác vừa đặt. `ST.castBlock=null` vẫn xoá vô điều kiện vì đó chính là thứ nhánh này tồn tại để gỡ.

**Chưa verify live**: cần đọc lại `farRecoveries`/`farRecoveryIdle` sau reload để xác nhận vòng lặp đã dừng (kỳ vọng `farRecoveries` đứng yên, `farRecoveryIdle` tăng).

### #113 — Guard chặn steering rộng hơn chính comment của nó: đứng im trên MỌI map (build `8433121f1a57`)

User: "không cần thiết thiên quan, fix bug mọi map". Đo trên map thường (build `8c8d9130fa20`, acc ...946):

| Field | Giá trị | Nghĩa |
|---|---|---|
| `currentDistance` / `lastDistance` | **22,6** | actor dính sát target |
| `nonRingTarget.goal` | 70 | map thường muốn ~70 |
| `goalDistance` | 310 | goal của far-ring |
| `blockedNativeSteering` | **104** | ta chặn steering của game 104 lần |
| `castBlock` / `blockedBy` | `null` / `{}` | **không** cờ nào giải thích việc đứng im |
| `castAttempts` | +1 trong 10 s | gần như không đánh |

**Nguyên nhân**: `08:3699` chặn `moveTo` của native khi `canFight() && eligible(target)`, nhưng **không** giới hạn ở `FAR_RING_SCOPES` — nó chỉ loại `TRU_TIEN`. Comment ngay trên đó viết "Chỉ giữ vị trí bắn ở 3 map far-ring. Các map khác cho native áp sát mục tiêu, không chặn steering". Code rộng hơn tài liệu của chính nó, và trên map thường `ST.positioning === false`, `ST.moveGoal === null` ⇒ **không ai sở hữu lane movement** trong khi steering của game bị chặn ⇒ actor đứng yên.

**Sửa**: thêm `ownMovement = ST.positioning===true || ST.moveGoal!=null`. Chỉ chặn steering khi **chính ta** đang di chuyển; nếu không, thả cho native di chuyển thay vì đóng băng. Đếm riêng bằng `status().steeringReleased` — cổng im lặng không có counter thì trông y hệt một guard chết.

**Vì sao không bỏ chặn hoàn toàn**: trên far-ring, native kéo actor vào sát boss, đúng thứ `goal 310` tồn tại để tránh; và `stop` hook (`08:3719`) đã dùng `ST.positioning` làm điều kiện, nên giữ nguyên tinh thần đó.

**Chưa verify live**: kỳ vọng `blockedNativeSteering` ngừng tăng, `steeringReleased` tăng, `currentDistance` tiến về goal và `castAttempts` tăng. Phải đo sau reload.

### #114 — `ownMovement` phải là bằng chứng di chuyển, không phải cờ chế độ (build `b4e7b3b7fad6`)

Đo ngay sau #113 (`8433121f1a57`, cửa sổ 15 s):

| | acc ...946 | acc ...941 |
|---|---|---|
| `blockedNativeSteering` | +72 | **+428** |
| `steeringReleased` | **+49** | 0 |
| `currentDistance` | 305,7 / goal 309 | 314,35 / goal 309 |
| `farRecoveries` | +6 | +8 |
| `castAttempts` | +4 | **0** |

acc ...946 chứng minh bản vá #113 chạy đúng ở **cả hai nhánh** (chặn khi ta sở hữu, thả khi không). acc ...941 lộ deadlock còn lại: `ST.positioning === true` suốt nên `ownMovement` luôn đúng ⇒ native bị chặn 428 lần, nhưng waypoint của ta **không** đóng được 5 đơn vị cuối (314 vs 309) ⇒ `castBlock='positioning'` được set lại ngay sau mỗi lần watchdog xoá ⇒ 0 cast, `farRecoveries` tăng đều.

**Sửa**: `ownMovement = ST.moveGoal != null || (ST.positioning===true && Date.now()-ST.lastMove < 2500)`. Tức chỉ nhận sở hữu lane khi **có waypoint đang sống** hoặc **vừa thực sự ra lệnh di chuyển**. `ST.positioning` một mình là cờ chế độ — đúng lớp lỗi đã gặp với `animWait`: một cờ "đang làm gì đó" không được dùng làm bằng chứng "đã làm được".

**Chưa verify live**: kỳ vọng `steeringReleased` bắt đầu tăng trên acc ...941 và `castAttempts` thoát 0.

### #115 — `delete` lên biểu thức gọi hàm: 2 global không bao giờ được gỡ (build `f40c35c9c5bc`)

Rà soát read-only toàn bộ 127 module + artifact đã ship, tìm lỗi có thể **chứng minh** (không cần game). Kết quả sạch ở các lớp sau: alias `__getKVPV<N>` (0 dangling, 261 getter đều có export), 139 site `setInterval` (không module nào thiếu `clearInterval`; mọi module arm timer lúc load đều có `stop` + prologue `old?.stop?.()` hoặc đi qua `install()`), 8 site `.sort()` (đều sort string), 0 key trùng trong object literal của bundle, 0 ghi thuộc tính vào object đã `Object.freeze`, các global bị nhiều module ghi (`KVPV_ADVENTURE`, `KVPV_HITRUN1`, `KVPV_TD925`, `KVPV_MATHAN_SUMMON`) đều là shim có guard.

Lỗi thật nằm ở `esm/modules/04-engine.mjs`, hai chỗ, cùng một nguyên nhân:

| Dòng (trước sửa) | Ý định | Thực tế runtime |
|---|---|---|
| `stopAll()` — `if(__getKVPV2()===api)delete __getKVPV2();` | gỡ `window.KVPV_ASYNC_V35` | `delete` lên **giá trị trả về của lời gọi** ⇒ no-op; global ở lại |
| `BOSS_POSITION.stop()` — `if (__getKVPV14()===api) delete __getKVPV14();` | gỡ `window.KVPV_BOSS_POSITION` | no-op; `stop()` vẫn log "game range logic restored" trong khi global còn sống và `06-range` còn handle |

Bằng chứng trên artifact cũ (`b4e7b3b7fad6`): đúng 2 lời gọi `delete <call>` trong `KVPV_V1_FULL.js` (offset 2521424 và 2561629). Sau khi sửa thành `delete W.KVPV_ASYNC_V35` / `delete W.KVPV_BOSS_POSITION` và build lại: **0**. Đây là dạng lỗi do transform ESM→bundle: `delete W.KVPV_X` bị viết lại thành `delete __getKVPVN()`, và cú pháp đó hợp lệ nên build vẫn xanh.

**Hệ quả**: sau `stop()`, global vẫn trả `status()`, nên mọi consumer gate bằng `typeof window.KVPV_X?.status === 'function'` coi module đã dừng là "đã cài" — đúng lớp lỗi đã gặp với các shim `if(typeof ... !== 'function')`.

**Không sửa (cần user duyệt, là policy gate):** `05-event-manager` đặt `noAckLockMs = 90 phút` **trước** khi gửi, dài hơn cửa `diet_tho_hao` 30 phút ⇒ mất ACK là mất cả cửa. Đây là gate an toàn phần thưởng (chống gửi lại mù), không đổi khi chưa có đồng ý. Ghi nhận thêm: `02-scene.yieldStageForCombat()` là dead code (2 local không dùng, luôn `return false`, call site bỏ qua kết quả) — không phải lỗi hành vi.

### #116 — hot-reload giữ instance cũ vĩnh viễn vì `running` mượn từ job khác (build `4ab4cd502b17`)

`19-account-features.mjs` cài 8 module qua một helper:

```js
function install(name,fn){const old=W[name];
  if(old){const s=old.status?.(false); if(s?.running||s?.pending||s?.blocked){results.push({name,state:'preserved'});return;} ...}
  fn();}
```

Ý định: reload thì dọn instance cũ rồi cài bản mới, trừ khi instance cũ **đang có việc dở**. Nhưng `KVPV_FAST927.status()` công bố:

```js
const out={version:VERSION,actor:actor(),running:!!q.running,job:q.job||'rảnh', ...}
//                                     ^^^^^^^^^^^^^ q = dailyCore.quickState()
```

`running` ở đây là **cờ của job Auto Daily**, không phải việc của module. Auto Daily chạy gần như toàn bộ thời gian chơi ⇒ lần hot-reload nào cũng rơi vào `'preserved'` ⇒ `fn()` không chạy ⇒ closure mới (code mới, `start()` mới, timer mới) không bao giờ được cài, `window.KVPV_FAST927` vẫn trỏ vào closure cũ. Triệu chứng người dùng thấy: **sửa code xong reload mà hành vi không đổi cho tới khi F5**.

Đối chiếu: chỉ `19:672` mượn cờ này làm `running` cấp cao nhất. `04:29032` gọi đúng tên `mainAutoRunning`, `19:1029/1448` lồng dưới `daily:`. Bảy module còn lại (`ASYNC928`, `QUEST929`, `RUNES930`, `RUNE_INLAY931`, `STAR_REWARD932`, `BEAUTY933`, `ESCORT934`) công bố `running` từ `STATE.running`/`S.running` của chính chúng — giữ nguyên hành vi.

**Sửa**: `NO_PRESERVE_ON_RUNNING = Object.freeze({KVPV_FAST927:true})`; module này chỉ được preserve khi có `pending`/`blocked` thật. An toàn vì `monitor()` của nó **không gọi RPC nào** (comment trong code nói rõ) nên không có việc dở để mất; `stopMonitor()` chỉ clear timer nên dọn dẹp không rò rỉ.

**Lớp lỗi**: "đang chạy" chỉ là bằng chứng in-flight khi cờ đó thuộc về chính module — cùng họ với `animWait` và `ST.positioning`.

**Quét thêm trong lượt này, đều sạch**: `Number(x) === '123'` (0 hit), `switch` fallthrough (0), key trùng trong object literal của bundle (0), thuộc tính `KVPV_*` được đọc mà không đăng ký (0).

### #117 — ưu tiên sự kiện bị vô hiệu hoá bởi chính ngoại lệ "đang đánh boss vòng xa" (build `b472f66906f8`)

`02-scene.conflict(who,tag)` là cổng duy nhất mà `62-event-priority.yieldStage()` dựa vào để giành stage. Trong đó có một ngoại lệ dành cho combat đang đánh boss vòng xa:

```js
const farBossNow = farScopeNow?.inside===true && (kind==='THIEN_QUAN'||kind==='LINH_LUNG'||kind==='PHU_VAN');
if(hold && !(eight && hold.key==='tranh_ba_dinh_cao') && !(who==='combat' && farBossNow)) return 'upcoming event '+hold.key;
```

Comment ngay trên nó nói rõ ý định: *"Event priority still yields at opening time"* — tức là chỉ **nhường trong 5 phút dẫn trước**, còn khi cửa sổ đã mở thì sự kiện phải lấy stage. Nhưng điều kiện viết ra lại **không hề đọc `hold.phase`**, nên ngoại lệ đúng cho **mọi** pha, kể cả `'opening'`.

**Hệ quả (đúng triệu chứng người dùng báo "cần ưu tiên các sự kiện")**: đang farm Thiên Quan / Linh Lung / Phù Vân thì `conflict('combat')` luôn trả `null` ⇒ `62.tick()` thấy stage trống ⇒ `yieldStage()` không bao giờ chạy ⇒ `enterOpening()` không bao giờ chạy ⇒ sự kiện hẹn giờ **không bao giờ được vào**, dù reservation vẫn còn nguyên và `hold()` vẫn trả đúng `event`.

**Sửa**: tách pha ra một biến và chỉ miễn trừ khi còn đang dẫn trước.

```js
const holdUpcoming = hold?.phase !== 'opening';
if (hold && !(eight && hold.key==='tranh_ba_dinh_cao') && !(who==='combat' && farBossNow && holdUpcoming)) return 'upcoming event '+hold.key+' ('+hold.time+')';
```

Giữ nguyên hai thứ: (1) `tranh_ba_dinh_cao` vẫn được miễn trừ vô điều kiện — đó là sự kiện PvP không cần nhường stage; (2) boss vẫn được giữ stage trong 5 phút dẫn trước để kịp đóng đòn, không bị cắt giữa combo.

**Bằng chứng trên artifact**: `grep -c holdUpcoming KVPV_V1_FULL.js` → 2 (khai báo + sử dụng), dòng 2141–2142 của bundle.

**Nhãn reason nay theo đúng pha**: chuỗi cũ luôn là `'upcoming event ...'` kể cả khi cửa đã mở, nên `status()`/`history` không bao giờ cho biết nhánh nào đã chạy — đúng lớp "status nói dối". Nay `(holdUpcoming?'upcoming':'opening')+' event '+key`. Không đổi hành vi (không ai parse chuỗi này), nhưng biến việc kiểm chứng thành khả thi **không cần mở game**: khi cửa mở mà reason còn `upcoming event` thì ngoại lệ vẫn đang ăn; thấy `opening event` là nhánh mới đã chạy.

**Kiểm tra cổng thứ hai (bài học "một policy có nhiều cổng")**: `62.yieldStage()` có cổng riêng `deferInBossScope()` với `BOSS_DEFER_KINDS = [LINH_LUNG, PHU_VAN, TRU_TIEN, EXPEDITION]` — **không** có `THIEN_QUAN` (cố ý, ghi trong comment), nên Thiên Quan vẫn đi qua `yieldStage` bình thường. `hold()` cũng tự trả `null` khi `phase==='upcoming' && farBossInside()` (dòng 287–292), nên tầng `tick()` không yield trong 5 phút dẫn trước — hai tầng nay khớp nhau thay vì chồng lệch. `04-engine:7121` và `25-rune-boss:89` đều chỉ thoát ải khi `phase==='opening'` — đúng.

**Đã cân nhắc và revert**: định thêm `&& h.phase!=='opening'` vào `62.canStageNow(owner)` cho đồng bộ, nhưng `grep` cho thấy cả 6 call site đều truyền `'stage:*'` (`stage:frontline`, `stage:honghoang_return`, `stage:cobao_farming`, `stage:auto_pve`, `stage:peak_completion`, `stage:desktop`), không có `'far:*'` ⇒ nhánh đó là dead branch. Revert để diff không phình.

**Giới hạn của bằng chứng**: đây là source review + build gate, **không** phải đo live (không mở game theo yêu cầu). Muốn xác nhận hành vi cần đọc `62.status().lastYield` / `S.pausedAuto` đúng lúc cửa sổ mở.

### #118 — 11 cổng "nhường sự kiện" chưa bao giờ chạy vì so `hold()` với `true` (build `5afa58bb85a1`)

`62-event-priority.hold()` chỉ trả **`null` hoặc một object** `{key,name,phase,time,end,priority,mode,requiresManualEntry}` (dựng tại `62:299-304`; mọi nhánh `return` khác đều `null`). Nó **không bao giờ** trả `true`.

Nhưng 11 nơi trong 8 module viết:

```js
if(W.KVPV_EVENT_PRIORITY?.hold?.()===true)return ...   // luôn false  -> cổng chết
... && W.KVPV_EVENT_PRIORITY?.hold?.()!==true && ...    // luôn true   -> cổng chết
```

**Bằng chứng đây là sơ suất, không phải cố ý:** chính repo này đã sửa đúng lỗi này một lần — commit `ced1c4ab` ("fix: keep boss maps fighting during auto event holds") đổi `00-skill-pacing.mjs` từ `hold?.()===true` thành `hold?.()`. Một chỗ được sửa, mười một chỗ còn lại bị bỏ sót.

**11 cổng đã sửa** (`=== true` → truthiness, `!== true` → `!hold()`):

| file:line | hàm / ngữ cảnh | hậu quả trước khi sửa |
|---|---|---|
| `02-scene:282` | `requestSceneExit()` | vẫn cho thoát cảnh giữa lúc sự kiện đang giữ stage |
| `08-range-evidence:3161` | hotkey cast (1-5/Q) | vẫn cast trong lúc sự kiện mở |
| `08-range-evidence:3201` | `manualMoveStep()` | vẫn WASD trong lúc sự kiện mở |
| `08-range-evidence:4787` | `stallWatchdog()` | vẫn ép 1 cast khi sự kiện đang giữ stage |
| `08-range-evidence:5938` | far-ring probe | vẫn probe boss core trong lúc sự kiện mở |
| `09-modes:858` | frozen-stage exit | vẫn thoát ải trong lúc sự kiện đang cần stage |
| `09-tq-ma-than:57` | Ma Thần tick | vẫn chạy trong lúc sự kiện mở |
| `38-reborn-executors:304` | `arenaYield()` | arena không nhường sự kiện |
| `73-frame-click:43` | `gated()` | vẫn click frame trong lúc sự kiện mở (có thể click xuyên UI sự kiện) |
| `79-mathan-rage:96` | summon Ma Thần | vẫn summon trong lúc sự kiện mở |
| `01-red-dot:2579` | `blessingContext()` | vẫn nhận điểm danh/thưởng ngày trong lúc sự kiện mở |

Đây chính là lý do "sự kiện không được ưu tiên" ở tầng thấp: sửa cổng `conflict()` (#117) chỉ mở đường cho `yieldStage()` chạy, nhưng 11 module khác vẫn tiếp tục giành stage/tài nguyên vì cổng của chúng chết.

**Kiểm cả lớp lỗi**: quét mọi `xxx?.() === true` trong `esm/modules` và đọc định nghĩa của từng callee — `chainGate`, `tuVuotIdle`, `hasReadyClaims`, `orbitActive`, `standStill`, `busy`, `priority`, `transformed`, `inside`… đều trả boolean thật. Chỉ họ `hold()` trả object. Sau khi sửa: `grep -c "hold?.() === true\|hold?.() !== true" KVPV_V1_FULL.js` → **0**.

**Rủi ro đã cân nhắc**: 11 cổng bật cùng lúc là thay đổi hành vi thật. Chúng chỉ bật khi `hold()` khác `null`, mà `hold()` đã tự trả `null` khi `phase==='upcoming'` và đang trong boss vòng xa (dòng 287-292) hoặc trong `BOSS_DEFER_KINDS` (dòng 293-297) ⇒ lúc farm bình thường không đổi gì. Với sự kiện **thủ công** (`tranh_ba_tu_phuong`, `chien_doi`) không có đường vào đã kiểm, việc các module đứng xuống **chính là** điều kiện để người chơi tự vào — đúng thiết kế "hold chỉ là nhắc". Tắt khẩn cấp: `KVPV_EVENT_PRIORITY.stop()` làm `hold()` trả `null` ⇒ cả 11 cổng trở lại như cũ ngay, không cần revert code.

**Vẫn chưa sửa (cần user duyệt, là policy)**: khi `hold()` đang giữ stage mà actor ở trong map không phải map ải và không phải Thiên Quan (Linh Lung / Phù Văn), `yieldStage()` không xin thoát ( `inside===false`, `tqInside===false`) nên `enterOpening()` đứng ở `waiting_stage_exit_before_entry` tới hết cửa. Comment `62:152-155` nói rõ đây là quyết định cố ý ("boss maps with no verified event exit must keep farming"). Đổi nó là đổi policy — chưa làm.

### #119 — handler red-dot bị tắt vĩnh viễn: cờ 1 writer + 0 clearer (build `04c8034828ae`)

`01-red-dot-module` có chính sách lỗi tốt: 3 lần throw → quarantine 30 s → sau 3 lần quarantine → `state.disabled = true`. Nhưng `disabled` là **vĩnh viễn trong phiên**: quét toàn repo, `state.disabled` chỉ có **một chỗ ghi `true`** (`01:5501`) và **không có chỗ nào ghi `false`**, không `delete`, không reset. `markSuccess()` chỉ zero `failures`, không đụng `recoveries`/`disabled`.

**Hệ quả**: một throw thoáng qua (đọc `null` đúng lúc chuyển cảnh, race khi hot-reload) đủ để giết **vĩnh viễn** một tính năng red-dot — thưởng ngày, điểm danh, một mục leo tháp — và người dùng phải F5. Đúng lớp bẫy đã trả giá: *"Cờ 1 writer + 0 clearer = latch chết"* (tiền lệ `__KVPV_UNIVERSAL_HALTED`).

**Sửa**: thêm `handlerDisableRetryMs = 300000` và một nhánh re-arm có biên trong `dispatchRegisteredHandler`:

```js
if (state.disabled && now - Number(state.disabledAt || 0) >= handlerDisableRetryMs) {
  state.disabled = false; state.disabledAt = 0; state.recoveries = 0;
  state.failures = 0; state.quarantinedUntil = 0;
  state.lastAction = 'handler_rearmed_after_disable';
  recordHealthEvent('handler_rearmed', {...});
}
```

Không phải "tha bổng": re-arm **reset** ngân sách lỗi chứ không bỏ qua nó, nên handler hỏng thật vẫn phải burn lại đủ 3 failure → 30 s → 3 quarantine rồi mới bị tắt lần nữa ⇒ tối đa một lần thử mỗi 5 phút, không spin. `disabledAt` được set khi tắt và phơi ra `health()` (`disabledAt`, `rearmInMs`) để chứng minh watchdog chạy — theo đúng luật "cổng im lặng phải có counter".

**Quét cùng lớp, không sửa vì là gate tài nguyên cố ý**:
- `04:31783` `sm.halted` (luyện khí) — chỉ mở bằng `resetAfterReview()`, comment ghi *"inspect server/bag state before resuming"*; `04:31949` còn **throw** nếu bật lại khi đang halted. Mất ACK = có thể đã tiêu vật liệu, gửi lại có thể tiêu lần hai.
- `04:32098` `ma.halted` (triệu hồi) — "Yêu cầu chưa xác minh; tự động tạm dừng để tránh gửi trùng", mở bằng `resetAfterReview()` (`04:32130`).
- `05-event-manager:1277` `S.disabled` — **có** clearer ở `start()` (`05:1267`), không phải lỗi.

Hai cái đầu là human-in-the-loop **có lý do tài nguyên**; tự động hoá chúng cần user quyết, không tự sửa.

### #120 — ACK lock 90 phút dài hơn chính cửa sự kiện (build `34df491b9962`)

`05-event-manager` đặt khoá **trước** khi gửi:

```js
S.locks[k]={signature:fresh.signature,at:now(),day:vnDay(),blockUntil:now()+C.noAckLockMs};  // 05:1142
```

`noAckLockMs` cũ = `90*60*1000`. Nhưng khoá này **chỉ** chi phối `k==='info'` (diệt thổ hào): với `rank|kill|lucky`, `claimProbe()` chặn theo **cả ngày** bằng `lock.day` (`05:1033`) và không đọc `blockUntil`. Cửa `diet_tho_hao` chỉ 30 phút ⇒ **một ACK thất lạc là mất trọn cửa**, vì `t<lock.blockUntil` giữ `ready:false` suốt 90 phút.

**Sửa theo quyết định của user (2026-12-10): 5 phút.**

**Chi tiết trung thực về hiệu quả**: nhịp thử lại thực tế **không** phải 5 phút mà là **20 phút**, vì `info` chỉ `ready` khi `now()-S.lastRefreshAt>=C.refreshIntervalMs` (`05:1016`, mặc định 20 phút). Trước khi sửa: ready ở phút 20 nhưng khoá tới phút 90 ⇒ không bao giờ gửi lại trong cửa. Sau khi sửa: ready ở phút 20 và khoá đã hết ⇒ gửi lại được, còn 10 phút trong cửa 30 phút. Muốn thử lại nhanh hơn nữa thì phải giảm `refreshIntervalMs` — đó là tần suất hỏi server, một đánh đổi khác, chưa làm.

**Rủi ro user đã chấp nhận**: nếu server ACK chậm hơn 5 phút thì có thể có lần gửi thứ hai. Chốt chặn còn lại trước khi gửi vẫn giữ: `throw Error('Changed server state or not idle')` (`05:1119`) — lệnh chỉ được gửi khi state server còn đúng như lúc quyết định.

### #121 — disconnect: tự throttle cast đã bị gỡ, cap về lại 14/s (build `6a36f3f1127a`)

Cơ chế đã được ghi sẵn trong source từ trước (`08:818-824`): server **cắt socket** khi client bị giữ ở trạng thái cooldown — chính game throw `冷却状态中已持续10秒 : mapid=1009, isCooldown=true`. Đo trên máy: một tick 80 ms dispatch cả batch + vòng ask 1 ms đạt **30..51 cast thật/s**, xa hơn mọi thứ native cooldown có thể sinh ra, và lúc vào ải tổ đội (Tinh Thần) là lúc client chịu kém nhất.

Lịch sử quyết định, giữ nguyên trong comment để không ai sửa lại mà không biết:
- 2026-12-09: nâng lên 100/s.
- 2026-12-10: nâng tiếp lên `1e29` ("bắt chấp") **sau khi đã được cho xem ngưỡng disconnect** ⇒ tự throttle mất hiệu lực, disconnect thành rủi ro được chấp nhận.
- 2026-12-10 (sau đó): user báo disconnect và yêu cầu sửa ⇒ **cap về 14/s**, đúng giá trị revert đã ghi trong comment cũ.

**Sửa**:
```js
const CAST_RATE_LIMIT=14,CAST_RATE_CEIL=1e29,CAST_RATE_TOWER=CAST_RATE_LIMIT,CAST_RATE_OTHER=CAST_RATE_LIMIT;
```
`CAST_RATE_CEIL` là hằng **mới** và có lý do: `castRateCap()` clamp override bằng `n<=CAST_RATE_CEIL`, nên `window.KVPV_MAX_CASTS_PER_SEC` vẫn nhận `1..1e29` như hợp đồng cũ. Nếu clamp bằng `CAST_RATE_LIMIT` thì override 100 sẽ **bị từ chối im lặng** — đúng lớp lỗi "reject mà vẫn báo như đã nhận". Hạ mặc định không được lấy đi đường thoát runtime.

**Bằng chứng trên artifact**: `CAST_RATE_LIMIT = 14`, `CAST_RATE_CEIL = 1e29` trong `KVPV_V1_FULL.js`. Quan sát được không cần F5: `status().castRateCap = {cap, tower, other, skips, inWindow, override}` — `cap` là giá trị thật đang áp, `override` là giá trị người dùng yêu cầu.

**Rủi ro còn lại, chưa sửa (khác ngưỡng, cần user quyết)**:
1. Lane companion (`50:115`) vẫn để `maxPerSec:120, petMaxPerSec:120, fuwaMaxPerSec:120` — gấp ~8,5× cap nhân vật. Comment tại `50:106-108` nói rõ chính việc vượt budget này từng gây disconnect; 120 là giá trị "conservative" đặt **sau** sự cố đó nên chưa đụng. Nếu disconnect còn xảy ra ở cảnh pet/fuwa thì đây là núm tiếp theo.
2. `21-quick-use:117` và `22-confirm-popups:138` tự `stop()` khi `!owned()` (actor đổi sau relogin) và **không có gì restart trong cùng phiên** — chỉ hồi sinh nhờ lần hot-reload sau. Nếu gặp "disconnect mà không tự vào lại", đây là chỗ cần vá, không phải ngưỡng cast.

### #122 — lane companion 120/s: ngân sách thứ hai cùng đẩy một actor (build `141fb9b82716`)

`50-companion-combat` giữ một cửa sổ gửi **riêng**, tách khỏi ngân sách cast nhân vật: `maxPerSec:120` (mặc định `rate` tại `50:126` và **cả ba preset** `SKILL_PACKAGE`/`CLONE_SAFE`/`FAR_FAST`). Cộng với cap nhân vật 14/s vừa đặt lại (#121), server có thể thấy **14 + 120 = 134 lệnh/s từ cùng một actor** — gấp ~4,5× ngưỡng đã đo là gây chết socket (`08:822`: 30..51 cast/s).

Điểm quan trọng: `rate.backoffMs` **không cứu được lớp lỗi này**. Nó chỉ tăng khi có `result===false` (`50:681`), tức server **từ chối tường minh**. Cơ chế disconnect là socket **chết im lặng** vì `isCooldown=true` kéo dài — không có phản hồi nào để backoff bám vào. Vì vậy **trần** mới là thứ bảo vệ thật.

**Sửa**: `maxPerSec` 120 → **14** ở cả 4 chỗ (mặc định `rate` + 3 preset), để preset `apply()` không âm thầm hoàn nguyên bản vá — đây đúng bẫy "một policy nhiều cổng". Giữ nguyên `petMaxPerSec/fuwaMaxPerSec/rideMaxPerSec/thanThuMaxPerSec = 120`: chúng bị `Math.min(rate.maxPerSec, laneCaps[lane])` (`50:655`) kẹp xuống, nên không lane nào bị chặn riêng dưới ngân sách chung. Giữ nguyên validate `configure({rate:{maxPerSec:1..120}})` (`50:1262`) làm đường thoát runtime.

**Bằng chứng trên artifact**: `grep -o "maxPerSec: 14" KVPV_V1_FULL.js` → **4**; `"maxPerSec: 120"` → **0**. Quan sát không cần F5: `status().castRate = {...rate, lanes, laneCounts}` đã có sẵn.

**Đã điều tra và KHÔNG sửa** (báo cáo trước xếp nhầm vào "rủi ro cần vá"): `21-quick-use:117` / `22-confirm-popups:138` tự `stop()` khi `!owned()` là **hành vi đúng**, không phải lỗi. `__KVPV_OWN_ACTOR_ID` **không có writer nào trong `esm/modules`** — nó do extension đặt và giữ. Khi actor lệch, extension trả `account_changed_open_new_tab` (`edge-addon/core.js:17`) rồi **reload trang có biên** qua `reloadForActor()` (cooldown 60 s theo session+actor+reason, `core.js:124-126`, `core.js:155`). Reload chạy lại `initialize()` nên 21/22 được cài lại với actor mới. Tự "adopt" actor lạ trong phiên sẽ phá luật **một cửa sổ = một sender** và phá chính hợp đồng `account_changed_open_new_tab`. Không có gì để vá ở đây.

### #123 — đổi nhịp xoay sang 5 đòn thường + 1 tuyệt học, và off-by-one của cổng weave (build `86888a9d8b7a`)

**Yêu cầu:** `gói skill chuyển sang 5 đòn thường + 1 skill tuyệt học` — đọc là tỉ lệ xoay (`tuyetHoc.weave` → `comboPolicy.cadence`), đúng từ vựng của chính dòng `status()` "xoay: 1 TH mỗi N skill thường".

**Phát hiện khi đo trước khi sửa:** cả hai cổng weave viết `basicStreak+1>=cadence` (`08:2924` sweep người chơi, `08:4381` đường tháp) và cả hai reset streak bằng `next>=cadence` (`08:3078`, `08:4461`). Cặp này tự nhất quán nhưng cho ra **cadence-1** đòn thường rồi mới tới ult, không phải cadence. Ba comment độc lập trong repo lại khẳng định cadence = số đòn thường mỗi ult (`50:192` "weave = normal casts per Tuyet Hoc slot", `08:4352` "TH now takes one slot in thWeave basics", message commit `57986fae` "one ult per thWeave normal casts"), và literal 3 cũ cũng chỉ cho 2 basic — tức lệch một đơn vị đã có từ lúc cổng này ra đời.

**Sửa:** `tuyetHoc.weave` 1 → **6** để ra đúng 5+1. Không đổi cổng: `cadence` là knob runtime công khai (`configure({cadence:1..60})`, `08:2263`) và đổi nghĩa của nó sẽ âm thầm re-tune mọi script đang dùng; đổi số thì chỉ đổi giá trị mặc định.

**Sửa kèm (báo cáo sai số):** dòng `status()` in `Math.max(0,weave-1)` thay vì `weave`. Bản cũ in "1 TH mỗi 1 skill thường" ở weave 1 trong khi thực tế ult lấy mọi slot — tức dòng chẩn đoán đã nói sai một đơn vị kể từ khi có weave.

**Bằng chứng trên artifact:** `truTienBasicOnly: true, weave: 6` (`KVPV_V1_FULL.js:38631`); dòng chẩn đoán `Math.max(0, (Number(P.tuyetHoc.weave) || 1) - 1)` (`:39606`); cổng `basicStreak + 1 >= cadence` vẫn nguyên (`:2924`).

**Sai lệch còn lại, không sửa:** `thWorthSlot` (`08:2909`) vẫn cho ult chen trước cadence khi nó đo được >=1,5× đòn thường đầu bảng mỗi cast. Đó là trọng tài damage có sẵn, đếm ở `status().thValuePromotions`; tắt nó là bỏ một cơ chế tối ưu damage nên chưa tự làm. Với head 8005 (42,36B/cast) ult gần như không vượt 1,5× nên mẫu 5+1 sẽ giữ; với head 8001 (7,51B) ult vượt thường xuyên nên sẽ thấy nhiều ult hơn 1/6.
