# KVPV — Optimization Plan

> **TRẠNG THÁI: CHỜ AUTHORIZATION.**
> Vòng này là read-only audit. Không source file nào bị sửa, không build lại artifact, không triển khai đề xuất nào dưới đây. Chỉ 3 báo cáo được tạo.

## 1. Nguyên tắc bắt buộc cho mọi đề xuất

1. Giữ nguyên `KVPV_TH300_SCAN` (mode/operation/flag), `KVPV_MODE`, `KVPV_TH300`, `BOSS_TH300_SCAN`, Combat Dispatcher, skill config, game API, runtime hook và event subscription — xem `KVPV_ARCHITECTURE_AUDIT.md` mục 2.
2. Không tạo module/wrapper/manager/factory/adapter/framework/cache mới nếu capability đã tồn tại.
3. Không đổi priority semantics, `settleMs=250`, `ttlMs=1200`, thứ tự select, public API, config format, skill ID/cooldown map hay map case.
4. Mỗi thay đổi là **một commit nhỏ**, revert được bằng `git revert <hash>`.
5. Validation tối thiểu: `npm run build`, `npm run scenarios:check`, static integrity (catalog/hash/cycle), bounded VM smoke. Không tuyên bố pass nếu thiếu bằng chứng.
6. Không "sửa cho hết" các phát hiện cùng lúc. P0 trước, đo/verify, rồi mới P1.

---

## 2. P0 — Ownership / relogin (rủi ro cao nhất)

### P0-1 — Đồng bộ actor source giữa `09-modes` và dispatcher

**Vấn đề (F1):** `09-modes.mjs:762-770` cập nhật `initialActor` sau relogin; `02-scene.mjs:229` giữ `const initialActor`, `actorValid()` `:272-282` so actor cũ → `claim/forceClaim` trả false vĩnh viễn.

**Hướng đề xuất (chưa làm):** trong `02-scene.mjs`, thay `const initialActor` bằng giá trị do actor source chung cung cấp **hoặc** cho phép adopt actor mới theo cùng gate đã verify của `09-modes` (settled OFF + actor thuộc tab này + chưa halt). Không đổi constructor dispatcher, không đổi TTL/settle.

**Verification bắt buộc:**
- Fixture mô phỏng đổi `_Ba._rJ._O$.ins.actorId` với `__KVPV_OWN_ACTOR_ID` mới, trong OFF state.
- Trước fix: `scene.combat.claim()` false. Sau fix: true, và `status().combatDispatch.contextKey` đổi đúng actor.
- Regression: actor lạ / `UNIVERSAL_HALTED=true` vẫn bị từ chối.
- Build + catalog/hash + VM smoke như mọi thay đổi.

**Rollback:** revert commit duy nhất; không có artifact thủ công.

### P0-2 — Giới hạn watchdog forceClaim

**Vấn đề (F2):** `09-modes.mjs:683-687` withdraw mọi player candidate trừ `08-range-evidence`, rồi forceClaim 08 prio 80 — có thể tước owner prio 100 của PVP.

**Hướng đề xuất (chưa làm):** chỉ clear lane khi `combat_dispatch_wait` thực sự không có candidate hợp lệ hoặc owner đã hết hạn; nếu có owner prio cao hơn 80 còn sống thì không override. Giữ nguyên `forceClaim` cho recovery khẩn cấp theo policy hiện hành.

**Verification bắt buộc:**
- Fixture: owner prio 100 (`76-trutien-pvp`) còn TTL → watchdog không withdraw/forceClaim.
- Fixture: owner expired / candidates rỗng → watchdog vẫn recover như cũ.
- So sánh `actions[]` (`lane_clear:*`, `lane_claim`) trước/sau.

**Không làm:** đổi settle timing, đổi priority number, đổi danh sách caller.

### P0-3 — Timer cleanup cho `11-auto-tianquan` và `17-linh-lung-th`

**Vấn đề (S1):** `11-auto-tianquan.mjs:151-155` và `17-linh-lung-th.mjs:134-143` cài `setInterval(...,1000)` không lưu handle; `17` còn push hook vào `W.__KVPV_TQ_FOCUS_ON_HOOKS` không remove.

**Hướng đề xuất (chưa làm):** dùng state đã có trong mỗi module để lưu timer handle, clear trong `stop()`; với hook, splice/filter handle đã push. Không tạo timer manager mới — `KVPV_V1.timers` đã là subsystem hiện hữu.

**Verification:** repeated start/stop 3 lần → chỉ 1 timer/hook active; `stop()` không throw; scope/status sau stop không bị poll tiếp.

---

## 3. P1 — Sau khi P0 pass

### P1-1 — Listener teardown trong `04-engine`

`04-engine.mjs:6383-6389` cài `visibilitychange`/`focus` vĩnh viễn, trong khi `18-supervisors.mjs:533-534,554,556` có pair remove. Đề xuất lưu handler và remove trong `stop()` của engine nếu vòng đời engine cho phép. Risk: mất wake sau stop; cần verify repeated start/stop.

### P1-2 — Giảm allocation/re-read trong `09-combat-engine`

`09-combat-engine.mjs:240-375` ở 1-4ms vẫn đọc target/cooldown/range hai lần và allocate 4 array/filter mỗi tick. Chỉ tối ưu **sau khi có benchmark proxy mới** và phải giữ nguyên final pre-cast validation (`:315,328,330,354`). Không đổi ownership, không gom guard.

### P1-3 — Red-dot triple timer

`01-red-dot-module.mjs:1370,5556-5734` có 3 timer (10s/1s/5s) với guard chống duplicate. Chỉ xem xét gom nếu có evidence stale timer; nếu không, giữ nguyên — gom có nguy cơ đổi timing của watchdog.

