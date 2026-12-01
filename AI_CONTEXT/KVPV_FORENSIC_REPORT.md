# KVPV — Forensic Report: Post-Refactor Instability Investigation

> Trạng thái: **READ-ONLY FORENSIC AUDIT**. Không source file nào bị sửa, xóa, rename hay merge trong vòng này. Chỉ tạo 4 báo cáo theo yêu cầu. Chưa triển khai fix nào; chờ authorization.

- Checkpoint trước optimization: `2d6f60d` (2026-11-30 00:34:45 +07).
- Checkpoint sau optimization / trước P0: `8a6bce6`.
- HEAD hiện tại: `d7e6fd0` (docs), build artifact hiện tại: `c83119a48f56`.
- Baseline source: `esm/modules/*.mjs`; bundle chỉ đối chiếu, không sửa.
- Không chạy `npm run build` trong forensic phase; đãVerify hash bundle đang khớp `MANIFEST.json`.

---

## 1. Kết luận điều hành

1. **Không có bằng chứng xác nhận** chuỗi optimization `2d6f60d..HEAD` đã tạo ra defect runtime mới còn tồn tại. Một regression thật đã được tạo ra và sửa ngay trong chuỗi đó: validator profile ở `72-desktop-control.mjs` (mất `!` trong `PROFILE_KEYS.includes(k)`), commit sửa `094fed9`, build `5a79c117daa3`, VM smoke sau đó sạch.
2. Phần lớn instability phù hợp với **defect có sẵn trước optimization**, bị expose rõ hơn sau khi scheduler/lane/timer được siết: TH300 stale running flag, pending latch của async scan, radar key latch, HitRun `stop(false)`, và duplicate listener/timer khi live-patch reload.
3. Ba thay đổi P0 đã được áp dụng trước forensic phase đều là thu hẹp hành vi, không đổi semantics: actor authority cho dispatcher, watchdog không cướp lane owner priority cao còn sống, timer/hook có cleanup. Chúng làm giảm một số race nhưng không sửa các defect nêu trên.
4. Không có trace runtime thật từ game-frame trong nghiên cứu này. Vì vậy mọi item được gán rõ `CONFIRMED`, `STRONGLY SUSPECTED` hoặc `HYPOTHESIS`; không item nào được trình bày là chạy reproduce thật nếu chỉ có static evidence.

---

## 2. Phase 1 — Git preservation and dangerous modifications

### 2.1 Trạng thái làm việc

```text
Untracked (không đụng vào):
.workbuddy-ai/accuracy_*.png
.workbuddy-ai/accuracy_*.py
.workbuddy-ai/output/
src/legacy stale refs (không phải runtime source)
```

Không có tracked working-tree modification trong forensic phase.

### 2.2 Commits liên quan

```text
d7e6fd0 docs: archive audit reports and P0 implementation status
8e0046c fix: track and clear TQ timer and hook lifecycles; rebuild c83119a48f56
0a1f8a7 fix: preserve live high-priority lane owner in watchdog; rebuild 7a54b6e4fb8e
8cc83fb fix: use owner actor lock for dispatcher validity; rebuild 23775f2b454d
8a6bce6 refactor: final complexity reduction pass; rebuild e0e097e86b8b
094fed9 fix: restore desktop profile key validation; rebuild 5a79c117daa3
6278a02 perf: snapshot scope, bound evidence maps, clear copy timer; rebuild 157f6d2d47e9
805f677 refactor: remove residual dead bindings and double validation; rebuild f62ff6ba1194
6d96e4a refactor: dedupe desktop validator, drop dead exports; rebuild 810f87dc6fe6
a023411 chore: drop dead identity and thac cooldown modules; rebuild 54416ae14aaa
81a1647 chore: remove the no-op test script and align AGENTS.md
18d4fe2 docs: remove test workflow and add all-module code optimization policy
```

### 2.3 Diff từ checkpoint `2d6f60d..HEAD`

