# OPTIMIZATION_REPORT.md — KVPV V1

Báo cáo sau đợt audit và refactor nhóm 1. Không có thay đổi hành vi, API công khai, event contract hay ownership. Không chạy test theo chỉ thị hiện hành của người dùng (suite test đã bị loại bỏ trước đó); xác thực bằng build + rà soát nguồn.

## 1. Chỉ số trước / sau

| Chỉ số | Trước | Sau | Delta |
|---|---:|---:|---:|
| File tracked | 404 | 405* | +1 (báo cáo audit) |
| Module ESM | 127 | 127 | 0 |
| File module `.mjs` | 127 | 127 | 0 |
| LOC nguồn ESM (`api` + `index` + `modules`) | 113.869 | 113.851 | -18 |
| LOC riêng `modules/*.mjs` | 98.280 | 98.262 | -18 |
| `KVPV_V1_FULL.js` | 3.754.435 B | 3.752.578 B | -1.857 B |
| `KVPV_V1_ESM.js` | 3.754.450 B | 3.752.593 B | -1.857 B |
| Android userscript | 3.760.714 B | 3.758.857 B | -1.857 B |
| Build ID | `54416ae14aaa` | `810f87dc6fe4` | đổi do hash nguồn |

*Sau khi commit `CODEBASE_AUDIT.md` và báo cáo này.

## 2. Thay đổi đã thực hiện

1. `esm/modules/72-desktop-control.mjs`
   - `valid(p)` giờ ủy quyền cho `invalidReason(p)` (`unknown` = hợp lệ). Xóa bản mirror 18 field validation; giữ nguyên mọi token reason và thứ tự kiểm tra.
   - Xóa state chết `stageStopRevision` / `stageStopApi` (chỉ ghi, không đọc); vẫn giữ hành vi tắt `stage.auto` khi `stageAuto===false`.
2. `build.cjs`
   - Xóa `consolidatedSources=[]` — luôn rỗng nhưng từng được ghi vào metadata và `MANIFEST.json`.
3. `README.md:54`
   - Sửa mô tả sai: `build.cjs` không bundle `esm/index.mjs` vào FULL; runtime được sinh qua `live/runtime-bundles.cjs`, `index.mjs` là catalog/validate/public ESM surface.
4. 11 `local_*` export chết, đã chứng minh không có trong `esm/index.mjs` fan-out cũng như `manifest.localFunctions`:
   - `00-far-scope.mjs` `local_expedition_10`
   - `00-skill-pacing.mjs` `local_configure_6`
   - `04-engine.mjs` `local_delegateThanThu_3391`, `local_build_reward_items_2780`
   - `08-range-evidence.mjs` `local_farRingBoss_396`, `local_farRingGoal_397`
   - `09-combat-engine.mjs` `local_hongHoang_20`
   - `09-tq-ma-than.mjs` `local_start_6`
   - `75-pvp-luofeng.mjs` `local_hongHoang_29`
   - `78-tula-pvp.mjs` `local_weakestPlayer_26`, `local_chooseWeakPlayer_27`
5. `AGENTS.md` / `.workbuddy-ai/memory/MEMORY.md`
   - Ghi nhận Strict Minimal Code Policy như yêu cầu của người dùng.

Không tạo module, file wrapper, manager, factory, adapter hay abstraction mới. Không đổi dependency: `esbuild` vẫn là dependency ngoài duy nhất.

## 3. Số lượng thay đổi

| Hạng mục | Số |
|---|---:|
| Module bị xóa/gộp | 0 |
| Function/validator trùng được gộp | 1 cặp (`valid` / `invalidReason`) |
| Biến/state chết bị xóa | 3 (`stageStopRevision`, `stageStopApi`, `consolidatedSources`) |
| Export chết bị xóa | 11 |
| Dependency bị loại bỏ | 0 |
| File tài liệu mới theo yêu cầu | 2 (`CODEBASE_AUDIT.md`, `OPTIMIZATION_REPORT.md`) |

## 4. CPU / RAM / đo lường

Không có profiler hoặc benchmark trong repo và môi trường này không chạy game, nên **không có số liệu CPU/RAM thực tế**. Không tuyên bố cải thiện hiệu suất đo được.

