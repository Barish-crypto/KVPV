# KVPV — Architecture Audit

> Trạng thái: **READ-ONLY AUDIT**. Không source file nào bị sửa. Chỉ tạo 3 báo cáo theo yêu cầu. Chưa triển khai tối ưu hóa nào; chờ authorization.

## 1. Phạm vi và phương pháp

- Nguồn sự thật: `esm/modules/*.mjs`, `esm/manifest.json`, `esm/data/*`, `live/runtime-bundles.cjs`, `live/desktop-controls.cjs`, `config/module-scenarios.json`.
- `KVPV_V1_FULL.js` chỉ được dùng để đối chiếu tên/global thực tế có mặt trong bundle; mọi sửa sau này phải sửa `esm/`, không sửa bundle.
- Không chạy `npm run build` trong vòng audit vì `build.cjs:234-241` ghi lại 6 artifact. Quá trình audit chỉ đọc file và chạy `npm run scenarios:check` (read-only, `ok:true`, 32 module / 4 scenario).
- `package.json:5-11` **không có script `test`** theo yêu cầu trước đó của người dùng; `tests/` rỗng. Vì vậy "test" trong báo cáo này nghĩa là build/static integrity/bounded VM smoke, không phải unit/integration test suite.

---

## 2. Hệ thống trọng yếu được xác nhận

| Tên người dùng nêu | Implement thật | Vai trò / API | Consumer chính |
|---|---|---|---|
| `KVPV_TH300_SCAN` | **Không phải global duy nhất.** Gồm mode string `BOSS_TH300_SCAN` (`09-modes.mjs:109`, alias `:905`); operation nội bộ `TH300.start('SCAN')` (`08-range-evidence.mjs:3700`, gate `:1391-1393`); flag `KVPV_TH300_SCAN_MATES` (`08-range-evidence.mjs:3202,3205`) | Điểm vào scan là `KVPV_MODE.start('BOSS_TH300_SCAN')` (`09-modes.mjs:997,1049,1067,1101,1117,4241`). Không được tạo global mới trùng tên. | `09-modes`, `08-range-evidence`, `90-self-invincibility` |
| `KVPV_MODE` | `09-modes.mjs:88-1123` | State machine `MODE` + `S{mode,reason,switches,history}`; `W.KVPV_MODE` tại `:1111`; getter `esm/api.mjs:115`. `watchMap()` cài `setInterval 250ms` qua `KVPV_V1.timers` (`:531-537`); wrap `moveTo` (`:154-158`); có `refreshActor()` (`:762-770`). | ~32 module qua `getKVPV_MODE` |
| `KVPV_TH300` | `08-range-evidence.mjs:740-4253` | State `ST` (`:870-881`), API frozen `:4236`, `W.KVPV_TH300` `:4239`. Sở hữu scan timer (`:813`), native `_f7t`/`combat` hooks (`:2404-2452,2941,3076`), `KVPV_COMBO_POLICY` (`:2029`), bridge `KVPV_MAP_SKILL_SWEEP(_COMMIT)` (`:2223-2224`). | `09-modes`, `32-combat-stall`, `50-companion-combat`, `72-desktop-control`, `84-basic310`, PVP 75-81 |
| `BOSS_TH300_SCAN` | String constant trong `09-modes.mjs:109,905,911,861,883,997,1049,1067,1101` | Chỉ là mode value; gate đọc tại `08-range-evidence.mjs:1393`, `90-self-invincibility.mjs:299-303`. | `09-modes`, `08-range-evidence`, `90-self-invincibility` |
| Combat Dispatcher | `createCombatDispatcher()` trong `02-scene.mjs:74-162`; singleton `:237-251` | Frozen `{claim,forceClaim,withdraw,status}` exposed tại `:449-458`; `reset()` chỉ nội bộ, gọi bởi `core.stop()` `:509`. 3 lane `player|companion|movement` `:107`. Không module nào gọi trực tiếp hàm tạo. | `KVPV.core.scene.combat`, `KVPV.core.scene.status().combatDispatch` `:495` |
| Skill configurations | `esm/data/skill-catalog.generated.mjs:2-19` (4.172 rows, 306 active, 183 basic), `skill-catalog-api.mjs:1-37` | `SKILL_CATALOG_API` / `installSkillCatalog`, cài bởi `esm/api.mjs:1-2`. TH300 import constants `:33-46`; observer map `th300Combat→KVPV_TH300` (`00-skill-async-observer.mjs:353-374`). | Toàn bộ combat/skill modules |
| Game API integration | `esm/api.mjs:4-264` (~250 getter `getKVPV_*`); `KVPV_V8` facade `04-engine.mjs:16004`; `KVPV_V1` global sẵn | Native calls `_Ba/_C/_ft`, `rqEtScene`, `combat()`, `_f7t` ghi chú tại `04-engine.mjs:39-43`. HitRun stub `07-th300-hitrun-compat.mjs:25-45`. | Mọi module |
| Runtime hooks | TH300 wrappers `08-range-evidence.mjs:2404-2452,2941,3076`; tween observer `00-skill-async-observer.mjs:123,159,185`; `moveTo` guard `09-modes.mjs:154-158`; route table `42-world-eye.mjs:170-179` | Có owner stamp `__KVPV_HOOK_OWNER='KVPV_TH300'` `:2448` và dedup `__KVPV_TH300_PARENT`. | Hệ thống combat/scene |
| Event subscriptions | Actor event `a.on(1039,...,onNativeCast)` `08-range-evidence.mjs:1274`, remove `:1270`; `V.register(...)` `05-event-manager.mjs:334,860,1336,693,1092,1676` | Event globals `KVPV_EVENTS13` `:834`, `KVPV_EVENTS24` `:1292`, `KVPV_EVENTS25` `:1789`. | Event-driven modules 13/24/25, priority 62 |