- Xóa source: `esm/modules/01-identity.mjs`, `esm/modules/32-thac-an-cd0.mjs`.
- Không có rename source module.
- Không có source/build module mới sau optimization; các file `.md` mới là audit/forensic report.
- Source/build bị đổi: `build.cjs`, `package.json`, `live/runtime-bundles.cjs`, `esm/api.mjs`, `esm/index.mjs`, `esm/manifest.json`, và 17 module ESM.
- Generated bundle đổi theo build: `KVPV_V1_FULL.js`, `KVPV_V1_ESM.js`, `KVPV_FULL_THIEN_QUAN.js`, `KVPV_PB_BOSS_DAILY.js`, `KVPV_SCAN_LIVE_PATCH.js`, `MANIFEST.json`, `android/*`.

### 2.4 Đánh giá thay đổi nguy hiểm

| Thay đổi | Verdict | Bằng chứng / rủi ro còn lại |
|---|---|---|
| Xóa `01-identity.mjs` | SAFE | Actor lock được inject trực tiếp bởi `build.cjs:195` và `runtime-v1.js:119-120`; file không nằm trong `initializedModules`. |
| Xóa `32-thac-an-cd0.mjs` | SAFE với API caveat | Không nằm trong init/schema; consumer ESM duy nhất là `32-combat-stall.mjs` đã được sửa. `src/07-skill-system.js` vẫn giữ tên cũ nhưng `build.cjs` không dùng `src/` cho runtime. |
| Bỏ `getKVPV_THAC_AN_CD0` khỏi `esm/api.mjs` | COMPATIBILITY CAVEAT | Export ESM named biến mất (262→261). Không còn import nào trong `esm/`; bundle hiện tại không chứa `KVPV_THAC_AN_CD0`. External consumer dùng named import trực tiếp sẽ break, nhưng không có evidence trong repo. |
| `72-desktop-control.mjs` validator | REGRESSION ĐÃ SỬA | `6d96e4a` tạo lỗi `PROFILE_KEYS.includes(k)` thiếu `!`; `094fed9` sửa; VM smoke cuối `thrown:null`, `rejectedProfile:""`, `profileSource:"own"`. |
| Scope snapshot trong `09-combat-engine.mjs` | SAFE | Dùng chung scope trong tick; `finalRing=ring(target)` ở `:328` vẫn gọi `status()` mới ngay trước cast. Không đổi thứ tự gate có ý nghĩa. |
| `boundMap(...,64)` trong `08-range-evidence.mjs` | SAFE | Giới hạn key của `ST.stats/proofs/evidence`; value `evidence` vẫn tự giới hạn 100 observations. Không đổi nội dung quyết định range. |
| Copy timer trong `20-daily-trial.mjs` | SAFE | Timer 0ms được lưu và clear trong `stop()`. |
| P0-1 actor authority | SAFE | `02-scene.mjs:272-287` dùng `__KVPV_OWN_ACTOR_ID` làm authority; fixture relogin: own `true`, foreign `false`, restored `true`. |
| P0-2 watchdog | SAFE có chủ đích | `09-modes.mjs:687-689` chỉ bỏ qua clear/forceClaim khi owner != `08-range-evidence`, priority >=80, TTL >0. Candidate vẫn tự hết hạn tối đa 1200ms. |
| P0-3 timer/hook cleanup | SAFE | Direct-module fixture: TQ timer `1→0→1`, Linh Lung timer+hook `1→0→1`, double stop/start không duplicate. |
| `build.cjs` / `live/runtime-bundles.cjs` catalog reuse | SAFE | Truyền `catalog` qua 3 call site; không đổi danh sách module, install order hay bootstrap. |
| Bỏ script `test` | POLICY | Theo yêu cầu người dùng; validation hiện tại là build/static integrity/bounded fixture. |

### 2.5 Integrity snapshot hiện tại

```json
{"modules":127,"files":127,"init":125,"schema":98,"orderOk":true,"schemaOk":true,"fileOk":true}
{"imports":127,"manifest":127,"fileOrderOk":true,"initCalls":125,"initOrderOk":true}
```

Hash bundle khớp manifest:

```text
KVPV_V1_FULL.js 703b97f956413fdbf1b98205e3bed54f521c1b5fce099a4d993cc7dfde9ec5a9
KVPV_V1_ESM.js  aad3ce59ee0a88e9f001ba5bbebaf0487ace78f9d9e63b1d512c1745688f9a76
```

---