Chỉ số đo được: kích thước bundle giảm 1.857 byte/bản; LOC nguồn giảm 18 dòng. Các thay đổi ở `72-desktop-control` chủ yếu giảm trùng logic, không đổi độ phức tạp thuật toán. Không dùng cache/memoization mới, không đổi scheduling, không đổi concurrency.

## 5. Xác thực

- `npm run build` — thành công, `Built V1 810f87dc6fe4: 127 ESM source modules; syntax OK`, extension `d3ded226a564` (3.752.239 B).
- `node build-android.cjs` — thành công, build `810f87dc6fe4`.
- Kiểm tra catalog bằng nguồn: 127 module = 127 file `.mjs` = 127 import initialize trong `esm/index.mjs`, thứ tự khớp `manifest.modules`.
- Kiểm tra import/export: 11 alias bị xóa không xuất hiện trong `esm/index.mjs` hay `manifest.localFunctions`; `__esmLocal8` / `__esmLocal9` vẫn được gán trong `invalidReason`, giữ nguyên export tương ứng.
- Test: **không chạy** — `package.json` không còn script `test` theo yêu cầu trước đó của người dùng. Không có TypeScript/lint config trong repo.

## 6. Rủi ro còn lại / chưa xử lý

| Hạng mục | Lý do chưa làm |
|---|---|
| `09-combat-engine.mjs` probe `FAR_SCOPE.status()` ~8 lần/tick, churn array/Set ở poll 1ms | Cần giữ re-validation ngay trước cast; rủi ro ownership nếu gom sai. Để nhóm 2. |
| Guard red-dot lặp ~50 chỗ | Có side-effect riêng ở vài ca (`restoreBulkBless`); chỉ gom ca byte-identical. |
| `01-parallel-actions.mjs` ~300 dòng unreachable nhưng export vẫn live | Xóa đổi public API/schema; không tự ý làm. |
| `esm/index.mjs` 15k LOC dư ở runtime nhưng là catalog/public ESM surface | Xóa phá `export *` và validation build. |
| 9 getter `api.mjs` không được import | Một số là API console có tài liệu; giữ để tương thích. |
| 119 bản `__captureESMFunction`, ~840 wrapper safe-call, helper timer/actor lặp | Output của pipeline sinh source; gom đụng ~120 module, rủi ro generator drift. |
| `04-engine.mjs` 46.498 LOC | Quá lớn, public/runtime-critical; cần audit riêng, không đụng trong đợt nhỏ. |
| Benchmark CPU/RAM | Không có môi trường đo; ghi rõ chưa đo. |

Không có thay đổi nào được xác nhận gây breaking change trong phạm vi đã làm. Các file untracked cũ trong `.workbuddy-ai/` (screenshot/script/output) không bị đụng vào.

## 7. Vòng kiểm toán độc lập bổ sung

Audit độc lập trên diff `2d6f60d..HEAD` tìm thấy các điểm sau trên chính thay đổi trước đó:

| Phát hiện | Xử lý | Tương thích |
|---|---|---|
| `valid(p)` là pass-through sang `invalidReason`, và ca từ chối gọi `invalidReason` hai lần (`72-desktop-control.mjs:194`) | `receive()` giờ gọi `invalidReason` một lần, dùng `reject` cho cả quyết định và reason. Giữ `valid()` export vì không chứng minh được không có consumer động | Đã kiểm tra: một call site nội bộ, `!` truthiness; token/thứ tự reason giữ nguyên |
| Comment mô tả `invalidReason` là "Mirror of valid()" sau khi đã đảo chiều | Sửa comment thành mô tả validator duy nhất | Comment-only |
| Mảng 19 key profile được tạo lại mỗi lần gọi validator | Hoist thành `const PROFILE_KEYS` trong scope module | Cùng danh sách key, cùng thứ tự; `__esmLocal8` vẫn được gán qua `__captureESMFunction` |
| Sau khi xóa 11 export chết, vẫn còn `let __esmLocalN` + assignment tương ứng (8 file, 11 binding) | Xóa declaration và assignment; giữ nguyên wrapper `__captureESMFunction` để bảo toàn side-effect đặt tên hàm | Các binding không còn trong index fan-out, `manifest.localFunctions` hay internal use; `__captureESMMethod` ở `00-skill-pacing` chỉ trả về method, không side-effect |

