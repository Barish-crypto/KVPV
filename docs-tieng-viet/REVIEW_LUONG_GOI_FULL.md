# Review luồng gọi function của KVPV V1 FULL

Ngày đọc: 2026-11-21. Phạm vi là đường nạp và đường gọi function của bản game đang chạy, đối chiếu `KVPV_V1_FULL.js` với nguồn sinh ra nó. Bản FULL khoảng 82.000 dòng và catalog ESM có 6.718 function nội bộ; review này đi theo người gọi, không liệt kê từng handler.

Extension nạp `KVPV_V1_FULL.js`. File đó là bản sinh. Sửa hành vi thì sửa `esm/modules/*.mjs`, `esm/manifest.json`, `live/runtime-bundles.cjs` và schema điều khiển, rồi build lại.

## Kết luận

`KVPV_V1_FULL.js` có hai đợt gọi, và hai đợt đó không đi theo `initializeAll()` trong `esm/index.mjs`.

1. Đợt bootstrap gọi `initialize()` của các module nền, cộng thêm `01-red-dot-module.js`. Lời gọi này gắn object lên `window` và dừng bản cũ. Hầu hết module chưa chạy timer.
2. Đợt profile gọi `KVPV_DESKTOP_CONTROL.receive()`, rồi `sync()`. `sync` chính là `tick`. `tick` đi theo thứ tự key của `window.__KVPV_CONTROL_SCHEMA`. Với mỗi module bật, nó gọi lại installer rồi gọi `api.start()` không đối số.

Hệ quả thực tế của profile đầy đủ gắn sẵn trong FULL:

- `KVPV_MODE` được cài ở đợt 1 và để ở trạng thái chờ. Comment trong `09-modes.mjs` ghi rõ phải gọi `start` tường minh.
- `09-boss-unified.js` không nằm trong `initializedModules`, nhưng có `stop` nên vẫn vào schema. Đợt 2 gọi `KVPV_BOSS_UNIFIED.start("BOSS")`, và `start` đó gọi `KVPV_MODE.start("BOSS")`. Boss combat vì thế tự bật khi nạp FULL.
- `01-red-dot-module.js` bị `initialize()` hai lần: một lần ở bootstrap, một lần nữa trong `tick` trước khi `start()`. Timer chấm đỏ chỉ chạy sau `start()`.
- `01-identity.js` và `32-thac-an-cd0.js` có trong catalog và được `esm/index.mjs` import, nhưng FULL không import và không gọi `initialize()` của chúng.
- `start()` của một module mà ném lỗi sẽ ghi `failedRevision` đúng revision hiện tại. `tick` sau đó trả về ngay, nên các module đứng sau trong schema không được `start()`.

## Ai sinh ra đoạn gọi ở cuối FULL

`build.cjs` ghép prelude, WASM, `__KVPV_CONTROL_SCHEMA`, rồi phần runtime do `compileModuleRuntime(root, null)` trong `live/runtime-bundles.cjs` sinh ra. `requested === null` nghĩa là profile đầy đủ: mọi module điều khiển được đều bật `true`.

Ba danh sách trong bộ sinh:

| Danh sách | Cách lập | Việc FULL làm với nó |
|---|---|---|
| `baseline` | `initializedModules` trừ module có trong schema | Chỉ `initialize()` |
| `bootstrap` | `baseline`, và giữ lại `01-red-dot-module.js` dù module này có trong schema | Gọi thẳng `initializeN()` |
| `selectableOrder` | Module thuộc schema theo thứ tự `initializedModules`, rồi các module thuộc schema nhưng không có trong `initializedModules` | Ghi vào `__KVPV_RUNTIME_MODULE_SET` và `__KVPV_CONTROL_INSTALLERS`. Profile đầy đủ bật hết `true` |

`esm/index.mjs` có `initializeAll()` và build kiểm tra thứ tự đó khớp `esm/manifest.json` → `initializedModules`. Đường đó không phải đường extension chạy. FULL không gọi `initializeAll()`.

## Cửa vào của file FULL

File là một IIFE.

- Nếu `window.KVPV_V1` đã có: đây là bản vá nóng. Nó kiểm tra actor, chặn khi nhân vật chết hoặc session halt, nạp WASM nếu hash đổi, rồi `stop()` các controller combat cũ (`KVPV_MODE`, `KVPV_COMBAT_ENGINE`, `KVPV_BASIC310_UNIVERSAL`, các PvP, `KVPV_BASIC10`, …).
- Nếu chưa có `KVPV_V1`: prelude `runtime-v1.js` chạy `__KVPV_V1_READY`. Actor phải là số 5–25 chữ số và `_ft`, `_Sa` phải có. Khóa `__KVPV_OWN_ACTOR_ID` được ghi ở đây. `01-identity.js` làm cùng việc đó, nhưng FULL không gọi module ấy.
- Sau đó file gán `window.__KVPV_CONTROL_SCHEMA` từ `live/desktop-controls.cjs`.