## 3. Phase 2 — Full automation lifecycle trace

| Stage | Owner chính | Trigger | State tiêu thụ / thay đổi | Output / consumer | Failure path |
|---|---|---|---|---|---|
| Initialization | `esm/index.mjs`, `live/runtime-bundles.cjs`, `build.cjs` | Boot hoặc live patch | Đăng ký `window.KVPV_*`; `KVPV_INIT_ERRORS` | Mọi module | Module throw bị `__kvpvSafeInit` chặn; lỗi ghi vào `KVPV_INIT_ERRORS`. |
| Game state detection | `runtime-v1.js`, `00-account-policy.mjs`, `02-scene.mjs`, scheduler trong `04-engine.mjs` | Boot, tick, actor change | `__KVPV_OWN_ACTOR_ID`, `_Ba._rJ._O$.ins.actorId`, `KVPV_UNIVERSAL_HALTED` | Gate cho mọi auto | Actor mismatch → halt/pause, yêu cầu reload. |
| Boss scanner | `08-range-evidence.mjs` (`start/tick`), `09-modes.mjs` (`BOSS_TH300_SCAN`), `07-th300-hitrun-compat.mjs` | Mode start, scan timer, watchdog | `ST.running`, `ST.mode`, `W.KVPV_TH300_RUNNING`, native hooks | `09-combat-engine`, `84-basic310`, `71-kiem-khieu` | F-01: flag có thể true khi `start()` throw. |
| Target selection | `08-range-evidence` target key, `09-combat-engine.mjs` | tick combat | `combat.target`, `selectTar(1,-1)` ≤1/s, `(id,occ)` generation | Dispatcher/skill sender | Target dead/stale → reason `waiting_native_boss_target`. |
| Combat dispatcher | `createCombatDispatcher()` trong `02-scene.mjs:74-162` | `claim/forceClaim/withdraw` | Lanes `player|companion|movement`, candidates TTL 1200ms, settle 250ms | Chỉ arbitration; sender vẫn là `09-combat-engine` | Owner stale tự hết TTL; P0-2 tránh watchdog cướp owner priority cao. |
| Skill execution | `09-combat-engine.mjs`, `00-skill-async-observer.mjs`, `08-range-evidence.mjs` sweep | Sau khi claim lane thắng | Cooldown, sweep pending, cast verify token | Native `combat()` / `castWithVerify()` | Non-transform branch dùng ready-rows của sweep, không cần `cooldownFinal` (xem R-01). F-07: chain global có thể bị reset. |
| Movement | `09-range-keeper310.mjs`, `84-basic310-universal.mjs`, `04-engine.mjs` HitRun auto | Ring outside 300..310, boss spawn | `moveTo`, movement lane, controller running | Game movement | F-05: `stop(false)` có thể giữ controller chạy. |
| State validation | `status()` của TH300/MODE/DISPATCHER/V1 | Watchdog, dashboard, console | Chỉ đọc + repair nhỏ | Dashboard/host | Nhiều status API mặc định quiet; `status(true)` mới print. |
| Cleanup / recovery | `stop()` từng module, `build.cjs:179-187` prepareUpdate, watchdog trong `09-modes` | Stop command, live patch, actor change | Clear timer/hook/lane; reload | Kế tiếp boot | F-06: reload stop-list chưa đầy đủ cho vài global. |

**Disconnected / duplicated responsibility được xác nhận:**

- Radar (`31-map-task-radar`) có thể tự đánh dấu `already_entered` dù không có executor (F-04).
- Async scan (`31-four-async-scans`) có thể giữ pending latch của một task đã lỗi (F-03).
- HitRun auto (`04-engine`) và HitRun controller (`KVPV_HITRUN1`) là hai đối tượng; `stop(false)` chỉ dừng cái đầu (F-05).
- Live patch (`build.cjs`) dừng một danh sách controller cố định, không dừng mọi global có timer (F-06).

---

## 4. Phase 3–6 — Findings

Tóm tắt; chi tiết 12 trường cho mỗi finding nằm trong `KVPV_RUNTIME_FAILURES.md`.