Chỉ số sau vòng 2:

| Chỉ số | Trước vòng 2 | Sau vòng 2 |
|---|---:|---:|
| LOC ESM | 113.851 | 113.836 |
| LOC `modules/*.mjs` | 98.262 | 98.247 |
| `KVPV_V1_FULL.js` | 3.752.578 B | 3.752.104 B |
| `KVPV_V1_ESM.js` | 3.752.593 B | 3.752.119 B |
| Android userscript | 3.758.857 B | 3.758.383 B |
| Build ID | `810f87dc6fe4` | `f62ff6ba1194` |

Xác thực vòng 2: `npm run build` thành công (`f62ff6ba1194`, extension `7d4244f3aacc`), `node build-android.cjs` thành công, 0 binding chết còn lại. Không có module/wrapper/dependency/cache mới. Test vẫn không chạy theo chỉ thị hiện hành.

## 8. Performance engineering audit

Phạm vi: CPU, RAM, event loop, allocation, scheduling, cache lifecycle. Không có profiler trong game ở môi trường này; các số liệu dưới là **benchmark proxy trong Node** với source thật được trích ra, không phải đo FPS/CPU in-game. Không tuyên bố cải thiện tổng thể khi chưa đo được.

### 8.1 Điểm nghẽn thực tế đã xử lý

| Vấn đề | Bằng chứng / đo | Xử lý | Kết quả đo |
|---|---|---|---|
| `09-combat-engine.mjs` gọi `FAR_SCOPE.status()` ~12 lần/tick ở poll 1 ms; `tower()` fallback tới 500 `getCfgByLv` | Benchmark trích hàm `tower()` thật: 501 config lookup/status; 12 status/tick = 0,06137 ms/tick | Chụp 1 `scope` snapshot đầu `tick()`, truyền vào `far(scope)`/`ring(target,scope)` cho các đọc trước claim; giữ nguyên re-validation cuối trước cast (`:315`, `:328`, `:330`, `:354`) | 5 status/tick = 0,0254 ms/tick; **−58,6% chi phí riêng của thành phần scope-status**. Không suy ra −58,6% CPU tổng |
| `08-range-evidence.mjs` `ST.proofs/evidence/stats` keyed theo `occ` không bao giờ xóa | Mô phỏng 1.000 spawn × 8 skill × 100 observation: 8.000 entry, ~48,5 MB retained | Thêm `boundMap(map,64)` ngay trong module, giới hạn 64 key/map (reader chỉ đọc `occ` hiện tại) | 64 entry/map, ~5,7 MB retained trong cùng mô phỏng |
| `20-daily-trial.mjs:303` `setTimeout(0)` không lưu id, `stop()` không hủy | Đọc source: fire-and-forget callback | Lưu `S.copyTimer`, hủy trong `stop()`, null khi fire | Cleanup đầy đủ; không đổi thứ tự xử lý |

### 8.2 bottleneck chỉ "trông có vẻ chậm" — không đổi

- `01-red-dot-module.mjs`: nhiều `getRole`/`filter`/`Set` nhưng quét ở `redScanMs=10000` (0,1 Hz); không đáng đổi.
- `82-move-visual99.mjs` / `83-movement-observer.mjs`: timer 1000 ms; wrapper tween rẻ.
- `00-boss-session.mjs` / `00-combat-metrics.mjs`: deep clone trong `status()`, nhưng bounded và tần suất thấp; không sửa.
- Promise: một `Promise.allSettled` duy nhất trong `stopAll()`, có abort trước; các `await` trong loop được guard bởi `valid()`/generation; không có fan-out vô hạn.
- Không tìm thấy async boundary giữa native `selectSkill()` và `combat()` trong PvE/PvP.
- Caches hiện có (`varietyMemo`, `speedClips`, `redDotWaitQueue`, `tuLaClaims`, observer caps) đều có bound/expiry/clear; an toàn.

### 8.3 Chưa xử lý

- `09-range-keeper310.mjs` hook `moveTo` đọc lại scope/status nhiều lần; muốn sửa cần đổi signature `eligible()`/`expeditionFinalBoss()` trong `00-far-scope.mjs`. Rủi ro latch/target ordering, không tự ý đổi.
- Không có số liệu CPU/RAM in-game; benchmark proxy chỉ chứng minh chi phí tương đối của từng thành phần.