### P1-4 — Scenario checker semantics

`tools/module-scenarios.cjs:52-73` bỏ qua `expectDenied`/`holdOwner`; `02-scene.mjs:250-266` hardcode `allow:true`. Đây là verification gap, không phải lỗi runtime đã xác nhận. Đề xuất mở rộng checker để assert `expectDenied` **sau khi** có fixture scene thật; không đổi `00-module-scenarios.mjs` và config format.

---

## 4. P2 — Chỉ khi có lợi ích đo được

| Ý | Verdict | Lý do |
|---|---|---|
| `SHARED_SCHEDULER.every` vs `KVPV_V1.timers` | **Không đổi ngay** | Hai subsystem có owner khác nhau; gom cần manager mới hoặc đổi contract. |
| Duplicate catalog import `08-range-evidence.mjs:35-46` / `76-trutien-pvp.mjs:7,118` | **Simplify in place nếu chạm** | Dùng `SKILL_CATALOG_API` chung, nhưng lợi ích nhỏ; không mở commit riêng. |
| `09-boss-unified.mjs` poll 250ms chỉ ghi reason | **Không đổi ngay** | Cần profile in-game; wakeup rẻ. |
| Gom 7.335 import trong `esm/index.mjs` | **Từ chối** | Cần generator/abstraction và đổi public ESM surface. |
| Gộp desktop validators | **Từ chối** | Host/browser validate ở hai ranh giới tin cậy khác nhau; đã drift có chủ đích. |
| Gộp `claim/forceClaim` | **Từ chối** | Thêm call layer và chạm arbitration 14 module. |
| Bỏ re-validation cuối trước cast | **Từ chối** | Guard chống đổi scope/target giữa claim và cast; đã verify ở commit `6278a02`. |

---

## 5. Ma trận verification cho mỗi thay đổi

| Thay đổi | Build | `scenarios:check` | Static integrity | VM smoke | Fixture riêng | In-game |
|---|---|---|---|---|---|---|
| P0-1 | Bắt buộc | Bắt buộc | Catalog/hash/cycle | Bắt buộc | **Bắt buộc** (relogin) | Không có trong môi trường này |
| P0-2 | Bắt buộc | Bắt buộc | Catalog/hash/cycle | Bắt buộc | **Bắt buộc** (priority owner) | Không có |
| P0-3 | Bắt buộc | Bắt buộc | Catalog/hash/cycle | Bắt buộc | **Bắt buộc** (start/stop) | Không có |
| P1-1 | Bắt buộc | Bắt buộc | Catalog/hash/cycle | Bắt buộc | **Bắt buộc** (focus/visibility) | Không có |
| P1-2 | Bắt buộc | Bắt buộc | Catalog/hash/cycle | Bắt buộc | Benchmark proxy mới | Không có |
| P1-4 | Bắt buộc | Bắt buộc | Catalog/hash/cycle | Bắt buộc | Fixture scene | Không có |

**Khẳng định giới hạn:** repo không có automated test suite (`package.json:5-11`, `tests/` rỗng) theo yêu cầu trước đó của người dùng. Vì vậy không có "test pass" để trích dẫn; chỉ có build/static integrity/bounded VM smoke và fixture tự tạo. Mọi báo cáo sau khi implement phải ghi rõ điều này.

---

## 6. Rollback

- Baseline audit: commit `8a6bce6`, build `e0e097e86b8b`.
- Baseline sau P0: commit `8e0046c`, build `c83119a48f56`. Mỗi item P0 có commit riêng; revert từng commit nếu cần.
- Mỗi P0/P1 item là một commit riêng; `git revert <hash>` khôi phục source **và** artifact đã rebuild.
- Không chỉnh trực tiếp `KVPV_V1_FULL.js` / `KVPV_V1_ESM.js` / `android/*`; luôn rebuild từ `esm/`.
- Nếu build fail, giữ artifact cũ và dừng; không force commit nửa vời.

---

## 7. Trạng thái triển khai

Authorization đã nhận (`làm đi`). **P0-1, P0-2, P0-3 đã được triển khai, rebuild, verify và commit riêng biệt.**

| Item | Commit | Build | Bằng chứng verify |
|---|---|---|---|
| P0-1 | `8cc83fb` | `23775f2b454d` | Fixture owner actor: own actor claim `true`, foreign actor `false`, restored actor `true`; `initErrors: []`, VM boot không throw |
| P0-2 | `0a1f8a7` | `7a54b6e4fb8e` | Fixture trích đúng block watchdog từ source: owner prio 100 → `calls: []`; owner prio 60 → withdraw + forceClaim; lane rỗng → forceClaim |
| P0-3 | `8e0046c` | `c83119a48f56` | Fixture module trực tiếp: `11` timer `1→0→1` qua stop/start, double stop/start vẫn `0/1`; `17` timer **và** hook `1→0→1`, không duplicate |

Validation chung sau mỗi commit: `node --check` toàn bộ `.mjs`, `npm run build`, `node build-android.cjs`, hash FULL/ESM khớp `MANIFEST.json`, catalog `127/127/127`, init `125`, schema `98`, `cycles 0`, VM smoke `thrown: null`, `rejectedProfile: ""`, `profileSource: "own"`, 98 runtime module. VM vẫn dừng ở `_C is not defined` do stub game-frame — không phải lỗi P0.

Không có test suite tự động được thêm vào (giữ lệnh hiện hành). Fixture ở trên là script tạm, không ghi vào repo.

### Còn lại

P1-1, P1-2, P1-3, P1-4 và mọi P2 **chưa triển khai**. Cần authorization riêng nếu muốn tiếp tục. Baseline hiện tại để rollback từng phần: `8e0046c` / `c83119a48f56`.