| ID | Severity | Classification | File / function | Vấn đề |
|---|---|---|---|---|
| F-01 | HIGH | `CONFIRMED` | `08-range-evidence.mjs:3700-3705` `start()` | `W.KVPV_TH300_RUNNING=true` trước guard `CFG.goal>600`; failed start để flag true. Pre-existing từ `82eba4e`. |
| F-02 | HIGH | `CONFIRMED` | `31-four-async-scans.mjs:152-188` `scan()` | `interrupted` tính trước `await inspect/confirm` nhưng dùng sau await; UI/hold có thể đổi trong lúc chờ. |
| F-03 | HIGH | `CONFIRMED` | `31-four-async-scans.mjs:186-193` `scan()` | `lane.pending` gắn trước `execute()`; execute throw hoặc generation đổi không clear pending. |
| F-04 | HIGH | `CONFIRMED` | `31-map-task-radar.mjs:314-317` `dispatch()` | `R.key=key` ngay cả khi `runGeneric()` trả `no_verified_executor`. |
| F-05 | MEDIUM | `CONFIRMED` | `04-engine.mjs:39177-39179`, `:39331-39347` | Invalid-session gọi `stop(false)`; scanner tắt nhưng controller có thể còn chạy. |
| F-06 | HIGH | `STRONGLY SUSPECTED` | `build.cjs:179-187`, `04-engine.mjs:6383-6389`, `05-event-manager.mjs:1070/1548`, `31-four-async-scans.mjs:248-253` | Live patch gọi initialize lại nhưng stop-list không đủ; listener/timer có thể nhân bản. |
| F-07 | MEDIUM | `STRONGLY SUSPECTED` | `08-range-evidence.mjs:2220`, PvP `76/77/78/80/81` | PvE sweep reset global strict-chain token mà PvP caller vừa arm. |
| H-01 | LOW | `HYPOTHESIS` | `live/runtime-bundles.cjs:133-147` | Cache key bỏ `requested`; hiện không có tác động runtime vì array profile không đổi code sinh. |
| H-02 | LOW | `HYPOTHESIS` | `00-skill-async-observer.mjs:396-400` | Pending queue evict oldest token khi >64 trong TTL 1500ms; chưa có evidence overflow. |

### F-01 — Stale TH300 running flag

- Severity: HIGH. Classification: `CONFIRMED`.
- File/function: `esm/modules/08-range-evidence.mjs:3700-3705`, `start(mode)`.
- Đường chạy: `KVPV_MODE.start('BOSS_TH300_SCAN')` → `KVPV_TH300.start('SCAN')` → guard `CFG.goal>600` throw.
- Evidence: `:3702` actor check, `:3703` set flag, `:3705` throw, `:3709` mới set `ST.running=true`; chỉ có `:3972` reset flag trong `stop()`.
- Root cause: publish side-effect trước validation.
- Reproduce: gọi `start()` với `CFG.goal>600` hoặc fixture đưa config quá ngưỡng; actor vẫn đúng.
- Expected: flag false nếu start không thành công.
- Actual: `W.KVPV_TH300_RUNNING=true`, `ST.running=false`, timer không chạy.
- Minimal correction: chuyển gán flag xuống ngay trước `ST.running=true` ở `:3709` (sau mọi throw).
- Regression risk: thấp; consumer chỉ đọc boolean (`71-kiem-khieu-basic.mjs:231`, `84-basic310-universal.mjs:80`). Cần fixture failed-start để verify.

### F-02/F-03 — Async scan race and pending latch

- Severity: HIGH. Classification: `CONFIRMED`.
- File/function: `esm/modules/31-four-async-scans.mjs:145-193`, `scan(key)`.
- Đường chạy: timer → `scan()` → `await adapter.inspect()` → `await adapter.confirm()` → `await adapter.execute()`.
- Evidence: `interrupted` gán tại `:152` trước hai await, dùng tại `:179`; `lane.pending` gán `:186`, `catch` `:191-192` chỉ ghi reason; `stop()` `:244-245` increment generation nhưng không clear pending; `start()` `:248-253` không reset pending.
- Root cause: snapshot of mutable gate được giữ qua await; latch không có failure/generation cleanup.
- Reproduce: (a) user click trong lúc `inspect()/confirm()` đang chờ; (b) làm `adapter.execute()` throw hoặc `stop()/start()` trong lúc execute.
- Expected: gate mới được tôn trọng; pending biến mất khi task không còn hợp lệ.
- Actual: task vẫn execute dù interrupted; pending cũ chặn task sau đó.
- Minimal correction: tính lại gate ngay trước `execute()`; clear `lane.pending` trong `catch` khi key khớp và clear mọi pending trong `stop()`.
- Regression risk: trung bình thấp; có thể bỏ một server confirmation đến sau stop, nhưng stop nghĩa là không chấp nhận execution mới. Không đổi adapter/game API.