**Kết luận bảo tồn:** các tên trên phải được giữ nguyên dưới dạng mode/API/global hiện hữu. Đặc biệt không được tạo `KVPV_TH300_SCAN` global mới để "thay thế" mode string — điều đó tạo thêm component mà hệ thống hiện tại không có.

---

## 3. Bản đồ điều khiển và luồng dữ liệu

```text
Dashboard/host profile
  -> live/desktop-controls.cjs (validate + ghi profile)
  -> 72-desktop-control.mjs (re-validate runtime, apply qua installers)
       -> 09-modes.mjs ------> KVPV_MODE (mode state, map sync, moveTo guard)
       -> 08-range-evidence -> KVPV_TH300 (scan, target evidence, native hooks)
       -> 02-scene.mjs ------> Combat Dispatcher (player/companion/movement lanes)
       -> 09-combat-engine -> serialized skill sender (chỉ path gửi lệnh cuối)
       -> 50-companion-combat / 84-basic310 / PVP modules -> claim/withdraw lane
```

Điểm then chốt: `09-combat-engine.mjs` là **sender nối tiếp duy nhất** cho player lane; dispatcher chỉ arbitration, không tự gửi lệnh. Mọi thay đổi arbitration có tác động tới mọi module claim.

---

## 4. Chồng chéo module và verdict

| Nhóm | Verdict | Lý do |
|---|---|---|
| Desktop validation: `live/desktop-controls.cjs` vs `72-desktop-control.mjs` | **Giữ độc lập**, chỉ có thể simplify constant | Host validate file trên đĩa; browser validate row không tin cậy. Hai bên đã khác nhau có chủ đích: browser chấp nhận `skillCooldowns/eventDays/outsideVisualSpeed`, host bỏ qua (`desktop-controls.cjs:118`). Không gộp validator. |
| Range: `06-range.mjs`, `09-range-keeper310.mjs`, `84-basic310-universal.mjs`, `07-th300-hitrun-compat.mjs` | `06-range` **simplify tại chỗ**; các module kia **giữ độc lập** | `06-range` header nói không còn là owner và `api` rỗng nhưng vẫn cài `KVPV_RANGE281` (`:281,301`) được `esm/api.mjs:134` đọc. Xóa gây breaking API. Keeper giữ `moveTo`, universal giữ idle combat, compat là stub. |
| Daily: `03-daily-core`, `04-engine` (override có ghi chú `:1-17`), `00-daily-clock`, `20-daily-trial`, `58-idle-daily` | **Giữ độc lập** | Override đã được ghi chú rõ; job khác nhau. Không gộp chỉ vì cùng chữ "daily". |
| Boss: `00-boss-session` (log), `00-boss-recovery` (Rust geometry), `09-boss-unified` (facade), concrete boss modules | **Giữ độc lập** | Header của từng module cấm chọn skill/send damage; chúng quan sát, không thực thi. |
| Team: `46-team-coordinator`, `47-boss-team`, `16-strongest-team` | **Giữ độc lập** | Invite logic giống nhau nhưng owner/phạm vi khác nhau. |
| Event: `05-event-manager`, `62-event-priority`, `62-resume-stage` | **Giữ độc lập** | Semantics được pin trong `config/module-scenarios.json:188-199`; event globals 13/24/25 là contract. |
| Skill pipeline: `00-skill-async-observer` (observe), `00-skill-pacing` (pace), `09-combat-engine` (sender) | **Giữ độc lập**; có thể simplify import catalog trùng | Ba trách nhiệm khác nhau. Không gộp sender vào observer. |
| Scenario pipeline: config → generator → `00-module-scenarios.mjs` → checker | **Giữ độc lập** | Lỗi hiện tại là semantic (xem `KVPV_RUNTIME_AUDIT.md`), không phải cấu trúc. |

Không module nào trong audit này được đề xuất merge. Việc giảm số module đã đạt được ở các pass trước (xóa `01-identity`, `32-thac-an-cd0`); pass này không lặp lại bằng cách đoán tên.

---

## 5. Ràng buộc tương thích phải giữ

- Public globals và `call_*` wrappers trong `esm/api.mjs` — kể cả getter hiện không có consumer nội bộ.
- Skill IDs, cooldown mappings, zero-ms/duration table trong `esm/data/skill-catalog.generated.mjs:3-10` và `90-self-invincibility.mjs:9-13`.
- Config JSON formats — `build.cjs:117-120` so sánh byte-exact với generated scenario.
- Event contracts — `KVPV_EVENTS13/24/25`, `V.register`, actor event 1039.
- Map compatibility — các case 48/49, 2990-2998, 2711, 2411/2412, 4100.
- Priority semantics của dispatcher (0-100), settle `250ms`, TTL `1200ms`, thứ tự `priority desc → firstSeen asc → sender name asc` (`02-scene.mjs:94-102`).

---

## 6. Kết luận kiến trúc

Kiến trúc hiện tại có 127 module nhưng không có module nào bị xác nhận là có thể merge mà không đổi contract. Điểm phức tạp thực sự nằm ở **ownership và lifecycle**, không phải số file. Các vấn đề có bằng chứng được chuyển sang `KVPV_RUNTIME_AUDIT.md`; đề xuất xử lý nằm ở `KVPV_OPTIMIZATION_PLAN.md` và chưa được thực hiện.