### 8.4 Chỉ số build sau audit hiệu năng

| Chỉ số | Trước | Sau |
|---|---:|---:|
| ESM LOC | 113.836 | 113.837 |
| `KVPV_V1_FULL.js` | 3.752.104 B | 3.752.456 B |
| Build ID | `f62ff6ba1194` | `157f6d2d47e9` |

Bundle tăng nhẹ 352 byte do thêm parameter/helper; độ phức tạp runtime giảm, nhưng **không tuyên bố tăng hiệu năng tổng thể** khi chưa đo trong game. Catalog vẫn 127/127/127; build Android thành công.

## 9. QA / regression audit và bản sửa cuối

### 9.1 Phát hiện có thật

VM smoke của `KVPV_V1_FULL.js` ban đầu cho:

```json
{
  "thrown": "Built-in full profile rejected",
  "status": {
    "reason": "invalid_desktop_profile",
    "rejectedProfile": "unknown_key:actor|revision|modules",
    "profileSource": "own"
  }
}
```

Đối chiếu `git diff 2d6f60d..HEAD -- esm/modules/72-desktop-control.mjs` xác nhận đây là regression do chính đợt refactor trước đó:

```js
// trước (2d6f60d)
const extra=Object.keys(p).filter(k=>!allowed.includes(k));

// sau refactor (6d96e4a) — SAI, thiếu dấu phủ định
const extra=Object.keys(p).filter(k=>PROFILE_KEYS.includes(k));
```

Hệ quả: thay vì tìm key lạ, validator tìm chính các key hợp lệ và từ chối profile ngay tại `actor|revision|modules`. Mọi profile desktop hợp lệ bị chặn, kể cả profile built-in trong smoke.

### 9.2 Bản sửa tối thiểu

Chỉ khôi phục dấu `!`, giữ nguyên `PROFILE_KEYS`, comment, chữ ký hàm và luồng gọi:

```js
const extra=Object.keys(p).filter(__captureESMFunction((__esmLocal8=(k=>!PROFILE_KEYS.includes(k))),""));
```

Không thêm module, wrapper, cache hay dependency nào.

### 9.3 Bằng chứng sau sửa

| Kiểm tra | Kết quả |
|---|---|
| `npm run build` | `Built V1 5a79c117daa3`, 127 ESM modules, syntax OK; extension `bb19beff01d9` |
| `node build-android.cjs` | `Built Android userscript + import ZIP 5a79c117daa3` |
| Generated bundle | `KVPV_V1_FULL.js:5941` chứa `k => !PROFILE_KEYS.includes(k)` |
| Hash artifact | `KVPV_V1_FULL.js` `fe26f037d3ba…` MATCH `MANIFEST.sha256`; `KVPV_V1_ESM.js` `fc93f3200274…` MATCH `MANIFEST.extension.sha256` |
| Syntax (`node --check` mọi `.mjs`) | `SYNTAX_OK` |
| Catalog | `modules 127, files 127, imports 127, init 125, schema 98, orderOk true, schemaOk true` |
| Dependency graph | `{ "files": 127, "edges": 35, "cycles": 0 }` |
| VM smoke boot | `thrown: null`, `rejectedProfile: ""`, `profileSource: "own"`, `initErrors: []`, 98 runtime modules được chọn |
| Console smoke | Vẫn có `[RANGE281] Module V1 chưa sẵn sàng; kiểm tra game-frame.` — đúng với môi trường stub, không phải lỗi profile |

Sau khi bổ sung stub tối thiểu `window.addEventListener/removeEventListener`, luồng đi tiếp vào `install 04-engine.js` rồi dừng ở `ReferenceError: _C is not defined`. Đây là game-global không có trong VM stub, không phải lỗi do refactor. Vì vậy **không tuyên bố đã verify toàn bộ in-game apply**; phạm vi xác nhận là: build thành công, validator/profile đã nhận diện đúng, bundle boot không throw, và lại được đến bước cài module.

### 9.4 Kết luận QA