### F-04 — Radar key latch on no executor

- Severity: HIGH. Classification: `CONFIRMED`.
- File/function: `esm/modules/31-map-task-radar.mjs:287-321`, `dispatch(options)`.
- Đường chạy: radar tick → `runGeneric()` trả `{action:'none',reason:'no_verified_executor'}` (`:278`) → `:316` vẫn gán `R.key=key` → tick sau gặp `:299-300` return `already_entered`.
- Evidence: `needsSameKeyRecovery()` `:250-264` chỉ recover cho FAR route có controller; generic map key không được recover.
- Root cause: acknowledged-key state được ghi ngay cả khi không có acknowledgement thật.
- Reproduce: map generic có `map:none` hoặc map key chưa có handler/adapter trong khi four-scans enable chậm hơn radar.
- Expected: retry khi executor xuất hiện.
- Actual: radar im lặng đến khi đổi map hoặc `force:true`.
- Minimal correction: chỉ gán `R.key` khi `result?.action!=='none'`; giữ nguyên semantics `already_active` của `runTower`.
- Regression risk: thấp; có thể dispatch lại nhiều hơn trong lúc controller unavailable, nhưng các controller vẫn tự gate.

### F-05 — HitRun partial stop

- Severity: MEDIUM. Classification: `CONFIRMED`.
- File/function: `esm/modules/04-engine.mjs:39177-39179` `scanImpl()`, `:39331-39347` `stop(stopController=true)`.
- Đường chạy: `ownerValid()===false` → `stop(false)` → timer scanner clear, `KVPV_HITRUN1` controller không bị stop.
- Evidence: `controller()` binding tại `:39067` là `getKVPV_HITRUN1`; `stop(true)` mới gọi `controller().stop(...)` tại `:39339`.
- Root cause: tách hai lifecycle nhưng branch invalid-session dùng chế độ "scanner only".
- Reproduce: actor chết/relogin trong lúc HitRun auto đang arm.
- Expected: auto scanner và controller cùng dừng khi session không còn chủ.
- Actual: scanner `enabled=false`, controller có thể vẫn `running`.
- Minimal correction: đổi branch `:39179` sang `stop(true)` hoặc gọi explicit controller stop ngay tại branch đó.
- Regression risk: trung bình; cần fixture relogin/death để đảm bảo không stop controller của session mới nhầm. Không nên dùng forceClaim/retry để che.

### F-06 — Live-patch duplication

- Severity: HIGH. Classification: `STRONGLY SUSPECTED`.
- File/function: `build.cjs:179-187` `prepareUpdate`; `04-engine.mjs:6383-6389`; `05-event-manager.mjs:1070,1548`; `31-four-async-scans.mjs:248-253`.
- Đường chạy: paste patch → `prepareUpdate` stop danh sách cố định → runtime re-import/re-initialize → listener/timer mới được tạo.
- Evidence: stop-list không chứa `KVPV_FOUR_SCANS`, `KVPV_MAP_TASK_ROUTER`, `KVPV_UNIFIED29`, `KVPV_EVENTS13/24/25`; các module này đăng ký trong `initialize()` và một số không có `off`.
- Root cause: cleanup reload được duy trì bằng danh sách thủ công, không theo lifecycle thực tế.
- Reproduce: apply cùng live patch 2 lần trong cùng tab, sau đó đếm timer/listener/ACK. Chưa chạy fixture này trong forensic phase.
- Expected: số timer/listener không tăng sau mỗi reload.
- Actual (dự kiến theo code): tăng dần, gây duplicate scan/ACK/CPU.
- Minimal correction: mở rộng `prepareUpdate` bằng các `stop()` đã tồn tại; không tạo manager mới.
- Regression risk: trung bình; stop-level phải chọn đúng để không tắt controller cần thiết trước boot lại.

