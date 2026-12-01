# KVPV — Recovery Plan (Smallest Possible Changes)

> Trạng thái: **PLAN ONLY**. Chưa fix nào được áp dụng. Không thêm timer, retry, delay, handler trùng, manager hay abstraction mới. Mỗi bước có rollback riêng bằng Git.

---

## 0. Nguyên tắc và checkpoint

- Không rollback wholesale optimization. Rollback `2d6f60d` sẽ mất P0 fixes và validation đã sửa.
- Checkpoint an toàn:
  - Pre-optimization: `2d6f60d`
  - Post-optimization / pre-P0: `8a6bce6`
  - Current HEAD: `d7e6fd0`
- Mỗi bước: sửa tối đa một root cause, rebuild artifacts, static review, fixture tương ứng, commit riêng.
- Theo policy hiện tại: không có `npm test`/verify command; dùng `npm run build`, source review, hash check và fixture có bounds.
- Thứ tự ưu tiên: stale flags/latches → async races → reload duplication → cross-owner token → hardening.

---

## R1 — Sửa stale TH300 running flag (F-01)

**Change nhỏ nhất:** trong `esm/modules/08-range-evidence.mjs`, chuyển dòng `W.KVPV_TH300_RUNNING=true;` từ `:3703` xuống ngay trước `ST.running=true` tại `:3709`.

- Không đổi `start()` signature, mode string hay consumer.
- Không thêm helper/try-catch mới nếu mọi throw đều nằm trước vị trí mới.
- Verify:
  - Build; hash bundle khớp manifest.
  - Fixture failed-start: `CFG.goal>600` → flag vẫn `false`, `ST.running=false`.
  - Fixture successful start → flag `true`, `ST.running=true`.
- Rollback: `git revert <commit R1>`.
- Regression risk: thấp.

---

## R2 — Sửa radar key latch (F-04)

**Change nhỏ nhất:** trong `esm/modules/31-map-task-radar.mjs:316`, chỉ gán `R.key=key` khi `result?.action!=='none'`.

```js
const result=FAR_ROUTE_KINDS.includes(kind)?runTower(scope):runGeneric({...});
if(result?.action!=='none'){R.key=key;R.route={key,kind,map:...,floor:...};}
R.lastAt=now;R.dispatches++;R.reason=result?.reason??'dispatched';
```

- Giữ nguyên `R.lastAt`, `R.dispatches`, `R.reason`, `routerNote`.
- Không đổi `needsSameKeyRecovery()` và FAR route semantics.
- Verify:
  - Fixture generic map: đầu tiên `no_verified_executor`, tick sau có executor → dispatch thay vì `already_entered`.
  - Fixture FAR active vẫn `already_active`.
- Rollback: `git revert <commit R2>`.
- Regression risk: thấp; có thể retry nhiều hơn trong lúc executor unavailable nhưng controller tự gate.

---

## R3 — Sửa pending latch failure path (F-03)

**Change nhỏ nhất trong module hiện có:**

- Trong `catch` của `31-four-async-scans.mjs:191`, nếu `lane.pending?.key===task?.key` thì `lane.pending=null`.
- Trong `stop()` `:244`, clear `pending` của mọi lane khi increment `generation`.

- Không thêm state field, không thêm registry.
- Không đổi `adapter.confirm()` contract.
- Verify:
  - Fixture `adapter.execute()` throw → pending `null`, reason `reader_error/action_error`.
  - Fixture `stop()` trong lúc execute → pending các lane `null`, restart không block.
  - Fixture confirm thành công vẫn clear như cũ.
- Rollback: `git revert <commit R3>`.
- Regression risk: trung bình thấp; confirmation đến sau stop bị bỏ — phù hợp vì generation đã invalidate.

---

## R4 — Re-check gate ngay trước execute (F-02)

**Change nhỏ nhất:** trong `31-four-async-scans.mjs:179`, thay vì dùng `interrupted` chụp tại `:152`, tính lại expression gate ngay trước `adapter.execute()`.

- Giữ nguyên expression gốc; không tách helper.
- Không đổi thứ tự `inspect → confirm → execute`.
- Verify:
  - Fixture delayed `inspect`/`confirm` bật `manual`/`hold`/`UI_UNTIL` trong lúc chờ → reason `yield_to_priority`, `execute` không được gọi.
  - Fixture bình thường vẫn execute.
- Rollback: `git revert <commit R4>`.
- Regression risk: thấp; thêm vài getter read mỗi scan.

---

## R5 — Stop controller trên invalid-session branch (F-05)

**Change nhỏ nhất:** đổi `04-engine.mjs:39179` từ `stop(false)` sang `stop(true)`.