Schema được lập như sau. `lifecycleSchema` lấy các API có `call_<API>_stop` trong `esm/manifest.json` → `modules`, theo thứ tự catalog. API `KVPV_DESKTOP_CONTROL`, `KVPV_EXECUTOR_REPORT`, `KVPV_CHECK`, `KVPV_V1` bị loại. Sau đó `windows-app/control-schema.json` và `live/dashboard-module-schema.json` bổ sung key còn thiếu vào cuối. Key đã có giữ nguyên vị trí.

`tick` đi theo thứ tự key này. Thứ tự đó khác `initializedModules` và cũng khác thứ tự cuối của `__KVPV_RUNTIME_MODULE_SET`.

## Đợt 1 — bootstrap

Mỗi `initializeN()` trong bundle có dạng `__captureESMFunction(fn, "")()`. Gọi nó là chạy ngay IIFE của module. IIFE thường `previous.stop()` rồi gán `window.KVPV_*`.

Thứ tự gọi thẳng ở cuối FULL, khớp `bootstrap`:

1. `00-boss-recovery.js`
2. `00-preflight.js`
3. `00-daily-clock.js`
4. `00-manual-entry-policy.js`
5. `00-spending-policy.js`
6. `00-account-policy.js`
7. `00-far-scope.js`
8. `00-thienquan-scope.js`
9. `00-combat-metrics.js`
10. `00-skill-pacing.js`
11. `00-tq-basic-profile.js`
12. `00-territory-loot.js`
13. `02-scene.js`
14. `03-timeline.js`
15. `06-range.js`
16. `08-range-evidence.js` — gắn `KVPV_TH300`
17. `32-xa-menh-lv2-cd0.js`
18. `32-combat-stall.js`
19. `39-executor-report.js`
20. `43-context-brain.js`
21. `01-red-dot-module.js` — gắn `KVPV_RED_DOT`, `KVPV_RED_DOT_MODULE`, `KVPV_ADVENTURE`; chưa gọi `start`
22. `99-z-pb-boss-daily.js`
23. `07-tuyet-hoc.js`
24. `09-modes.js` — gắn `KVPV_MODE`, gọi `stopOwners`, để mode OFF
25. `09-th300-scan-default.js`
26. `16-phu-van-th.js`
27. `36-fast-actions.js`
28. `72-desktop-control.js` — gắn `KVPV_DESKTOP_CONTROL` và `setInterval(tick, 1000)`
29. `73-frame-click.js`
30. `99-manual-entry.js`

`09-modes.js` nằm ở đợt này vì nó không có trong schema. Không ai ở đợt 1 gọi `KVPV_MODE.start`.

## Đợt 2 — receive rồi sync

Sau bootstrap, FULL gọi:

```js
window.KVPV_DESKTOP_CONTROL.receive([{
  actor: String(window.__KVPV_OWN_ACTOR_ID ?? ""),
  revision: "<32 hex của selectableOrder>",
  modules: { /* mọi file trong selectableOrder: true */ }
}])
window.KVPV_DESKTOP_CONTROL.sync()
```

`receive` từ chối profile nếu actor lệch, revision không phải 32 ký tự hex, hoặc một file bật không có installer. Hợp lệ thì lưu profile và gọi `tick()`. `sync` gọi `tick()` lần nữa ngay sau đó. Timer 1 giây của desktop control gọi tiếp `tick`.

Trong một `tick` thành công, với từng file theo thứ tự schema:

1. Module đang tắt thì gọi `stop()` của API đã biết, rồi sang file sau.
2. Module đang bật mà API chưa có, hoặc API không có `stop`, thì gọi `__KVPV_CONTROL_INSTALLERS[file]()`, tức `initialize()` của file đó.
3. Nếu API đã có từ trước và trạng thái bật chưa khớp, `tick` gọi `initialize()` thêm một lần nữa.
4. Với từng API của file, nếu có `start` thì gọi `start()` không đối số.

`04-engine.js` là một installer, nhưng schema liệt kê rất nhiều API (`KVPV_DAILY`, `KVPV_V8`, `KVPV_UPGRADES`, các `KVPV_TQ11x`, `KVPV_V924_STAR`, …). Một lần `initialize()` chạy toàn bộ IIFE trong file. Sau đó `tick` gọi `start()` của từng API có hàm đó.

## `09-boss-unified` — chỗ con trỏ đang đứng

`initialize127` trong FULL là `09-boss-unified.js`. Module này không có trong `initializedModules`, nên `initializeAll()` không gọi nó. Nó vẫn vào FULL vì có `call_KVPV_BOSS_UNIFIED_stop`. Trong schema nó đứng sau `07-th300-hitrun-compat.js` và trước `09-combat-engine.js`. Trong `__KVPV_RUNTIME_MODULE_SET` nó bị đẩy xuống cuối, cạnh `04-engine.js`, vì cả hai đều vắng mặt trong `initializedModules`. Người gọi thật là `tick`, nên thứ tự chạy là thứ tự schema, không phải thứ tự cuối của runtime set.

Chuỗi khi profile đầy đủ được áp:

