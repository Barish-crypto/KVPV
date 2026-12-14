# KVPV — REPRODUCTION TEST RESULTS (READ-ONLY)

> Không sửa source production, không build, không mở game, không dùng dữ liệu game thật, không phát lệnh gameplay thật.
>
> Harness: `tests/forensic/kvpv-forensic-tests.mjs` (Node ESM, `node tests/forensic/kvpv-forensic-tests.mjs`). Không thêm script vào `package.json`; không phải test suite của dự án.
>
> Lần chạy cuối: **TOTAL=28 PASS=28 FAIL=0** (`exit code 0`).

---

## 1. Hai loại bằng chứng

| Loại | Ý nghĩa | Cách thực hiện |
|---|---|---|
| `REAL-SOURCE` | Assert trên **source hiện tại** hoặc import trực tiếp module production với mock clock/context | `createCombatDispatcher` được import từ `esm/modules/02-scene.mjs`; `globalThis.window=globalThis`; `now()`, `context()` là mock; mọi "command" là string local |
| `MODEL` | Miniature trung thực của một đường source có ghi rõ số dòng, chạy bằng promise/timer mock | PASS chứng minh **cơ chế có thể thực thi**, KHÔNG chứng minh nó đã xảy ra trong game |

Không có test nào import 04-engine/08/31 module đầy đủ vì các module đó cần game-frame; những phần đó được kiểm tra bằng source assertion + model có chú thích dòng.

---

## 2. Bảng kết quả

| ID | Loại | Kịch bản | Kết quả | Chứng minh | KHÔNG chứng minh |
|---|---|---|---|---|---|
| D-01 | REAL-SOURCE | A prio50 chiếm lane, B prio50 claim liên tục | **PASS** | Incumbent renew `firstSeen`, B bị chặn tới TTL + settle (`02-scene:94-102`) | Runtime starvation trong session thật |
| D-02 | REAL-SOURCE | A hết hạn nhưng không có call nào prune; A claim lại | **PASS** | `previous` đọc trước prune (`:110/125`), `firstSeen=0` thắng `firstSeen=200`; control có `status()` mất lợi thế | Tần suất xảy ra trong game |
| D-03 | REAL-SOURCE | Hai `forceClaim` trong cùng timestamp | **PASS** | Cả hai trả `true`; owner cuối là prio cao (`02-scene:127-129`) | Sai lệnh/sai target |
| D-04 | REAL-SOURCE | Claim xong đổi `context()` | **PASS** | Lanes bị clear; boolean admit cũ vẫn nằm caller; API không có `revoke/revalidate` | Caller production giữ boolean qua tick (không có) |
| D-05 | REAL-SOURCE | Claim thất bại của B | **PASS** | Candidate B vẫn tồn tại (`02-scene:111` trước `:112`) | Ảnh hưởng runtime đo được |
| D-06 | REAL-SOURCE | `withdraw('09-range-keeper310')` | **PASS** | Trả `false`, không tạo lane (`09-range-keeper310.mjs:93`) | — |
| D-07 | REAL-SOURCE | Movement `forceClaim` → `moveTo` mock → `withdraw` ngay → sender khác claim | **PASS** | Sau settle 250ms, sender khác chiếm được lane trong khi native move 1800-2200ms (`08:3797/3811/3824`) | Hai lệnh moveTo thật xung đột |
| D-08/D-08b | REAL-SOURCE | Kiểm tra surface dispatcher | **PASS** | `Object.freeze({claim,forceClaim,withdraw,status,reset})` tại `02-scene:161`; không token/revoke | — |
| RC-08-STATIC | REAL-SOURCE | Thứ tự câu lệnh trong `04-engine.execute()` | **PASS** | `ST.busy=true :32992` → `bag() :32994` → `getItemCountById :32996` → `try :33012` → `finally :33034`; caller `void execute(op) :33108` | Getter native thật có ném hay không |
| RC-01-STATIC | REAL-SOURCE | `interrupted` chụp trước `await` | **PASS** | `31-four-async-scans:152-154/164/179` đúng như báo cáo cũ | Adapter async thật tồn tại (built-in sync) |
| RC-02-STATIC | REAL-SOURCE | `stop()` có clear busy/pending không | **PASS** | `31:244-245` chỉ `generation++` + clear timer | — |
| RC-04-STATIC | REAL-SOURCE | Radar latch key sau `no_verified_executor` | **PASS** | `31-map-radar:278`, `:316`, `:299` | — |
| LIFE-STATIC-1 | REAL-SOURCE | `43-context-brain` re-arm init | **PASS** | Không `old.stop()`, `initializeAutoPve():323`, timer `:128` | Số timer thật trong tab |
| LIFE-STATIC-2 | REAL-SOURCE | Radar/observer đã stop instance cũ | **PASS** | `31:50`, `00:44-45` → **REJECTED** old orphan claim | — |
| LIFE-STATIC-3 | REAL-SOURCE | Stop-list `build.cjs` | **PASS** | Có `W.KVPV_TH300?.stop`, không có 5 controller bị nghi vấn | Patch thật có chạy hay không |
| LIFE-STATIC-4 | REAL-SOURCE | Catalog bootstrap/selectable | **PASS** | Chỉ `43-context-brain.js` nằm bootstrap; 4 module kia selectable | — |
| LIFE-STATIC-5 | REAL-SOURCE | `72-desktop-control` install condition | **PASS** | `apis.some(api=>!api||typeof api.stop!=='function')` và `install()` tại `:280-288` | Hành vi profile thật |
| SCAN-STATIC | REAL-SOURCE | `requestAnimationFrame` trong ESM | **PASS** | 0 kết quả | — |
| T-01 | MODEL | Exception trước `try/finally` | **PASS** | `ST.busy` vẫn `true` sau promise reject; `pending` không được tạo | Native getter ném trong game |
| T-02 | MODEL | Stop trong await → restart | **PASS** | Scan mới trả `skipped:busy`; scan cũ trả `aborted:generation`; `finally` clear busy | Miss scan thật được user thấy |
| T-03 | MODEL | `adapter.execute()` throw | **PASS** | `lane.pending` vẫn còn và `_handoff` expose | RPC thật đã gửi hay chưa |
| T-04 | MODEL | Gate đóng sau `await` nhưng `interrupted` cũ | **PASS** | Mock action vẫn được "phát" | Adapter async thật |
| T-05 | MODEL | Radar `no_verified_executor` | **PASS** | Key `map:42` bị latch, tick sau `already_entered` | — |
| T-06 | MODEL | Init hai lần, callback cũ | **PASS** | 2 timer + 2 hook; callback cũ ghi đè state chung thành `old` | Hai instance 43 thật trong tab |
| T-07 | MODEL | Stop/restart trong lúc write pending | **PASS** | Promise cũ resolve và ghi `true` đè reset của watchdog | — |
| T-08 | MODEL | `TH300.start()` throw sau gán flag | **PASS** | `KVPV_TH300_RUNNING=true`; 71 và 84 đều vào nhánh self-yield | Start thất bại thật |
| T-09 | MODEL | Hai sender cùng turn | **PASS** | Cả hai admitted; owner cuối là prio cao | — |

