# KVPV — Dependency and API Changes (Forensic, Read-Only)

> Phạm vi: so sánh checkpoint trước optimization `2d6f60d` với HEAD `d7e6fd0`. Không source file nào bị sửa trong báo cáo này. Build hiện tại `c83119a48f56` (FULL), `28e2d4638b3d` (ESM extension).

---

## 1. Tổng quan catalog

| Metric | `2d6f60d` | HEAD | Verdict |
|---|---:|---:|---|
| `esm/manifest.json` modules | 129 | 127 | Giảm 2 (chỉ module deleted) |
| `esm/modules/*.mjs` files | 129 | 127 | Khớp manifest |
| `initializedModules` | 125 | 125 | Không đổi |
| Dashboard/schema modules | 98 | 98 | Không đổi |
| `esm/api.mjs` named exports | 262 | 261 | Bớt 1 getter |
| `esm/index.mjs` named exports | 4 | 4 | Không đổi |
| Import order theo manifest | đúng | đúng | `fileOrderOk:true` |
| Init-call order | đúng | đúng | `initOrderOk:true` |

Integrity snapshot hiện tại:

```json
{"modules":127,"files":127,"init":125,"schema":98,"orderOk":true,"schemaOk":true,"fileOk":true}
{"imports":127,"manifest":127,"fileOrderOk":true,"initCalls":125,"initOrderOk":true}
```

---

## 2. File bị xóa

| File | Lý do được chấp nhận | Consumer còn lại | Rủi ro |
|---|---|---|---|
| `esm/modules/01-identity.mjs` | Không nằm trong `initializedModules` hay schema. Actor lock được inject trực tiếp bởi build: `build.cjs:195` và `runtime-v1.js:119-120`. | Không có import ESM. | Thấp. Hành vi actor lock vẫn do `__KVPV_OWN_ACTOR_ID` immutable đảm nhiệm. |
| `esm/modules/32-thac-an-cd0.mjs` | Không nằm trong init/schema; chỉ consumer ESM là `32-combat-stall.mjs`, đã được cập nhật. | `src/07-skill-system.js:5364/5407/5431` vẫn nhắc tên cũ, nhưng `build.cjs` không dùng `src/` cho runtime bundle. | API name-only. `KVPV_V1_FULL.js` hiện tại không chứa `KVPV_THAC_AN_CD0`. |

Không có rename source module nào. Không có source/build module mới trong diff `2d6f60d..HEAD`; các file mới là report audit/forensic.

---

## 3. API/export surface

### 3.1 `esm/api.mjs`

```diff
-export function getKVPV_THAC_AN_CD0(){return globalThis.KVPV_THAC_AN_CD0;}
```

- Named export biến mất: 262 → 261.
- Không còn `import ... getKVPV_THAC_AN_CD0` nào trong `esm/`.
- `32-combat-stall.mjs` bỏ alias `__getKVPV5`, bỏ state `thac`, bỏ hint/diagnosis/recovery liên quan. Giữ lại XA cooldown diagnostics.
- Generated bundle hiện tại sạch tên `KVPV_THAC_AN_CD0`; chỉ legacy `src/` còn reference nhưng không phải runtime source.

### 3.2 `esm/index.mjs`

- Bỏ import/export/registration của 2 module đã xóa.
- `moduleInitializers`, `moduleFunctions`, `moduleApis`, `initializeAll()` vẫn export.
- Số export named không đổi.
- `__initializeN` numbering có gap do module bị xóa; điều này hợp lệ vì build validation so khớp **thứ tự file**, không yêu cầu numbering liên tục.

### 3.3 `esm/manifest.json`

- Bỏ 2 entry module.
- `initializedModules` giữ nguyên 125 và thứ tự tương đối của các module còn lại.
- Dashboard schema 98 entry vẫn trỏ tới module tồn tại.

---

## 4. Build/runtime pipeline

| File | Thay đổi | Đánh giá |
|---|---|---|
| `build.cjs` | `consolidatedSources=[]` bỏ khỏi metadata và `MANIFEST.json`; `moduleCatalog(root)` gọi 1 lần rồi truyền vào `compileModuleRuntime`. | Không đổi input module, thứ tự init hay nội dung runtime khác. |
| `live/runtime-bundles.cjs` | `normalizeModuleSet(root,requested,catalog=moduleCatalog(root))`; `compileModuleRuntime(root,requested=[],catalog=moduleCatalog(root))`; `profileRuntime()` reuse catalog cho validate và compile. | Không đổi cache key, install order, bootstrap. Xem H-01 trong forensic report: cache key vẫn bỏ `requested`, nhưng hiện không có tác động runtime đã chứng minh. |
| `package.json` | Bỏ script `test` no-op. | Theo policy người dùng; validation là build/static integrity/fixture. |
| `AGENTS.md`, `README.md`, reports | Policy/build docs. | Không ảnh hưởng runtime. |