1. `initialize()` của boss-unified gọi `previous.stop()` nếu bản cũ còn, rồi gán `window.KVPV_BOSS_UNIFIED = { start, stop, tick, status }`.
2. `tick` gọi `KVPV_BOSS_UNIFIED.start("BOSS")`.
3. `start` kiểm tra actor. Ở scene 74 nó đòi `KVPV_FAR_SCOPE` đang ở expedition và không có PvP owner; sai thì ném lỗi.
4. `start` gọi `KVPV_MODE.start("BOSS")`. `KVPV_MODE` đã được đợt 1 gắn.
5. `start` đặt `setInterval(tick, 250)`.
6. `tick` của boss-unified chỉ đọc `KVPV_MODE.status()`. Nó không gọi `combat()`. Skill vẫn do mode và combat engine gửi.

Đây là điểm lệch với comment trong `09-modes.mjs`: mode được ghi là chờ chọn tay, trong khi profile đóng sẵn của FULL chọn `"BOSS"` qua boss-unified.

## Những điểm cần xử lý

### Profile đầy đủ tự bật boss

`compileModuleRuntime(null)` bật mọi module trong schema, gồm `09-boss-unified.js`. `start()` mặc định của module đó là `"BOSS"`. Muốn giữ mode OFF sau khi nạp thì profile đóng sẵn không được bật file này, hoặc `start` của nó không được gọi `KVPV_MODE.start` khi người dùng chưa chọn.

### Chấm đỏ bị cài hai lần

Bootstrap gọi `initialize()` của `01-red-dot-module.js`. Lúc đó `start()` chưa chạy, `S.timer` còn `null`. Sang `tick`, API đã có `stop`, nên nhánh “thiếu API” bỏ qua, nhánh “chưa khớp trạng thái” gọi `initialize()` lần hai. Lần hai này `stop()` bản vừa tạo, dựng lại object, rồi `start()` mới đặt timer quét chấm đỏ, timer stage 250 ms và watchdog 5 giây. Kết quả đúng là một dispatcher, nhưng lần cài đầu bị hủy ngay.

### Hai module catalog không vào FULL

`01-identity.js` và `32-thac-an-cd0.js` không thuộc `initializedModules` và không có API `stop` để vào schema. `compileModuleRuntime` không import chúng. Khóa actor của FULL nằm ở prelude, nên thiếu identity không làm mất khóa. `KVPV_THAC_AN_CD0` thì không được tạo khi nạp FULL.

### `start()` ném lỗi sẽ chặn phần schema phía sau

`tick` bọc cả vòng lặp trong một `try`. Một `start()` ném lỗi thì gán `failedRevision = desired.revision` và dừng. Các `tick` sau thấy cùng revision thì `return` ngay.

Ví dụ đã đọc: `76-trutien-pvp.js` có `start(opts = {})`. Gọi không đối số thì qua được kiểm tra opts, nhưng nếu chưa ở scene type 52 thì ném `Must be inside verified Tru Tien`. Trong schema, file này đứng trước `77-strongest-team-pvp.js`, `78-tula-pvp.js`, `80-tienma-quyetchien-pvp.js`, `81-tranh-ba-tu-phuong-pvp.js`, `11-auto-tianquan.js`, `62-resume-stage.js`, `85-le-hoi-khu-thu-boss.js` và `86-dinh-cao-basic-combo.js`. Nạp FULL khi không ở Trư Tiên có thể bỏ qua đúng các `start()` đó cho đến khi revision đổi.

`75-pvp-luofeng.js` nhận `start()` không đối số và để `autoDodge` tắt. PvP Lạc Phong vì thế ở chế độ quan sát, khớp chính sách observe-only.

### `04-engine.js` cùng kiểu với boss-unified

File này cũng không có trong `initializedModules`, nên `initializeAll()` không chạy nó. FULL thì có: schema đặt nó sớm, sau `03-daily-core.js`. `initialize()` của nó chứa nhiều IIFE và ghi đè `window.KVPV_DAILY`. `tick` sau đó gọi `start()` của từng API được liệt kê. Đây là lý do nạp FULL không chỉ “khai báo hàm” mà còn bật một loạt việc ngày.

## Cách đọc khi cần lần một lệnh

1. Tìm file module trong `esm/modules/`.
2. Nếu file thuộc bootstrap ở trên, FULL gọi `initialize()` trực tiếp và không gọi `start()` từ desktop control. `09-modes.js` thuộc nhóm này.
3. Nếu file có trong `__KVPV_CONTROL_SCHEMA`, người gọi là `KVPV_DESKTOP_CONTROL.tick`: `initialize()` rồi `start()` không đối số. Tra vị trí key trong schema để biết nó chạy trước hay sau module khác.
4. `start` của module có thể gọi tiếp API khác. `KVPV_BOSS_UNIFIED.start` gọi `KVPV_MODE.start`. `KVPV_MODE.start` mới gọi controller combat tương ứng.
5. Hàm `call_KVPV_*` trong từng file ESM là wrapper `Reflect.apply` cho object global. FULL đã bundle chúng; đường chạy thật vẫn là method trên `window.KVPV_*`.