---

## 3. Các lỗi đã cố tình thử và bị loại

| Giả thuyết | Kết quả | Lý do |
|---|---|---|
| `09-combat-engine.tick()` stale snapshot qua `await` | **REJECTED** | Toàn file có 0 token `await`; `S.busy` bao một lượt đồng bộ (`09-combat-engine:236-381`) |
| Radar/observer orphan loop do init không `old.stop()` | **REJECTED** | `31:50`, `00:44-45` có stop instance cũ |
| `KVPV_MODE` stale do multi-writer | **REJECTED** | Single writer `09-modes`, reset trong `syncMap:460` |
| Duplicate `notify.on` trong `05-event-manager` | **NOT REPRODUCED** | Guard `:342/:876/:1340`; hook giữ đến unload là thiết kế (`:1265`) |
| Stale ACK trong `04-engine.sendAndWait` | **POSSIBLE, chưa reproduce** | `onEvent=()=>finish(null) :31487` bỏ payload; cần trace event code thật |
| Command sau ownership loss trong production | **REJECTED ở hiện tại** | Mọi path claim→command đã trace đều đồng bộ; chỉ reproduce với `await` injected |

---

## 4. Ghi chú về quá trình chạy harness

Lần đầu chạy có 6 FAIL, **tất cả là lỗi harness**, không phải source:

- `D-04`: assert vào `status().lanes.player.candidates` sau khi lane đã bị clear → sửa thành optional chaining.
- `D-07`: quên 250ms settle sau `withdraw` → sửa timeline 0 → 250 → 500ms.
- `RC-04-STATIC` / `LIFE-STATIC-5`: slice source quá ngắn hoặc regex chưa khớp capture wrapper → mở rộng phạm vi source.
- `T-02`: miniature `scan()` thiếu `try/finally` có trong source `:193` → thêm.
- `T-06`: callback ghi vào object riêng thay vì state chung `W.KVPV_*` → đổi sang shared object.

Sau khi sửa harness: 28/28 PASS. Không có dòng source production nào thay đổi trong quá trình này.

---

## 5. Lệnh chạy lại

```bash
cd C:/Users/<USER>/Downloads/KVPV_TU_DONG_GITHUB_EXTENSION_FULL/KVPV_TU_DONG_GITHUB_EXTENSION
node tests/forensic/kvpv-forensic-tests.mjs
```

Kỳ vọng: `TOTAL=28 PASS=28 FAIL=0`, `exit code 0`. Nếu source thay đổi, các test `REAL-SOURCE`/static sẽ FAIL ngay và cần đánh giá lại kết luận.

---

## 6. Kết luận

Đã reproduce được **cơ chế** cho mọi phát hiện được xếp CONFIRMED trong báo cáo gốc. Không reproduce được **hậu quả runtime trong game** cho bất kỳ phát hiện nào — đúng yêu cầu "không suy diễn lỗi runtime chỉ từ code có rủi ro". Mọi test chạy trong process Node cô lập, không có game-frame, không có RPC, không có dữ liệu nhân vật thật.