- Không sửa `stop()` definition, không thêm timer/retry.
- Verify:
  - Fixture actor invalid/dead: auto scanner `enabled=false`, timer null, `KVPV_HITRUN1.status().running===false`.
  - Fixture actor hợp lệ: rearm vẫn bật controller như cũ.
- Rollback: `git revert <commit R5>`.
- Regression risk: trung bình; cần đảm bảo branch không chạy nhầm sau relogin actor mới. Nếu fixture relogin cho thấy adverse effect, thay bằng explicit stop có actor check trong cùng branch — vẫn không thêm abstraction.

---

## R6 — Mở rộng reload stop-list (F-06)

**Change nhỏ nhất:** mở rộng `prepareUpdate` trong `build.cjs:185-186` bằng các API `stop()` đã tồn tại:

```js
try{W.KVPV_FOUR_SCANS?.stop?.();}catch(e){console.warn('[KVPV] FOUR_SCANS stop failed during reload:',e);}
try{W.KVPV_MAP_TASK_ROUTER?.stop?.();}catch(e){console.warn('[KVPV] MAP_TASK_ROUTER stop failed during reload:',e);}
try{W.KVPV_EVENTS13?.stop?.();W.KVPV_EVENTS24?.stop?.();W.KVPV_EVENTS25?.stop?.();}catch(e){console.warn('[KVPV] EVENTS stop failed during reload:',e);}
```

- Không dừng `KVPV_UNIFIED29` nếu chưa có `stop()` public; thay vào đó verify trước. Nếu scheduler vẫn install guard, không đụng vào.
- Không tạo manager/lifecycle layer mới.
- Verify:
  - Fixture apply patch 2 lần: đếm timer active, `notify.on` count, `FOUR_SCANS.status()` — không tăng.
  - ACK event chỉ callback một lần.
- Rollback: `git revert <commit R6>`.
- Regression risk: trung bình; stop-level quá rộng có thể tạm dừng red-dot/event work trong lúc reload. Đây là hành vi mong muốn để tránh duplicate.

---

## R7 — Phân biệt owner của strict-chain token (F-07)

Chỉ thực hiện sau khi R1–R6 sạch và fixture F-07 reproduce.

**Change nhỏ nhất:** tận dụng `meta` đã có trong token `00-skill-async-observer.mjs:393-395`:

- PvP caller đã truyền meta bằng tên module; `castWithVerify` nhận meta.
- `mapSkillSweepCommit()` chỉ gọi `resetChain()` khi token pending không phải PvP, hoặc khi `meta` thuộc shared sweep.
- Không thêm registry hay field state mới.

Verify:

- Fixture PvP arm → shared sweep commit → ACK: token PvP còn đến khi confirm/fail.
- Fixture PvE basic cycle: vẫn reset, không stall 500/1500ms.

Rollback: `git revert <commit R7>`.
Regression risk: trung bình; phải preserve intentional PvE reset.

---

## R8 — Hardening tùy chọn (H-01, H-02)

Không làm stability-critical. Chỉ khi có telemetry hoặc caller mới.

- H-01: thêm `JSON.stringify(requested)` vào `cacheKey` trong `live/runtime-bundles.cjs:134`.
- H-02: tách counter `evicted` khỏi `expired` trong `00-skill-async-observer.mjs:397-400`; không đổi queue size/TTL.

Rollback riêng từng commit. Regression risk rất thấp.

---

## 9. Validation chung sau mỗi bước

1. `npm run build` (chỉ sau authorization) → build id mới.
2. `git diff --check` và source review đúng file/đúng hunk.
3. Manifest/module catalog:

```json
{"modules":127,"files":127,"init":125,"schema":98,"orderOk":true,"schemaOk":true,"fileOk":true}
```

4. Hash `KVPV_V1_FULL.js` / `KVPV_V1_ESM.js` khớp `MANIFEST.json`.
5. Fixture đúng finding; không chạy test suite vì policy người dùng đã bỏ test.
6. Commit message dạng `fix: <finding-id> ...; rebuild <buildId>`.

---

## 10. Điều không làm

- Không thêm wrapper/manager/factory/adapter/registry.
- Không thêm retry/timer/delay để che stale state.
- Không đổi priority semantics của dispatcher (`priority desc → firstSeen asc → sender asc`, settle 250ms, TTL 1200ms).
- Không đổi skill id, cooldown mapping, game API hook, event contract hay map compatibility.
- Không xóa module khác ngoài hai module đã proof ở forensic report.
- Không sửa `src/` legacy trong vòng recovery này.
- Không implemented fix trước authorization.

---

## 11. Trạng thái chờ

```text
Forensic reports: WRITTEN
Source changes: NONE
Recovery changes: NOT APPLIED
Authorization required: YES
```