### F-07 — Strict-chain global reset

- Severity: MEDIUM. Classification: `STRONGLY SUSPECTED`.
- File/function: `08-range-evidence.mjs:2212-2221` `mapSkillSweepCommit()`, PvP `76-trutien-pvp.mjs:376`, `77-strongest-team-pvp.mjs:167`, `78-tula-pvp.mjs:223`, `80-tienma-quyetchien-pvp.mjs:216`, `81-tranh-ba-tu-phuong-pvp.mjs:187`.
- Đường chạy: PvP caller `chainArm()` → PvE sweep commit (cùng tab, transition hoặc scope chưa đổi) → `resetChain()` → token PvP mất.
- Evidence: comment tại `:2216-2219` xác nhận reset có chủ đích cho PvE; `00-skill-async-observer.mjs:350` reset `chain.pending` global.
- Root cause: một global token dùng cho hai chính sách (PvE sweep không chain, PvP strict chain).
- Reproduce cần fixture: arm PvP token rồi gọi shared sweep commit trước khi server ACK.
- Expected: reset chỉ ảnh hưởng token do sweep/arm cùng chủ sở hữu.
- Actual (suspected): token PvP bị xóa, chainGate mở sớm.
- Minimal correction: gắn owner/source vào token hoặc chỉ reset khi `chainStatus().pending` không phải PvP; ưu tiên reuse `meta` đã có thay vì thêm registry.
- Regression risk: trung bình; PvE basic cycle có thể stall nếu reset bị bỏ quá rộng.

---

## 5. Ruled out / không phải defect

- **R-01:** `cooldownFinal` ở `09-combat-engine.mjs:332` chỉ được check ở nhánh transform `:346`. Nhánh non-transform lấy skill từ `KVPV_MAP_SKILL_SWEEP` (`08-range-evidence.mjs:2073-2130`) đã lọc row theo ready time `row[1] < now`. Blame cho thấy code này từ `a4b9dda4` (2026-11-13), trước checkpoint. Không phải regression optimization.
- **R-02:** `live/runtime-bundles.cjs:133-147` cache key không chứa `requested`. Với array profile, `compileModuleRuntime()` không sinh default-profile block và `selectedModules` không đổi code; `profileRuntime()` thực tế luôn nhận array từ `modulesForProfile()`. Tác động runtime chưa có evidence. Chỉ là code smell.
- **R-03:** `src/07-skill-system.js:5364/5407/5431` còn `KVPV_THAC_AN_CD0`; `build.cjs` không dùng `src/` cho bundle hiện tại, và `KVPV_V1_FULL.js` không chứa tên này. Không ảnh hưởng runtime extension.
- **R-04:** Scope snapshot trong `09-combat-engine` không làm stale final cast gate vì `ring(target)` tại `:328` vẫn lấy status mới.
- **R-05:** Event hook không có `notify.off` trong `05-event-manager` là intentional theo comment `:1266` ("hooks remain until unload for clean ACK counting"); vấn đề chỉ phát sinh khi initialize lại cùng document (F-06).

---

## 6. Kết luận forensic

- Nguyên nhân instability có khả năng cao nhất là **kết hợp F-01/F-04/F-03** (stale flags/latches) và **F-06** (reload duplication), chứ không phải module consolidation/deletion.
- Các thay đổi optimization/P0 hiện tại không nên bị rollback wholesale; rollback lại `2d6f60d` sẽ làm mất P0 fixes và validation đã sửa. Rollback point an toàn nếu cần là commit cụ thể ghi trong `KVPV_RECOVERY_PLAN.md`.
- Chưa sửa gì. Cần authorization trước khi đụng source.

---

## 7. Deliverables

- `KVPV_FORENSIC_REPORT.md` — file này.
- `KVPV_DEPENDENCY_CHANGES.md` — API/module/global/timer dependency diff.
- `KVPV_RUNTIME_FAILURES.md` — 12-field root-cause entries.
- `KVPV_RECOVERY_PLAN.md` — smallest-change recovery order, không implement.