- Không còn regression nào được xác nhận từ các đợt refactor/performance trước đó.
- Regression duy nhất phát hiện được trong vòng QA đã sửa và rebuild.
- API compatibility note vẫn giữ nguyên: `getKVPV_THAC_AN_CD0` đã bị xóa cùng module chết; không có consumer nội bộ nào còn import, nhưng đây là thay đổi public ESM surface cần nhớ.
- Không có test suite tự động theo yêu cầu hiện hành của người dùng; bằng chứng dùng build + static integrity + bounded VM smoke.

## 10. Final Complexity Reduction Pass

Điểm xuất phát: commit `094fed9`, build `5a79c117daa3`. Mục tiêu là giảm **nguyên nhân tạo phức tạp**, không chỉ rút vài dòng. Không module, abstraction hay framework mới nào được tạo.

### 10.1 Những nguyên nhân đã loại bỏ

| Nguyên nhân | Trước | Sau | Bằng chứng |
|---|---|---|---|
| Catalog runtime được dựng lại nhiều lần cho cùng một dữ liệu |build path: `build.cjs` gọi `moduleCatalog()` ở hai chỗ (trực tiếp + qua `compileModuleRuntime()`); profile path: 3 lần (`normalizeModuleSet` + `profileRuntime` + `compileModuleRuntime`) | build path: 1 lần, `catalog` được truyền sang `compileModuleRuntime`; profile path: 1 lần, truyền sang cả `normalizeModuleSet` và `compileModuleRuntime` | `build.cjs:173-177`, `live/runtime-bundles.cjs:33,72,129-138`; optional default vẫn giữ nguyên chữ ký gọi cũ |
| `S.active` trong `00-material-reserve.mjs` là state không có read/write | 1 state field được quản lý | 0; `status()` và API vẫn trả literal `active:true` | Không có `S.active` hay `...S`; VM smoke: `KVPV_MATERIAL_RESERVE.status().active === true` |
| `ENTRY.dedupeMs` trong `62-event-priority.mjs` không có consumer | 1 config field vô dụng | 0 | Không có `ENTRY.dedupeMs`, `ENTRY[...]`, `...ENTRY` |
| `heldSince` trong `00-skill-pacing.mjs` là state cũ, `heldMs` được tính từ `bestSince` | 1 state path chết | 0 | `maSpotsStatus()` tại `:738` chỉ dùng `bestSince`; generated diff chỉ thay đúng field này |

Chi tiết thay đổi build-time (không đổi runtime output):

```js
// trước — profileRuntime dựng catalog 3 lần
normalizeModuleSet(root, requested);          // moduleCatalog(root) #1
const { selectableOrder } = moduleCatalog(root); // #2
const built = compileModuleRuntime(root, requested); // #3

// sau — một catalog, truyền qua luồng hiện có
const catalog = moduleCatalog(root);
normalizeModuleSet(root, requested, catalog);
const built = compileModuleRuntime(root, requested, catalog);
```

### 10.1.1 Các ý lớn hơn bị từ chối

| Ý | Lý do từ chối |
|---|---|
| Gom 7.335 import named-export trong `esm/index.mjs` | File là public ESM catalog, được build hash; không có consumer runtime trong repo. Gom cần generator/abstraction mới và đổi public surface — tăng thay vì giảm tổng phức tạp. |
| Thống nhất validator `live/desktop-controls.cjs` và `72-desktop-control.mjs` | Hai bên đã khác nhau về scope/mode/distance whitelist; thống nhất phải chọn authority và đổi rejection contract. Không có bằng chứng an toàn. |
| Gộp `claim()`/`forceClaim()` trong `02-scene.mjs` | Cần helper/abstraction mới và chạm arbitration dùng bởi 14 module; thêm call layer. |
| Gom 6 guard red-dot byte-identical | Chỉ 6 dòng; helper mới tăng số thành phần và tầng gọi. |
| Bỏ re-validation cuối trước cast trong `09-combat-engine.mjs` | Guard chống đổi scope/target giữa claim và cast; đã được giữ có chủ đích ở commit `6278a02`. |
| Xóa `04-engine.js` / `09-boss-unified.js` khỏi schema | Vẫn selectable/runtime-critical. |

### 10.2 Chứng minh kiến trúc sau đơn giản hơn