Hash artifact hiện tại khớp manifest:

```text
KVPV_V1_FULL.js 703b97f956413fdbf1b98205e3bed54f521c1b5fce099a4d993cc7dfde9ec5a9
KVPV_V1_ESM.js  aad3ce59ee0a88e9f001ba5bbebaf0487ace78f9d9e63b1d512c1745688f9a76
```

---

## 5. Global state và shared state

| State | Thay đổi | Consumer / hệ quả |
|---|---|---|
| `W.__KVPV_OWN_ACTOR_ID` | Không đổi định nghĩa immutable, nhưng giờ là authority duy nhất cho dispatcher validity thay vì boot-time `initialActor`. | `02-scene.mjs:272-287`; relogin fixture own/foreign/restore đúng. |
| Dispatcher lane state | Không đổi cấu trúc candidate `{priority,firstSeen,expiresAt}`; watchdog không còn withdraw candidate priority>=80 còn TTL. | `09-modes.mjs:687-689`; PVP owner sống không bị cướp 1 tick. |
| `S.copyTimer` (`20-daily-trial.mjs`) | state field mới để track `setTimeout` 0ms. | `stop()` clear timer; không đổi `copyTimes()` throttle 250ms. |
| `timer`, `focusHook` (`11-auto-tianquan.mjs`, `17-linh-lung-th.mjs`) | state field mới để track interval/hook. | `start()/stop()` idempotent theo fixture trực tiếp. |
| `PROFILE_KEYS` (`72-desktop-control.mjs`) | constant mới thay cho array local trong `valid()`/`invalidReason()`. | Giảm validation trùng; regression thiếu `!` đã sửa tại `094fed9`. |
| `boundMap` (`08-range-evidence.mjs`) | Hàm local mới, không global state mới; giới hạn 64 key cho `ST.stats/proofs/evidence`. | Bounded retention; không đổi policy range. |
| `W.KVPV_TH300_RUNNING` | Không đổi contract; vẫn là boolean publish của TH300. | F-01: vẫn có path set trước validation. |

---

## 6. Timer / listener / async dependency changes

| Module | Trước | Sau | Verdict |
|---|---|---|---|
| `20-daily-trial.mjs` | `W.setTimeout(()=>tick())` fire-and-forget | `S.copyTimer=later(()=>{S.copyTimer=null;tick();})`; `stop()` clear | SAFE |
| `11-auto-tianquan.mjs` | interval đăng ký unconditional, không track | `armTimer()/stopTimer()`, start/stop gọi theo `requested` | SAFE theo fixture; init vẫn arm như cũ |
| `17-linh-lung-th.mjs` | interval + focus hook push không track | `armTimer()/stopTimer()`, `armFocusHook()/stopFocusHook()` | SAFE theo fixture; vẫn chưa giải quyết reload duplication nếu `prepareUpdate` không gọi stop (F-06) |
| `09-modes.mjs` | watchdog withdraw mọi candidate rồi forceClaim | bỏ qua owner priority>=80 còn sống | SAFE, có chủ đích |
| `02-scene.mjs` | `initialActor` authority | `__KVPV_OWN_ACTOR_ID` authority, `initialActor` chỉ fallback | SAFE |
| `05-event-manager.mjs`, `31-four-async-scans.mjs`, `04-engine.mjs` | Không đổi trong optimization diff | Không đổi | Các vấn đề F-02/F-03/F-06 là pre-existing/exposed |

---

## 7. Dependencies bị loại bỏ

- Import `getKVPV_THAC_AN_CD0` trong `32-combat-stall.mjs`.
- Entry `01-identity.mjs` và `32-thac-an-cd0.mjs` khỏi manifest/index.
- State fields chết: `stageStopRevision`, `stageStopApi` (`72-desktop-control.mjs`); `S.active`, `ENTRY.dedupeMs`, `heldSince` theo final complexity pass trước đó.
- `consolidatedSources` metadata field trong build manifest.

Không có dependency package ngoài nào bị thêm/xóa. `package.json` vẫn không có dependency runtime mới.

---

## 8. Ghi chú compatibility

- `getKVPV_THAC_AN_CD0` là breaking change đối với external consumer dùng named import trực tiếp. Trong repo không còn consumer; nếu cần giữ API, cách tối thiểu là export lại getter trỏ `undefined`, nhưng điều đó đi ngược policy "bỏ abstraction/code chết" và không có evidence cần thiết.
- `src/` snapshot vẫn chứa stale reference; không nên sửa trong forensic phase và không ảnh hưởng generated runtime hiện tại.
- Mọi thay đổi ở trên đã được rebuild vào artifact; hash khớp manifest. Không có source file nào bị sửa trong forensic phase.
