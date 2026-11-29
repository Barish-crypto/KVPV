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
| LOC riêng `modules/*.mjs` | 98.280 |
| Module lớn nhất | `04-engine.mjs` — 46.498 LOC |
| Bundle `KVPV_V1_FULL.js` | 3.754.435 bytes |
| Bundle `KVPV_V1_ESM.js` | 3.754.450 bytes |
| Android userscript | 3.760.714 bytes |
| Build ID hiện tại | `54416ae14aaa` |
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
| Probe scope lặp trong hot path | `esm/modules/09-combat-engine.mjs:123,252,273,285,291,299,332,356` | `KVPV_FAR_SCOPE.status()` ~8 lần/tick; `ring()` tự probe lại | Chụp 1 snapshot `scope/kind` sau `:244`, tái dùng cho pre-claim reads | Phải giữ nguyên validation ngay trước cast (`:316-332`) |
| Validator dashboard nhân đôi | `esm/modules/72-desktop-control.mjs:120-127` vs `:136-158` | `valid()` và `invalidReason()` cùng 18 field, cùng range | Một field validator trả reason; `valid() = !invalidReason(p)` | Giữ nguyên token/order reason cho error `:201` |
| Guard red-dot lặp ~50 chỗ | `esm/modules/01-red-dot-module.mjs` (vd `:1931,2341,2390,2433,2445,2478,3637,3677,3706,3862,3916,3964,4011,4058,4117,4168,4928,5005,5048,5095,5212,5260,5310`) | Cùng tổ hợp `!owned() || !svipContext() || userUI || beforeTask()` | Dùng 1 predicate chung cho các ca byte-identical | Giữ reason `waiting_safe_context` và side-effect như `restoreBulkBless` |
| Logic unreachable nhưng export vẫn live | `esm/modules/01-parallel-actions.mjs:127,198,215,365,426` | `S.enabled=false`, `start()` no-op → ~300 dòng dispatch/observe không chạy; watchGlobal `:430` vẫn live | **Không xóa**: index fan-out import mọi export | Xóa đổi public API |
| Churn array/Set ở 1ms tick | `09-combat-engine.mjs:302-305,351-359`, `50-companion-combat.mjs:547-560`, `08-range-evidence.mjs:1344` | Cấp phát mới mỗi tick cho `ids`/`confirmedRanged`, preview 4 selector, `role()` 2-3 lần | Tái dùng buffer/module-scope; chỉ preview companion thuộc quyền | Nhạy boundary cooldown; giữ revalidate khi đổi target/scope |

### P3 — Code chết/độ phức tạp thấp hơn

- `esm/modules/72-desktop-control.mjs:72,269`: `stageStopRevision` / `stageStopApi` chỉ ghi, không đọc — xóa an toàn.
- `esm/api.mjs`: 9 getter không được import (`:31 BUFF_INSPECT`, `:81 FREE_TQ_REWARDS`, `:108 MAP_TASK_ROUTER`, `:148 COMBAT_VISUAL`, `:150 ASK_GAP_MS`, `:152 MOVE_ATTACK`, `:158 SELF_INVINCIBILITY`, `:183 TOWER_SKILLS`, `:192 TQ_FOCUS`). `:148/:150` là API console có tài liệu; cân nhắc giữ toàn bộ vì `export *` là public surface.
- 11 `local_*` export chết: `00-far-scope.mjs:65`, `00-skill-pacing.mjs:45`, `04-engine.mjs:3622,6028`, `08-range-evidence.mjs:742,743`, `09-combat-engine.mjs:56`, `09-tq-ma-than.mjs:31`, `75-pvp-luofeng.mjs:71`, `78-tula-pvp.mjs:67,68`. Không nằm trong `manifest.localFunctions`, không có import chéo.
- `live/runtime-bundles.cjs:162-171`: `profileRuntime`, `createProfileResolver`, `modulesForProfile`, `normalizeModuleSet`, `replaceRuntime` không có consumer trong repo; `moduleCatalog()` đọc manifest/schema tới 4 lần mỗi lần compile profile.
- `build.cjs:173`: `consolidatedSources=[]` luôn rỗng nhưng được ghi vào metadata và `MANIFEST.json`.
- `esm/modules/12-basic-outside.mjs:206,212`: `pveBasic` và `basic` cùng giá trị — có thể alias.
- `esm/modules/08-range-evidence.mjs:1353`: `eligible(t, scope = status?.())` không dùng `scope` — bỏ default.
- `README.md:54` mô tả sai `build.cjs` đóng gói `index.mjs` vào FULL.

### P4 — Chuẩn hóa, rủi ro thấp nhưng lợi ích nhỏ

- 119 bản sao byte-identical của `__captureESMFunction`, 26 bản `__captureESMMethod`, ~840 wrapper safe-call, ~80 timer-set/88 timer-clear, ~96 actor/halt check, 5.945 `local_*` export. Đây là output của pipeline sinh source; gom dùng chung đụng ~120 module và generator → **defer**.
- Ba bản FULL trùng nhau là intentional; không gộp.

## 4. Kế hoạch tối ưu (chọn nhóm nhỏ, an toàn trước)

Nhóm 1 — rủi ro rất thấp, thực hiện ngay:
1. Xóa `stageStopRevision`/`stageStopApi` khỏi `72-desktop-control.mjs`.
2. Gộp `valid()` vào `invalidReason()` trong `72-desktop-control.mjs`, giữ nguyên reason tokens.
3. Xóa `consolidatedSources` khỏi `build.cjs` / metadata / MANIFEST.
4. Alias `pveBasic`/`basic` trong `12-basic-outside.mjs`; bỏ `scope` default trong `08-range-evidence.mjs:1353`.
5. Xóa 11 `local_*` export chết đã chứng minh ở P3.
6. Sửa `README.md:54` cho đúng luồng build.

Nhóm 2 — rủi ro trung bình, cần review kỹ:
- Chụp snapshot `FAR_SCOPE` một lần trong `09-combat-engine.mjs` nhưng giữ re-validation trước cast.
- Tái dùng buffer ids/confirmedRanged; tối ưu `role()` trong `08-range-evidence.mjs`.
- Rút guard red-dot lặp thành predicate dùng chung cho ca byte-identical.

Nhóm 3 — không tự ý làm:
- Xóa 9 getter `api.mjs`, gộp module stub, đụng `esm/index.mjs`, đụng `01-parallel-actions.mjs`, gom helper sinh source. Cần phê duyệt riêng vì đổi public API/schema.

## 5. Xác thực

- **Không chạy test** theo chỉ thị hiện hành; `package.json` không còn script `test`.
- Sau mỗi nhóm: `npm run build`, `node build-android.cjs`, kiểm tra `manifest.modules` = số file `.mjs` = số import initialize trong `index.mjs`, kiểm tra import/export bằng grep/source review.
- Không có benchmark CPU/RAM thực tế trong môi trường này; sẽ chỉ báo số liệu đo được (LOC, số module, kích thước bundle, build hash). Các cải thiện CPU/RAM ở mức hot-path được mô tả là **dự kiến**, không phải đo lường.

## 6. Kết luận ngắn

Codebase ổn định về cấu trúc, không có cycle, không còn module orphan sau đợt dọn trước. Độ phức tạp lớn nhất nằm ở `04-engine.mjs` (46k LOC) và lớp catalog `esm/index.mjs` (15k LOC) — cả hai đều là public/runtime-critical, không nên đụng trong đợt tối ưu nhỏ này. Các thay đổi an toàn nhất nằm ở state chết, validator nhân đôi, alias local và metadata build.