| Chỉ số kiến trúc | Trước | Sau | Ý nghĩa |
|---|---:|---:|---|
| Module/component ESM | 127 | 127 | Không thêm thành phần nào |
| Dependency edges nội bộ | 35 | 35 | Không thêm dependency; các tham số `catalog` đi trong luồng đã có |
| Circular dependencies | 0 | 0 | Không tạo chu trình mới |
| Module/wrapper/manager/factory/adapter/framework mới | 0 | 0 | Đúng Strict Minimal Code Policy |
| Cache/state entries mới | 0 | 0 | Không đổi phức tạp bằng cách dời state sang cache |
| State fields chết bị xóa | 0 | 3 | `S.active`, `ENTRY.dedupeMs`, `heldSince` |
| `moduleCatalog()` constructions / build | 2 | 1 | Cùng manifest/schema chỉ đọc và parse một lần |
| `moduleCatalog()` constructions / profileRuntime | 3 | 1 | Giảm 2 bước xử lý cùng dữ liệu cho mỗi request |
| ESM LOC | 114.024 | 114.024 | Không phình code; giảm bằng bỏ state/dependency, không bằng style rewrite |
| Runtime section lines | 41.311 | 41.310 | Bớt 1 dòng sinh ra |
| `KVPV_V1_FULL.js` | 3.752.457 B | 3.752.410 B | −47 B |
| `KVPV_V1_ESM.js` | 3.752.472 B | 3.752.425 B | −47 B |

LOC tổng không đổi vì các field bị xóa nằm trên dòng đã có mã khác; tiêu chí giảm ở đây là **số state và số lần xử lý cùng dữ liệu**, không phải số dòng.

Bằng chứng mạnh nhất: diff của phần runtime giữa `HEAD` và bản sau build chỉ có đúng 3 hunk, đều là field bị xóa:

```text
- mode: "scan", holding: false, heldSince: 0, bestSince: 0, exploreUntil: 0,
+ mode: "scan", holding: false, bestSince: 0, exploreUntil: 0, lastCastSector: -1,
- const S = { active: true, timer: null, applications: 0 };
+ const S = { timer: null, applications: 0 };
- const ENTRY = { ..., ackTimeoutMs: 4e3, dedupeMs: 0 };
+ const ENTRY = { ..., ackTimeoutMs: 4e3 };
```

Refactor `moduleCatalog()` không tạo ra **bất kỳ** dòng runtime diff nào; nó chỉ bỏ công việc lặp lại ở build-time.

### 10.3 Validation

| Kiểm tra | Kết quả |
|---|---|
| `node --check build.cjs live/runtime-bundles.cjs esm/*.mjs esm/modules/*.mjs` | `SYNTAX_OK` |
| `npm run build` | `Built V1 e0e097e86b8b`, 127 ESM modules, syntax OK; extension `554f70e2e9db` |
| `node build-android.cjs` | `Built Android userscript + import ZIP e0e097e86b8b` |
| Hash | `KVPV_V1_FULL.js` MATCH `MANIFEST.sha256`; `KVPV_V1_ESM.js` MATCH `MANIFEST.extension.sha256` |
| Catalog | `modules 127, files 127, imports 127, init 125, schema 98, orderOk true, schemaOk true` |
| Cycle check | `{ "files": 127, "edges": 35, "cycles": 0 }` |
| VM smoke | `thrown: null`, `rejectedProfile: ""`, `profileSource: "own"`, 98 runtime modules, `initErrors: []` |
| API snapshot | `KVPV_MATERIAL_RESERVE.status().active` vẫn là `true` dù `S.active` đã bỏ |

Giới hạn trung thực: VM vẫn dừng ở `ReferenceError: _C is not defined` trong `04-engine.js` do thiếu game-global trong stub; đây không phải lỗi do pass này. Không có test suite tự động theo yêu cầu hiện hành, nên bằng chứng là build + static integrity + bounded VM smoke, không phải in-game FPS/CPU.

### 10.4 Rollback

Rollback point: `094fed9`. Toàn bộ pass nằm trong một commit duy nhất; `git revert <commit-của-pass-này>` khôi phục cả source lẫn artifact mà không cần thao tác tay. Không có file untracked nào được đưa vào commit.
